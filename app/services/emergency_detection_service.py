from typing import Optional, Dict, List
from datetime import datetime
from app.models import OrderModule, EmergencyEvent, GeoLocation
import asyncio

class EmergencyDetectionService:
    """Service for detecting and handling delivery emergencies"""
    
    def __init__(self, order_module: OrderModule):
        self.order_module = order_module
        self.emergency_patterns = {
            "location_stuck": {
                "max_stuck_time_minutes": 15,
                "max_distance_meters": 100,
                "check_interval_minutes": 5
            },
            "unusual_delay": {
                "max_delivery_time_minutes": 60,
                "warning_threshold_minutes": 45
            },
            "driver_inactivity": {
                "max_inactive_time_minutes": 10,
                "check_interval_minutes": 2
            }
        }
    
    async def detect_emergency_from_order_update(self, order_package_id: str, driver_id: str, 
                                               update_data: Dict) -> Optional[EmergencyEvent]:
        """Detect emergency from order update data"""
        order_package = self.order_module.get_order_package(order_package_id)
        if not order_package:
            return None
        
        # Check for emergency indicators in the update
        emergency_type = self.analyze_update_for_emergency(update_data)
        if not emergency_type:
            return None
        
        # Create emergency event
        emergency_location = self.get_emergency_location(update_data, order_package)
        response_protocol = self.determine_response_protocol(emergency_type, order_package)
        
        emergency_event = EmergencyEvent(
            order_package_id=order_package_id,
            driver_id=driver_id,
            emergency_type=emergency_type,
            emergency_location=emergency_location,
            response_protocol=response_protocol,
            status="detected"
        )
        
        # Save emergency event
        emergency_id = self.order_module.create_emergency_event(emergency_event)
        if emergency_id:
            # Log emergency in package log
            self.order_module.add_package_log_entry(
                order_package_id,
                self.order_module.log_controller_action(
                    order_package_id,
                    "SYSTEM",
                    "Emergency Detection System",
                    order_package.order_status,
                    order_package.package_status,
                    f"Emergency detected: {emergency_type}",
                    {"emergency_type": emergency_type, "response_protocol": response_protocol}
                )
            )
            return emergency_event
        
        return None
    
    def analyze_update_for_emergency(self, update_data: Dict) -> Optional[str]:
        """Analyze order update data for emergency indicators"""
        # Check for explicit emergency indicators
        if update_data.get("emergency_indicator"):
            return update_data.get("emergency_type", "unknown")
        
        # Check for unusual status patterns
        package_status = update_data.get("package_status")
        if package_status == "EMERGENCY":
            return update_data.get("emergency_type", "unknown")
        
        # Check for driver dashboard emergency types
        emergency_type = update_data.get("emergency_type")
        if emergency_type:
            return emergency_type
        
        # Check for location anomalies
        if self.detect_location_anomaly(update_data):
            return "location_anomaly"
        
        # Check for time-based anomalies
        if self.detect_time_anomaly(update_data):
            return "time_anomaly"
        
        return None
    
    def detect_location_anomaly(self, update_data: Dict) -> bool:
        """Detect location-based anomalies"""
        current_location = update_data.get("current_location")
        if not current_location:
            return False
        
        # Check if location is too far from expected route
        # This would require route planning logic
        return False
    
    def detect_time_anomaly(self, update_data: Dict) -> bool:
        """Detect time-based anomalies"""
        # Check for unusually long delivery times
        # This would require historical data analysis
        return False
    
    def get_emergency_location(self, update_data: Dict, order_package) -> GeoLocation:
        """Get emergency location from update data or order package"""
        current_location = update_data.get("current_location")
        if current_location:
            return GeoLocation(lat=current_location["lat"], lng=current_location["lng"])
        
        # Fallback to delivery location
        if order_package.delivery_location:
            return order_package.delivery_location
        
        # Fallback to pickup location
        return order_package.pickup_location
    
    def determine_response_protocol(self, emergency_type: str, order_package) -> str:
        """Determine appropriate response protocol for emergency type"""
        if emergency_type in ["accident", "medical", "vehicle", "manual_emergency"]:
            return "immediate_reassign"
        elif emergency_type in ["communication", "weather"]:
            return "contact_driver"
        elif emergency_type in ["location_anomaly", "time_anomaly", "location_stuck"]:
            return "wait"
        else:
            return "escalate"
    
    async def handle_emergency_response(self, emergency_event: EmergencyEvent) -> bool:
        """Handle emergency response based on protocol"""
        if emergency_event.response_protocol == "immediate_reassign":
            return await self.reassign_order_emergency(emergency_event)
        elif emergency_event.response_protocol == "contact_driver":
            return await self.contact_driver_emergency(emergency_event)
        elif emergency_event.response_protocol == "wait":
            return await self.wait_and_monitor_emergency(emergency_event)
        elif emergency_event.response_protocol == "escalate":
            return await self.escalate_emergency(emergency_event)
        
        return False
    
    async def reassign_order_emergency(self, emergency_event: EmergencyEvent) -> bool:
        """Reassign order to new driver due to emergency"""
        try:
            # Find backup driver
            backup_driver = await self.find_backup_driver(emergency_event)
            if not backup_driver:
                return False
            
            # Update emergency event
            emergency_event.backup_driver_id = backup_driver["driver_id"]
            emergency_event.status = "responding"
            self.order_module.update_emergency_event(emergency_event)
            
            # Reassign order (this would integrate with existing reassignment logic)
            # The actual reassignment would be handled by the control panel
            return True
            
        except Exception as e:
            print(f"Error reassigning order for emergency: {e}")
            return False
    
    async def contact_driver_emergency(self, emergency_event: EmergencyEvent) -> bool:
        """Contact driver for emergency clarification"""
        try:
            # Update emergency event status
            emergency_event.status = "responding"
            self.order_module.update_emergency_event(emergency_event)
            
            # Send notification to control panel
            # This would integrate with existing notification system
            return True
            
        except Exception as e:
            print(f"Error contacting driver for emergency: {e}")
            return False
    
    async def wait_and_monitor_emergency(self, emergency_event: EmergencyEvent) -> bool:
        """Wait and monitor emergency situation"""
        try:
            # Update emergency event status
            emergency_event.status = "responding"
            self.order_module.update_emergency_event(emergency_event)
            
            # Set up monitoring (this would integrate with existing monitoring)
            return True
            
        except Exception as e:
            print(f"Error setting up emergency monitoring: {e}")
            return False
    
    async def escalate_emergency(self, emergency_event: EmergencyEvent) -> bool:
        """Escalate emergency to human controller"""
        try:
            # Update emergency event status
            emergency_event.status = "responding"
            self.order_module.update_emergency_event(emergency_event)
            
            # Send escalation notification
            # This would integrate with existing notification system
            return True
            
        except Exception as e:
            print(f"Error escalating emergency: {e}")
            return False
    
    async def find_backup_driver(self, emergency_event: EmergencyEvent) -> Optional[Dict]:
        """Find backup driver for emergency reassignment"""
        # This would integrate with existing driver finding logic
        # For now, return None to indicate no backup driver found
        return None
    
    async def resolve_emergency(self, emergency_event: EmergencyEvent, resolution_notes: str) -> bool:
        """Mark emergency as resolved"""
        try:
            emergency_event.status = "resolved"
            emergency_event.resolution_notes = resolution_notes
            emergency_event.resolved_at = datetime.utcnow()
            
            success = self.order_module.update_emergency_event(emergency_event)
            if success:
                # Log resolution in package log
                self.order_module.add_package_log_entry(
                    emergency_event.order_package_id,
                    self.order_module.log_controller_action(
                        emergency_event.order_package_id,
                        "SYSTEM",
                        "Emergency Detection System",
                        "RESOLVED",
                        "RESOLVED",
                        f"Emergency resolved: {resolution_notes}",
                        {"emergency_type": emergency_event.emergency_type}
                    )
                )
            
            return success
            
        except Exception as e:
            print(f"Error resolving emergency: {e}")
            return False 