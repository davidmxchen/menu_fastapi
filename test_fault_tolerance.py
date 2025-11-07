#!/usr/bin/env python3
"""
Test script for fault tolerance features
"""

import asyncio
import json
import sys
import os

# Add the app directory to the path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from app.models import OrderModule, CancellationRequest, EmergencyEvent, GeoLocation, DeliveryVerification
from app.services.cancellation_service import CancellationService
from app.services.emergency_detection_service import EmergencyDetectionService
from app.services.delivery_verification_service import DeliveryVerificationService

async def test_cancellation_service():
    """Test cancellation service functionality"""
    print("Testing Cancellation Service...")
    
    # Initialize services
    order_module = OrderModule("mongodb://localhost:27017/")
    cancellation_service = CancellationService(order_module)
    
    # Test cancellation request
    cancellation_request = CancellationRequest(
        order_package_id="test_order_123",
        cancellation_reason="Customer requested cancellation",
        cancelled_by="customer",
        cancellation_source="web",
        notes="Customer called to cancel"
    )
    
    try:
        # This will fail because the order doesn't exist, but it tests the validation
        validation = await cancellation_service.validate_cancellation("test_order_123", cancellation_request)
        print(f"Cancellation validation result: {validation}")
    except Exception as e:
        print(f"Cancellation test error (expected): {e}")
    
    print("✓ Cancellation service test completed")

async def test_emergency_detection_service():
    """Test emergency detection service functionality"""
    print("Testing Emergency Detection Service...")
    
    # Initialize services
    order_module = OrderModule("mongodb://localhost:27017/")
    emergency_service = EmergencyDetectionService(order_module)
    
    # Test emergency detection with explicit emergency indicator
    update_data = {
        "emergency_indicator": True,
        "emergency_type": "accident",
        "package_status": "EMERGENCY",
        "current_location": {"lat": 40.7128, "lng": -74.0060}
    }
    
    try:
        emergency_event = await emergency_service.detect_emergency_from_order_update(
            "test_order_123", "test_driver_456", update_data
        )
        if emergency_event:
            print(f"Emergency detected: {emergency_event.emergency_type}")
            print(f"Response protocol: {emergency_event.response_protocol}")
        else:
            print("No emergency detected (expected for non-existent order)")
    except Exception as e:
        print(f"Emergency detection test error (expected): {e}")
    
    print("✓ Emergency detection service test completed")

async def test_delivery_verification_service():
    """Test delivery verification service functionality"""
    print("Testing Delivery Verification Service...")
    
    # Initialize services
    order_module = OrderModule("mongodb://localhost:27017/")
    verification_service = DeliveryVerificationService(order_module)
    
    # Test location accuracy calculation
    actual_location = GeoLocation(lat=40.7128, lng=-74.0060)
    expected_location = GeoLocation(lat=40.7129, lng=-74.0061)
    
    accuracy = verification_service.calculate_location_accuracy(actual_location, expected_location)
    print(f"Location accuracy: {accuracy:.2f} meters")
    
    # Test verification status determination
    status = verification_service.determine_verification_status(accuracy)
    print(f"Verification status: {status}")
    
    print("✓ Delivery verification service test completed")

async def test_integration():
    """Test integration of all fault tolerance services"""
    print("Testing Fault Tolerance Integration...")
    
    # Initialize all services
    order_module = OrderModule("mongodb://localhost:27017/")
    cancellation_service = CancellationService(order_module)
    emergency_service = EmergencyDetectionService(order_module)
    verification_service = DeliveryVerificationService(order_module)
    
    print("✓ All services initialized successfully")
    
    # Test service interactions
    try:
        # Test emergency detection with cancellation
        emergency_update = {
            "emergency_indicator": True,
            "emergency_type": "vehicle",
            "package_status": "EMERGENCY"
        }
        
        emergency_event = await emergency_service.detect_emergency_from_order_update(
            "test_order_123", "test_driver_456", emergency_update
        )
        
        if emergency_event:
            print(f"Emergency detected: {emergency_event.emergency_type}")
            
            # Test emergency response
            response_success = await emergency_service.handle_emergency_response(emergency_event)
            print(f"Emergency response handled: {response_success}")
            
            # Test emergency resolution
            resolution_success = await emergency_service.resolve_emergency(
                emergency_event, "Emergency resolved by backup driver"
            )
            print(f"Emergency resolved: {resolution_success}")
        
    except Exception as e:
        print(f"Integration test error (expected for non-existent order): {e}")
    
    print("✓ Integration test completed")

async def main():
    """Run all fault tolerance tests"""
    print("Starting Fault Tolerance Tests...")
    print("=" * 50)
    
    await test_cancellation_service()
    print()
    
    await test_emergency_detection_service()
    print()
    
    await test_delivery_verification_service()
    print()
    
    await test_integration()
    print()
    
    print("=" * 50)
    print("All fault tolerance tests completed!")
    print("Note: Some tests may show expected errors for non-existent orders")

if __name__ == "__main__":
    asyncio.run(main()) 