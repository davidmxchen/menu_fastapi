import pytest
import json
import uuid
import asyncio
from datetime import datetime
from app.main import order_module_db
from app.models import OrderPackage, GeoLocation, PackageSize, OrderPackageLogEntry
import random

# Test data
TEST_REGION_ID = "Flushing_11354_A"
TEST_DRIVER_ID = "test_driver_order_update"
TEST_BUSINESS_ID = "test_business_order_update"

def generate_test_order_package():
    """Generate a test order package for testing"""
    order_package_id = f"test_order_package_{uuid.uuid4()}"
    unique_id = f"test_unique_{uuid.uuid4()}"
    
    return OrderPackage(
        order_package_id=order_package_id,
        unique_id=unique_id,
        order_id=unique_id,
        order_info={
            "unique_id": unique_id,
            "business_id": TEST_BUSINESS_ID,
            "total": 25.99,
            "customer_info": {
                "name": "Test Customer",
                "phone": "1234567890"
            }
        },
        region_id=TEST_REGION_ID,
        business_id=TEST_BUSINESS_ID,
        package_type="DELIVERY",
        package_size=PackageSize(
            width=10.0,
            height=10.0,
            length=10.0,
            weight=1.0
        ),
        delivery_charge=5.99,
        pickup_location=GeoLocation(lat=40.7593046, lng=-73.82913429999999),
        delivery_location=GeoLocation(lat=40.7593046, lng=-73.82913429999999),
        current_location=GeoLocation(lat=40.7593046, lng=-73.82913429999999),
        pickup_address={
            "street": "135-20 39th Ave",
            "city": "Flushing",
            "state": "NY",
            "zip": "11354"
        },
        delivery_address={
            "street": "136-20 Roosevelt Ave",
            "city": "Flushing",
            "state": "NY",
            "zip": "11354"
        },
        created_at=datetime.now(),
        order_status="READY",
        package_status="ASSIGNED",
        driver_id=TEST_DRIVER_ID,
        driver_info={
            "name": "Test Driver",
            "phone": "9876543210",
            "vehicle": "Toyota Camry"
        }
    )

