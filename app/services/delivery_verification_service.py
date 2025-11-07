from typing import Optional, Dict
from datetime import datetime
from app.models import OrderModule, DeliveryVerification, GeoLocation
import math

class DeliveryVerificationService:
    """Service for handling delivery verification and dispute resolution"""
    
    def __init__(self, order_module: OrderModule):
        self.order_module = order_module
        self.verification_settings = {
            "max_location_accuracy_meters": 500,  # Maximum distance from expected delivery location
            "customer_confirmation_timeout_hours": 24,  # Time to wait for customer confirmation
            "auto_verification_enabled": True,
            "photo_proof_required": False,
            "signature_required": False
        }
    
    async def create_delivery_verification(self, order_package_id: str, driver_id: str, 
                                         delivery_location: GeoLocation, delivery_notes: str = None) -> DeliveryVerification:
        """Create delivery verification record"""
        order_package = self.order_module.get_order_package(order_package_id)
        if not order_package:
            raise ValueError("Order package not found")
        
        # Calculate location accuracy
        location_accuracy = self.calculate_location_accuracy(delivery_location, order_package.delivery_location)
        
        # Determine verification status
        verification_status = self.determine_verification_status(location_accuracy)
        
        verification = DeliveryVerification(
            order_package_id=order_package_id,
            driver_id=driver_id,
            delivery_location=delivery_location,
            delivery_notes=delivery_notes,
            location_accuracy=location_accuracy,
            verification_status=verification_status
        )
        
        # Save verification record
        verification_id = self.order_module.create_delivery_verification(verification)
        if verification_id:
            # Log verification in package log
            self.order_module.add_package_log_entry(
                order_package_id,
                self.order_module.log_package_delivered(
                    order_package_id,
                    driver_id,
                    "Driver",  # driver_name
                    delivery_location.model_dump(),
                    f"Delivery verification created - Accuracy: {location_accuracy:.2f}m",
                    {"verification_id": verification_id, "location_accuracy": location_accuracy}
                )
            )
        
        return verification
    
    def calculate_location_accuracy(self, actual_location: GeoLocation, expected_location: GeoLocation) -> float:
        """Calculate distance between actual and expected delivery locations"""
        if not expected_location:
            return 0.0
        
        # Haversine formula for distance calculation
        lat1, lon1 = math.radians(actual_location.lat), math.radians(actual_location.lng)
        lat2, lon2 = math.radians(expected_location.lat), math.radians(expected_location.lng)
        
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        
        a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
        c = 2 * math.asin(math.sqrt(a))
        
        # Earth's radius in meters
        r = 6371000
        
        return r * c
    
    def determine_verification_status(self, location_accuracy: float) -> str:
        """Determine verification status based on location accuracy"""
        if location_accuracy <= self.verification_settings["max_location_accuracy_meters"]:
            return "verified"
        elif location_accuracy <= self.verification_settings["max_location_accuracy_meters"] * 2:
            return "pending"
        else:
            return "disputed"
    
    async def add_delivery_proof(self, order_package_id: str, proof_type: str, proof_data: str) -> bool:
        """Add delivery proof (photo, signature, etc.)"""
        verification = self.order_module.get_delivery_verification_by_order(order_package_id)
        if not verification:
            return False
        
        if proof_type == "photo":
            verification.photo_proof = proof_data
        elif proof_type == "signature":
            verification.customer_signature = proof_data
        
        return self.order_module.update_delivery_verification(verification)
    
    async def customer_confirm_delivery(self, order_package_id: str, customer_rating: float = None) -> bool:
        """Customer confirms delivery and optionally provides rating"""
        verification = self.order_module.get_delivery_verification_by_order(order_package_id)
        if not verification:
            return False
        
        verification.customer_confirmed = True
        verification.customer_confirmation_time = datetime.utcnow()
        
        if customer_rating is not None:
            verification.customer_rating = customer_rating
        
        # Update verification status based on confirmation
        if verification.verification_status == "pending":
            verification.verification_status = "verified"
        
        success = self.order_module.update_delivery_verification(verification)
        if success:
            # Log customer confirmation
            self.order_module.add_package_log_entry(
                order_package_id,
                self.order_module.log_controller_action(
                    order_package_id,
                    "CUSTOMER",
                    "Customer",
                    "CONFIRMED",
                    "CONFIRMED",
                    f"Customer confirmed delivery - Rating: {customer_rating}" if customer_rating else "Customer confirmed delivery",
                    {"customer_rating": customer_rating}
                )
            )
        
        return success
    
    async def auto_verify_delivery(self, order_package_id: str) -> bool:
        """Automatically verify delivery based on system criteria"""
        if not self.verification_settings["auto_verification_enabled"]:
            return False
        
        verification = self.order_module.get_delivery_verification_by_order(order_package_id)
        if not verification:
            return False
        
        # Check if location accuracy is within acceptable range
        if verification.location_accuracy <= self.verification_settings["max_location_accuracy_meters"]:
            verification.verification_status = "verified"
            return self.order_module.update_delivery_verification(verification)
        
        return False
    
    async def flag_delivery_for_review(self, order_package_id: str, reason: str) -> bool:
        """Flag delivery for manual review"""
        verification = self.order_module.get_delivery_verification_by_order(order_package_id)
        if not verification:
            return False
        
        verification.verification_status = "disputed"
        verification.delivery_notes = f"Flagged for review: {reason}"
        
        success = self.order_module.update_delivery_verification(verification)
        if success:
            # Log flag for review
            self.order_module.add_package_log_entry(
                order_package_id,
                self.order_module.log_controller_action(
                    order_package_id,
                    "SYSTEM",
                    "Delivery Verification System",
                    "FLAGGED",
                    "FLAGGED",
                    f"Delivery flagged for review: {reason}",
                    {"flag_reason": reason}
                )
            )
        
        return success
    
    async def get_delivery_verification_summary(self, order_package_id: str) -> Dict:
        """Get comprehensive delivery verification summary"""
        verification = self.order_module.get_delivery_verification_by_order(order_package_id)
        if not verification:
            return {}
        
        order_package = self.order_module.get_order_package(order_package_id)
        
        return {
            "verification": verification.model_dump(),
            "order_info": {
                "order_package_id": order_package_id,
                "customer_info": order_package.customer_info,
                "delivery_address": order_package.delivery_address,
                "expected_location": order_package.delivery_location.model_dump() if order_package.delivery_location else None
            },
            "accuracy_assessment": {
                "distance_meters": verification.location_accuracy,
                "within_acceptable_range": verification.location_accuracy <= self.verification_settings["max_location_accuracy_meters"],
                "accuracy_percentage": self.calculate_accuracy_percentage(verification.location_accuracy)
            },
            "verification_status": {
                "status": verification.verification_status,
                "customer_confirmed": verification.customer_confirmed,
                "has_proof": bool(verification.photo_proof or verification.customer_signature),
                "rating": verification.customer_rating
            }
        }
    
    def calculate_accuracy_percentage(self, location_accuracy: float) -> float:
        """Calculate accuracy percentage based on distance"""
        max_distance = self.verification_settings["max_location_accuracy_meters"]
        if location_accuracy <= max_distance:
            return 100.0
        elif location_accuracy <= max_distance * 2:
            return max(0, 100 - ((location_accuracy - max_distance) / max_distance) * 50)
        else:
            return 0.0
    
    async def update_verification_settings(self, settings: Dict) -> bool:
        """Update verification settings"""
        self.verification_settings.update(settings)
        return True 