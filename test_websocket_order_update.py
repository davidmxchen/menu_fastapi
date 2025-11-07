#!/usr/bin/env python3
"""
WebSocket test script for order update functionality.
This script tests the order_update functionality through WebSocket connections.
"""

import asyncio
import websockets
import json
import uuid
import sys
import os

# Add the project root to Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

# Test data
TEST_REGION_ID = "Flushing_11354_A"
TEST_DRIVER_ID = "test_driver_websocket"
TEST_BUSINESS_ID = "test_business_websocket"

def generate_test_order_data():
    """Generate test order data for WebSocket testing"""
    order_package_id = f"test_order_package_{uuid.uuid4()}"
    unique_id = f"test_unique_{uuid.uuid4()}"
    
    return {
        "order_package_id": order_package_id,
        "unique_id": unique_id,
        "order_id": unique_id,
        "region_id": TEST_REGION_ID,
        "business_id": TEST_BUSINESS_ID,
        "driver_id": TEST_DRIVER_ID,
        "driver_info": {
            "name": "Test Driver",
            "phone": "9876543210",
            "vehicle": "Toyota Camry"
        },
        "driver_name": "Test Driver"
    }

async def test_websocket_order_update():
    """Test order update through WebSocket"""
    print("🧪 Testing WebSocket Order Update Functionality")
    print("=" * 50)
    
    # WebSocket URL
    ws_url = f"ws://localhost:8000/ws/driver_connection/{TEST_DRIVER_ID}"
    print(f"Connecting to: {ws_url}")
    
    try:
        # Connect to WebSocket
        async with websockets.connect(ws_url) as websocket:
            print("✅ WebSocket connection established")
            
            # Test data
            test_data = generate_test_order_data()
            
            # Test PICKED_UP status
            print("\n1. Testing PICKED_UP status update...")
            picked_up_message = {
                "message_type": "order_update",
                "data": {
                    **test_data,
                    "package_status": "PICKED_UP",
                    "location": {
                        "lat": 40.7593046,
                        "lng": -73.82913429999999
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
            
            # Test ON_DELIVERY status
            print("\n2. Testing ON_DELIVERY status update...")
            on_delivery_message = {
                "message_type": "order_update",
                "data": {
                    **test_data,
                    "package_status": "ON_DELIVERY",
                    "location": {
                        "lat": 40.7593046,
                        "lng": -73.82913429999999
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
            
            # Test DELIVERED status
            print("\n3. Testing DELIVERED status update...")
            delivered_message = {
                "message_type": "order_update",
                "data": {
                    **test_data,
                    "package_status": "DELIVERED",
                    "location": {
                        "lat": 40.7593046,
                        "lng": -73.82913429999999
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
            
            # Test error handling - invalid status
            print("\n4. Testing error handling (invalid status)...")
            invalid_message = {
                "message_type": "order_update",
                "data": {
                    **test_data,
                    "package_status": "INVALID_STATUS",
                    "location": {
                        "lat": 40.7593046,
                        "lng": -73.82913429999999
                    }
                }
            }
            
            await websocket.send(json.dumps(invalid_message))
            response = await websocket.recv()
            response_data = json.loads(response)
            print(f"Response: {response_data}")
            
            if "error" in response_data:
                print("✅ Error handling working correctly")
            else:
                print(f"❌ Expected error response, got: {response_data}")
                return False
            
            print("\n🎉 WEB SOCKET TESTS PASSED!")
            print("✅ WebSocket connection working")
            print("✅ Order update messages being processed")
            print("✅ Error handling working correctly")
            
            return True
            
    except websockets.exceptions.ConnectionRefused:
        print("❌ Connection refused. Make sure the server is running on localhost:8000")
        return False
    except Exception as e:
        print(f"❌ WebSocket test failed: {e}")
        return False

async def test_websocket_connection():
    """Test basic WebSocket connection"""
    print("🧪 Testing WebSocket Connection")
    print("=" * 50)
    
    ws_url = f"ws://localhost:8000/ws/driver_connection/{TEST_DRIVER_ID}"
    print(f"Connecting to: {ws_url}")
    
    try:
        async with websockets.connect(ws_url) as websocket:
            print("✅ WebSocket connection established successfully")
            
            # Send a simple ping message
            ping_message = {
                "message_type": "ping",
                "data": {"driver_id": TEST_DRIVER_ID}
            }
            
            await websocket.send(json.dumps(ping_message))
            response = await websocket.recv()
            response_data = json.loads(response)
            print(f"Ping response: {response_data}")
            
            print("✅ WebSocket connection test passed")
            return True
            
    except websockets.exceptions.ConnectionRefused:
        print("❌ Connection refused. Make sure the server is running on localhost:8000")
        return False
    except Exception as e:
        print(f"❌ WebSocket connection test failed: {e}")
        return False

async def main():
    """Main test function"""
    print("🚀 Starting WebSocket Order Update Tests")
    print("=" * 50)
    
    # Test 1: Basic WebSocket connection
    connection_passed = await test_websocket_connection()
    
    if not connection_passed:
        print("\n❌ WebSocket connection failed. Please make sure:")
        print("1. The server is running (python -m uvicorn app.main:app --reload)")
        print("2. Redis is running (redis-server)")
        print("3. MongoDB is running")
        return 1
    
    # Test 2: Order update functionality
    order_update_passed = await test_websocket_order_update()
    
    print("\n📊 TEST SUMMARY")
    print("=" * 50)
    print(f"WebSocket Connection: {'✅ PASSED' if connection_passed else '❌ FAILED'}")
    print(f"Order Update Functionality: {'✅ PASSED' if order_update_passed else '❌ FAILED'}")
    
    if connection_passed and order_update_passed:
        print("\n🎉 ALL WEB SOCKET TESTS PASSED!")
        print("The WebSocket order_update functionality is working correctly.")
        return 0
    else:
        print("\n💥 SOME TESTS FAILED!")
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