class TestOrderUpdateLoggingDirect:
    """Test cases for order_update functionality using direct database calls"""
    
    def test_log_package_picked_up_direct(self):
        """Test that PICKED_UP status update is logged in package log using direct calls"""
        # Create test order package
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        assert result is not None
        
        # Log initial package creation
        order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
        
        # Get initial log count
        initial_log = order_module_db.get_package_log(order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Test the log_package_picked_up function directly
        location_dict = {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        }
        
        success = order_module_db.log_package_picked_up(
            order_package.order_package_id,
            TEST_DRIVER_ID,
            "Test Driver",
            location_dict,
            "Package picked up by Test Driver"
        )
        
        assert success is True
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the PICKED_UP log entry
        picked_up_entry = None
        for entry in updated_log:
            if entry.package_status == "PICKED_UP" and entry.event_source == "DRIVER":
                picked_up_entry = entry
                break
        
        assert picked_up_entry is not None
        assert picked_up_entry.event_source == "DRIVER"
        assert picked_up_entry.event_source_id == TEST_DRIVER_ID
        assert picked_up_entry.event_source_name == "Test Driver"
        assert picked_up_entry.order_status == "ORDER_PICKED_UP"
        assert picked_up_entry.package_status == "PICKED_UP"
        assert "Package picked up by Test Driver" in picked_up_entry.event_notes
        assert picked_up_entry.package_location is not None
        assert picked_up_entry.package_location["lat"] == 40.7593046
        assert picked_up_entry.package_location["lng"] == -73.82913429999999
        
        # Cleanup
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
        except Exception as e:
            print(f"Error cleaning up test order package: {e}")
    
    def test_log_package_on_delivery_direct(self):
        """Test that ON_DELIVERY status update is logged in package log using direct calls"""
        # Create test order package
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        assert result is not None
        
        # Log initial package creation
        order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
        
        # Get initial log count
        initial_log = order_module_db.get_package_log(order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Test the log_package_on_delivery function directly
        location_dict = {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        }
        
        success = order_module_db.log_package_on_delivery(
            order_package.order_package_id,
            TEST_DRIVER_ID,
            "Test Driver",
            location_dict,
            "Package on delivery by Test Driver"
        )
        
        assert success is True
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the ON_DELIVERY log entry
        on_delivery_entry = None
        for entry in updated_log:
            if entry.package_status == "ON_DELIVERY" and entry.event_source == "DRIVER":
                on_delivery_entry = entry
                break
        
        assert on_delivery_entry is not None
        assert on_delivery_entry.event_source == "DRIVER"
        assert on_delivery_entry.event_source_id == TEST_DRIVER_ID
        assert on_delivery_entry.event_source_name == "Test Driver"
        assert on_delivery_entry.order_status == "ORDER_ON_DELIVERY"
        assert on_delivery_entry.package_status == "ON_DELIVERY"
        assert "Package on delivery by Test Driver" in on_delivery_entry.event_notes
        assert on_delivery_entry.package_location is not None
        
        # Cleanup
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
        except Exception as e:
            print(f"Error cleaning up test order package: {e}")
    
    def test_log_package_delivered_direct(self):
        """Test that DELIVERED status update is logged in package log using direct calls"""
        # Create test order package
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        assert result is not None
        
        # Log initial package creation
        order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
        
        # Get initial log count
        initial_log = order_module_db.get_package_log(order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Test the log_package_delivered function directly
        location_dict = {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        }
        
        success = order_module_db.log_package_delivered(
            order_package.order_package_id,
            TEST_DRIVER_ID,
            "Test Driver",
            location_dict,
            "Package delivered by Test Driver"
        )
        
        assert success is True
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the DELIVERED log entry
        delivered_entry = None
        for entry in updated_log:
            if entry.package_status == "DELIVERED" and entry.event_source == "DRIVER":
                delivered_entry = entry
                break
        
        assert delivered_entry is not None
        assert delivered_entry.event_source == "DRIVER"
        assert delivered_entry.event_source_id == TEST_DRIVER_ID
        assert delivered_entry.event_source_name == "Test Driver"
        assert delivered_entry.order_status == "ORDER_DELIVERED"
        assert delivered_entry.package_status == "DELIVERED"
        assert "Package delivered by Test Driver" in delivered_entry.event_notes
        assert delivered_entry.package_location is not None
        
        # Cleanup
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
        except Exception as e:
            print(f"Error cleaning up test order package: {e}")
    
    def test_log_package_cancelled_direct(self):
        """Test that CANCELLED status update is logged in package log using direct calls"""
        # Create test order package
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        assert result is not None
        
        # Log initial package creation
        order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
        
        # Get initial log count
        initial_log = order_module_db.get_package_log(order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Test the log_package_cancelled function directly
        success = order_module_db.log_package_cancelled(
            order_package.order_package_id,
            "Customer requested cancellation",
            TEST_DRIVER_ID,
            "Test Driver",
            "driver"
        )
        
        assert success is True
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the CANCELLED log entry
        cancelled_entry = None
        for entry in updated_log:
            if entry.package_status == "CANCELLED" and entry.event_source == "DRIVER":
                cancelled_entry = entry
                break
        
        assert cancelled_entry is not None
        assert cancelled_entry.event_source == "DRIVER"
        assert cancelled_entry.event_source_id == TEST_DRIVER_ID
        assert cancelled_entry.event_source_name == "Test Driver"
        assert cancelled_entry.order_status == "ORDER_CANCELLED"
        assert cancelled_entry.package_status == "CANCELLED"
        assert "Package cancelled: Customer requested cancellation" in cancelled_entry.event_notes
        
        # Cleanup
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
        except Exception as e:
            print(f"Error cleaning up test order package: {e}")
    
    def test_complete_order_lifecycle_direct(self):
        """Test complete order lifecycle with all status updates using direct calls"""
        # Create test order package
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        assert result is not None
        
        # Log initial package creation
        order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
        
        # Track all status updates
        status_updates = [
            ("PICKED_UP", order_module_db.log_package_picked_up),
            ("ON_DELIVERY", order_module_db.log_package_on_delivery),
            ("DELIVERED", order_module_db.log_package_delivered)
        ]
        
        location_dict = {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        }
        
        for status, log_function in status_updates:
            # Get current log count
            current_log = order_module_db.get_package_log(order_package.order_package_id)
            current_log_count = len(current_log)
            
            # Call the appropriate log function
            if status == "PICKED_UP":
                success = log_function(
                    order_package.order_package_id,
                    TEST_DRIVER_ID,
                    "Test Driver",
                    location_dict,
                    f"Package {status.lower().replace('_', ' ')} by Test Driver"
                )
            elif status == "ON_DELIVERY":
                success = log_function(
                    order_package.order_package_id,
                    TEST_DRIVER_ID,
                    "Test Driver",
                    location_dict,
                    f"Package {status.lower().replace('_', ' ')} by Test Driver"
                )
            elif status == "DELIVERED":
                success = log_function(
                    order_package.order_package_id,
                    TEST_DRIVER_ID,
                    "Test Driver",
                    location_dict,
                    f"Package {status.lower().replace('_', ' ')} by Test Driver"
                )
            
            assert success is True
            
            # Verify log entry was added
            updated_log = order_module_db.get_package_log(order_package.order_package_id)
            assert len(updated_log) == current_log_count + 1
            
            # Find the new log entry
            new_entry = None
            for entry in updated_log:
                if entry.package_status == status and entry.event_source == "DRIVER":
                    new_entry = entry
                    break
            
            assert new_entry is not None
            assert new_entry.event_source == "DRIVER"
            assert new_entry.event_source_id == TEST_DRIVER_ID
            assert new_entry.event_source_name == "Test Driver"
            assert new_entry.package_status == status
            assert new_entry.package_location is not None
        
        # Verify all expected log entries exist
        final_log = order_module_db.get_package_log(order_package.order_package_id)
        assert len(final_log) >= len(status_updates) + 1  # +1 for initial creation log
        
        # Verify specific log entries for each status
        status_to_order_status = {
            "PICKED_UP": "ORDER_PICKED_UP",
            "ON_DELIVERY": "ORDER_ON_DELIVERY", 
            "DELIVERED": "ORDER_DELIVERED"
        }
        
        for status, _ in status_updates:
            found_entry = None
            for entry in final_log:
                if entry.package_status == status and entry.event_source == "DRIVER":
                    found_entry = entry
                    break
            
            assert found_entry is not None
            assert found_entry.order_status == status_to_order_status[status]
            assert found_entry.package_location is not None
            assert "Test Driver" in found_entry.event_notes
        
        # Cleanup
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
        except Exception as e:
            print(f"Error cleaning up test order package: {e}")
    
    def test_update_package_status_and_log(self):
        """Test that updating package status and logging work together"""
        # Create test order package
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        assert result is not None
        
        # Log initial package creation
        order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
        
        # Test updating package status
        current_location = GeoLocation(lat=40.7593046, lng=-73.82913429999999)
        success = order_module_db.update_package_status(
            order_package.order_package_id,
            "PICKED_UP",
            current_location
        )
        
        assert success is True
        
        # Verify package status was updated
        updated_package = order_module_db.get_order_package(order_package.order_package_id)
        assert updated_package.package_status == "PICKED_UP"
        assert updated_package.current_location is not None
        assert updated_package.current_location.lat == 40.7593046
        assert updated_package.current_location.lng == -73.82913429999999
        
        # Now test logging the status update
        location_dict = {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        }
        
        log_success = order_module_db.log_package_picked_up(
            order_package.order_package_id,
            TEST_DRIVER_ID,
            "Test Driver",
            location_dict,
            "Package picked up by Test Driver"
        )
        
        assert log_success is True
        
        # Verify log entry was added
        log_entries = order_module_db.get_package_log(order_package.order_package_id)
        assert len(log_entries) >= 2  # Initial creation + picked up
        
        # Find the PICKED_UP log entry
        picked_up_entry = None
        for entry in log_entries:
            if entry.package_status == "PICKED_UP" and entry.event_source == "DRIVER":
                picked_up_entry = entry
                break
        
        assert picked_up_entry is not None
        assert picked_up_entry.event_source == "DRIVER"
        assert picked_up_entry.event_source_id == TEST_DRIVER_ID
        assert picked_up_entry.event_source_name == "Test Driver"
        assert picked_up_entry.order_status == "ORDER_PICKED_UP"
        assert picked_up_entry.package_status == "PICKED_UP"
        assert "Package picked up by Test Driver" in picked_up_entry.event_notes
        assert picked_up_entry.package_location is not None
        
        # Cleanup
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
        except Exception as e:
            print(f"Error cleaning up test order package: {e}")

if __name__ == "__main__":
    # Run the tests
    pytest.main([__file__, "-v"]) 