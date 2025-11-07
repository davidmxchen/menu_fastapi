import asyncio
import websockets
import json
import redis.asyncio as redis
import time

async def test_driver_websocket():
    """Test driver WebSocket connection and Redis pubsub"""
    
    # Test driver ID
    driver_id = "59c522f3-9fa2-4336-ab35-142cbca64a18"
    
    # Connect to Redis
    redis_client = redis.Redis(host='localhost', port=6379, db=0)
    
    # Test message
    test_message = {
        "message_type": "order_assignment",
        "data": {
            "order_package_id": "test-package-123",
            "unique_id": "test-unique-123",
            "order_id": "test-order-123",
            "driver_id": driver_id,
            "pickup_location": {"lat": 37.7749, "lng": -122.4194},
            "delivery_location": {"lat": 37.7849, "lng": -122.4094},
            "region_id": "test-region",
            "business_id": "test-business",
            "package_type": "DELIVERY",
            "assignment_protocol": "test"
        }
    }
    
    print(f"Testing driver WebSocket for driver: {driver_id}")
    print(f"Test message: {json.dumps(test_message, indent=2)}")
    
    # Connect to driver WebSocket
    uri = f"ws://localhost:8000/ws/driver_connection/{driver_id}"
    print(f"Connecting to: {uri}")
    
    try:
        async with websockets.connect(uri) as websocket:
            print("Connected to driver WebSocket")
            
            # Wait a moment for subscription to be established
            await asyncio.sleep(1)
            
            # Publish test message to Redis
            channel = f"driver_notifications:{driver_id}"
            print(f"Publishing to Redis channel: {channel}")
            
            result = await redis_client.publish(channel, json.dumps(test_message))
            print(f"Redis publish result: {result} subscribers")
            
            # Wait for message to be received
            print("Waiting for WebSocket message...")
            try:
                message = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                print(f"Received WebSocket message: {message}")
                
                # Parse the message
                parsed_message = json.loads(message)
                print(f"Parsed message: {json.dumps(parsed_message, indent=2)}")
                
                if parsed_message.get("message_type") == "order_assignment":
                    print("✅ SUCCESS: Driver received order assignment!")
                else:
                    print("❌ FAILED: Unexpected message type")
                    
            except asyncio.TimeoutError:
                print("❌ TIMEOUT: No message received within 5 seconds")
                
    except Exception as e:
        print(f"❌ ERROR: {e}")
    
    finally:
        await redis_client.close()

if __name__ == "__main__":
    asyncio.run(test_driver_websocket()) 