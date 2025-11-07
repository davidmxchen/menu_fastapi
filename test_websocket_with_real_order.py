#!/usr/bin/env python3
"""
WebSocket test script that creates a real order package and tests order update functionality.
"""

import asyncio
import websockets
import json
import uuid
import sys
import os

# Add the project root to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.main import order_module_db
from app.models import OrderPackage, GeoLocation, PackageSize
from datetime import datetime

# Test data
TEST_REGION_ID = "Flushing_11354_A"
TEST_DRIVER_ID = "test_driver_websocket_real"
TEST_BUSINESS_ID = "test_business_websocket_real"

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

async def test_websocket_with_real_order():
    """Test order update through WebSocket with a real order package"""
    print("🧪 Testing WebSocket Order Update with Real Order Package")
    print("=" * 60)
    
    # Step 1: Create a real order package
    print("1. Creating test order package...")
    order_package = generate_test_order_package()
    
    # Save to database
    result = order_module_db.create_order_package(order_package)
    if result is None:
        print("❌ Failed to create order package")
        return False
    print(f"✅ Order package created successfully: {order_package.order_package_id}")
    
    try:
        # Step 2: Connect to WebSocket
        ws_url = f"ws://localhost:8000/ws/driver_connection/{TEST_DRIVER_ID}"
        print(f"2. Connecting to WebSocket: {ws_url}")
        
        async with websockets.connect(ws_url) as websocket:
            print("✅ WebSocket connection established")
            
            # Step 3: Test PICKED_UP status
            print("\n3. Testing PICKED_UP status update...")
            picked_up_message = {
                "message_type": "order_update",
                "data": {
                    "order_package_id": order_package.order_package_id,
                    "package_status": "PICKED_UP",
                    "driver_id": TEST_DRIVER_ID,
                    "region_id": TEST_REGION_ID,
                    "business_id": TEST_BUSINESS_ID,
                    "location": {
                        "lat": 40.7593046,
                        "lng": -73.82913429999999
                    },
                    "driver_info": {
                        "name": "Test Driver",
                        "phone": "9876543210",
                        "vehicle": "Toyota Camry"
                    }
                }
            }
            
            await websocket.send(json.dumps(picked_up_message))
            response = await websocket.recv()
            response_data = json.loads(response)
            print(f"Response: {response_data}")
            
            if "message" in response_data and "successfully" in response_data["message"]:
                print("✅ PICKED_UP status update successful")
            else:
                print(f"❌ PICKED_UP status update failed: {response_data}")
                return False
            
            # Step 4: Test ON_DELIVERY status
            print("\n4. Testing ON_DELIVERY status update...")
            on_delivery_message = {
                "message_type": "order_update",
                "data": {
                    "order_package_id": order_package.order_package_id,
                    "package_status": "ON_DELIVERY",
                    "driver_id": TEST_DRIVER_ID,
                    "region_id": TEST_REGION_ID,
                    "business_id": TEST_BUSINESS_ID,
                    "location": {
                        "lat": 40.7593046,
                        "lng": -73.82913429999999
                    },
                    "driver_info": {
                        "name": "Test Driver",
                        "phone": "9876543210",
                        "vehicle": "Toyota Camry"
                    }
                }
            }
            
            await websocket.send(json.dumps(on_delivery_message))
            response = await websocket.recv()
            response_data = json.loads(response)
            print(f"Response: {response_data}")
            
            if "message" in response_data and "successfully" in response_data["message"]:
                print("✅ ON_DELIVERY status update successful")
            else:
                print(f"❌ ON_DELIVERY status update failed: {response_data}")
                return False
            
            # Step 5: Test DELIVERED status
            print("\n5. Testing DELIVERED status update...")
            delivered_message = {
                "message_type": "order_update",
                "data": {
                    "order_package_id": order_package.order_package_id,
                    "package_status": "DELIVERED",
                    "driver_id": TEST_DRIVER_ID,
                    "region_id": TEST_REGION_ID,
                    "business_id": TEST_BUSINESS_ID,
                    "location": {
                        "lat": 40.7593046,
                        "lng": -73.82913429999999
                    },
                    "driver_info": {
                        "name": "Test Driver",
                        "phone": "9876543210",
                        "vehicle": "Toyota Camry"
                    }
                }
            }
            
            await websocket.send(json.dumps(delivered_message))
            response = await websocket.recv()
            response_data = json.loads(response)
            print(f"Response: {response_data}")
            
            if "message" in response_data and "successfully" in response_data["message"]:
                print("✅ DELIVERED status update successful")
            else:
                print(f"❌ DELIVERED status update failed: {response_data}")
                return False
            
            # Step 6: Verify log entries were created
            print("\n6. Verifying log entries were created...")
            log_entries = order_module_db.get_package_log(order_package.order_package_id)
            print(f"Found {len(log_entries)} log entries")
            
            expected_statuses = ["PICKED_UP", "ON_DELIVERY", "DELIVERED"]
            found_statuses = []
            
            for entry in log_entries:
                if entry.package_status in expected_statuses and entry.event_source == "DRIVER":
                    found_statuses.append(entry.package_status)
                    print(f"✅ Found log entry for {entry.package_status}")
            
            if len(found_statuses) == len(expected_statuses):
                print("✅ All expected log entries found")
            else:
                print(f"❌ Expected {len(expected_statuses)} log entries, found {len(found_statuses)}")
                return False
            
            print("\n🎉 WEB SOCKET TEST WITH REAL ORDER PASSED!")
            print("✅ WebSocket connection working")
            print("✅ Order update messages being processed")
            print("✅ Log entries being created correctly")
            
            return True
            
    except websockets.exceptions.ConnectionRefused:
        print("❌ Connection refused. Make sure the server is running on localhost:8000")
        return False
    except Exception as e:
        print(f"❌ WebSocket test failed: {e}")
        import traceback
        traceback.print_exc()
        return False
    finally:
        # Cleanup: Delete the test order package
        print("\n7. Cleaning up test data...")
        try:
            order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
            print("✅ Test data cleaned up")
        except Exception as e:
            print(f"⚠️ Warning: Error cleaning up test data: {e}")

async def main():
    """Main test function"""
    print("🚀 Starting WebSocket Test with Real Order Package")
    print("=" * 60)
    
    # Test WebSocket with real order
    test_passed = await test_websocket_with_real_order()
    
    print("\n📊 TEST SUMMARY")
    print("=" * 60)
    print(f"WebSocket with Real Order: {'✅ PASSED' if test_passed else '❌ FAILED'}")
    
    if test_passed:
        print("\n🎉 ALL TESTS PASSED!")
        print("The WebSocket order_update functionality is working correctly with real order packages.")
        return 0
    else:
        print("\n💥 TESTS FAILED!")
        print("Please check the output above for details.")
        return 1

if __name__ == "__main__":
    try:
        exit_code = asyncio.run(main())
        sys.exit(exit_code)
    except KeyboardInterrupt:
        print("\n⏹️ Test interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Test failed with error: {e}")
        sys.exit(1) 