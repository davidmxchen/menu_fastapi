#!/usr/bin/env python3
"""
Direct test script for order update functionality.
This script tests that package_status updates are being properly added to the order package log.
"""

import sys
import os
import uuid
from datetime import datetime

# Add the project root to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.main import order_module_db
from app.models import OrderPackage, GeoLocation, PackageSize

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

def test_order_update_logging():
    """Test that order update logging works correctly"""
    print("🧪 Testing Order Update Logging Functionality")
    print("=" * 50)
    
    try:
        # Create test order package
        print("1. Creating test order package...")
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        if result is None:
            print("❌ Failed to create order package")
            return False
        print("✅ Order package created successfully")
        
        # Log initial package creation
        print("2. Logging initial package creation...")
        order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
        
        # Get initial log count
        initial_log = order_module_db.get_package_log(order_package.order_package_id)
        initial_log_count = len(initial_log)
        print(f"✅ Initial log count: {initial_log_count}")
        
        # Test PICKED_UP status update
        print("3. Testing PICKED_UP status update...")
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
        
        if not success:
            print("❌ Failed to log PICKED_UP status")
            return False
        print("✅ PICKED_UP status logged successfully")
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(order_package.order_package_id)
        if len(updated_log) != initial_log_count + 1:
            print(f"❌ Expected {initial_log_count + 1} log entries, got {len(updated_log)}")
            return False
        print("✅ Log entry count verified")
        
        # Find the PICKED_UP log entry
        picked_up_entry = None
        for entry in updated_log:
            if entry.package_status == "PICKED_UP" and entry.event_source == "DRIVER":
                picked_up_entry = entry
                break
        
        if picked_up_entry is None:
            print("❌ PICKED_UP log entry not found")
            return False
        
        # Verify log entry details
        print("4. Verifying log entry details...")
        assert picked_up_entry.event_source == "DRIVER"
        assert picked_up_entry.event_source_id == TEST_DRIVER_ID
        assert picked_up_entry.event_source_name == "Test Driver"
        assert picked_up_entry.order_status == "ORDER_PICKED_UP"
        assert picked_up_entry.package_status == "PICKED_UP"
        assert "Package picked up by Test Driver" in picked_up_entry.event_notes
        assert picked_up_entry.package_location is not None
        assert picked_up_entry.package_location["lat"] == 40.7593046
        assert picked_up_entry.package_location["lng"] == -73.82913429999999
        print("✅ Log entry details verified")
        
        # Test ON_DELIVERY status update
        print("5. Testing ON_DELIVERY status update...")
        success = order_module_db.log_package_on_delivery(
            order_package.order_package_id,
            TEST_DRIVER_ID,
            "Test Driver",
            location_dict,
            "Package on delivery by Test Driver"
        )
        
        if not success:
            print("❌ Failed to log ON_DELIVERY status")
            return False
        print("✅ ON_DELIVERY status logged successfully")
        
        # Test DELIVERED status update
        print("6. Testing DELIVERED status update...")
        success = order_module_db.log_package_delivered(
            order_package.order_package_id,
            TEST_DRIVER_ID,
            "Test Driver",
            location_dict,
            "Package delivered by Test Driver"
        )
        
        if not success:
            print("❌ Failed to log DELIVERED status")
            return False
        print("✅ DELIVERED status logged successfully")
        
        # Verify final log count
        final_log = order_module_db.get_package_log(order_package.order_package_id)
        expected_count = initial_log_count + 3  # Initial + PICKED_UP + ON_DELIVERY + DELIVERED
        if len(final_log) != expected_count:
            print(f"❌ Expected {expected_count} log entries, got {len(final_log)}")
            return False
        print(f"✅ Final log count verified: {len(final_log)} entries")
        
        # Verify all expected log entries exist
        print("7. Verifying all log entries...")
        statuses = ["PICKED_UP", "ON_DELIVERY", "DELIVERED"]
        for status in statuses:
            found = False
            for entry in final_log:
                if entry.package_status == status and entry.event_source == "DRIVER":
                    found = True
                    break
            if not found:
                print(f"❌ Log entry for {status} not found")
                return False
        print("✅ All expected log entries found")
        
        # Cleanup
        print("8. Cleaning up test data...")
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
            print("✅ Test data cleaned up")
        except Exception as e:
            print(f"⚠️ Warning: Error cleaning up test data: {e}")
        
        print("\n🎉 ALL TESTS PASSED!")
        print("=" * 50)
        print("✅ Order update logging functionality is working correctly")
        print("✅ Package status updates are being added to the order package log")
        print("✅ Driver information is being captured correctly")
        print("✅ Location data is being stored properly")
        print("✅ Complete order lifecycle is being tracked")
        
        return True
        
    except Exception as e:
        print(f"❌ Test failed with error: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_package_status_update():
    """Test that package status updates work correctly"""
    print("\n🧪 Testing Package Status Update Functionality")
    print("=" * 50)
    
    try:
        # Create test order package
        print("1. Creating test order package...")
        order_package = generate_test_order_package()
        
        # Save to database
        result = order_module_db.create_order_package(order_package)
        if result is None:
            print("❌ Failed to create order package")
            return False
        print("✅ Order package created successfully")
        
        # Test updating package status
        print("2. Testing package status update...")
        current_location = GeoLocation(lat=40.7593046, lng=-73.82913429999999)
        success = order_module_db.update_package_status(
            order_package.order_package_id,
            "PICKED_UP",
            current_location
        )
        
        if not success:
            print("❌ Failed to update package status")
            return False
        print("✅ Package status updated successfully")
        
        # Verify package status was updated
        updated_package = order_module_db.get_order_package(order_package.order_package_id)
        if updated_package.package_status != "PICKED_UP":
            print(f"❌ Expected package status PICKED_UP, got {updated_package.package_status}")
            return False
        print("✅ Package status verified")
        
        # Verify location was updated
        if updated_package.current_location is None:
            print("❌ Current location not updated")
            return False
        if updated_package.current_location.lat != 40.7593046:
            print(f"❌ Expected lat 40.7593046, got {updated_package.current_location.lat}")
            return False
        print("✅ Location data verified")
        
        # Cleanup
        print("3. Cleaning up test data...")
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
            print("✅ Test data cleaned up")
        except Exception as e:
            print(f"⚠️ Warning: Error cleaning up test data: {e}")
        
        print("\n🎉 PACKAGE STATUS UPDATE TEST PASSED!")
        print("✅ Package status updates are working correctly")
        
        return True
        
    except Exception as e:
        print(f"❌ Test failed with error: {e}")
        import traceback
        traceback.print_exc()
        return False

def main():
    """Main test function"""
    print("🚀 Starting Order Update Logging Tests")
    print("=" * 50)
    
    # Test 1: Order update logging
    test1_passed = test_order_update_logging()
    
    # Test 2: Package status update
    test2_passed = test_package_status_update()
    
    print("\n📊 TEST SUMMARY")
    print("=" * 50)
    print(f"Order Update Logging: {'✅ PASSED' if test1_passed else '❌ FAILED'}")
    print(f"Package Status Update: {'✅ PASSED' if test2_passed else '❌ FAILED'}")
    
    if test1_passed and test2_passed:
        print("\n🎉 ALL TESTS PASSED!")
        print("The order_update functionality is working correctly.")
        print("Package status updates are being properly added to the order package log.")
        return 0
    else:
        print("\n💥 SOME TESTS FAILED!")
        print("Please check the output above for details.")
        return 1

if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code) 