#!/usr/bin/env python3
"""
Test script to debug customer tracking websocket endpoint.
"""

import asyncio
import json
import websockets
import aioredis
from datetime import datetime

async def test_customer_websocket():
    """Test the customer tracking websocket endpoint."""
    try:
        # Connect to the websocket
        uri = "ws://localhost:8000/ws/customer_tracking/test_order_123"
        print(f"Connecting to websocket: {uri}")
        
        async with websockets.connect(uri) as websocket:
            print("✅ Connected to customer tracking websocket")
            
            # Wait for initial messages
            print("Waiting for initial messages...")
            try:
                initial_message = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                print(f"✅ Received initial message: {initial_message}")
            except asyncio.TimeoutError:
                print("⚠️ No initial message received within 5 seconds")
            
            # Test sending a message to the websocket
            test_message = {
                "message_type": "order_update",
                "data": {
                    "action": "cancel_order",
                    "order_package_id": "test_order_123",
                    "region_id": "test_region",
                    "business_id": "test_business",
                    "cancellation_time": datetime.now().isoformat()
                }
            }
            
            await websocket.send(json.dumps(test_message))
            print(f"✅ Sent test message to websocket: {test_message}")
            
            # Wait for response
            try:
                response = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                print(f"✅ Received response: {response}")
            except asyncio.TimeoutError:
                print("⚠️ No response received within 5 seconds")
            
    except Exception as e:
        print(f"❌ Websocket test failed: {e}")

async def test_redis_publish_to_websocket():
    """Test publishing a message to Redis and see if websocket receives it."""
    try:
        # Connect to Redis
        redis_client = await aioredis.from_url('redis://localhost:6379')
        
        # Connect to websocket
        uri = "ws://localhost:8000/ws/customer_tracking/test_order_123"
        
        async with websockets.connect(uri) as websocket:
            print("✅ Connected to customer tracking websocket")
            
            # Wait a moment for subscription to be established
            await asyncio.sleep(1)
            
            # Publish a message to Redis
            order_package_id = "test_order_123"
            channel_name = f"order_tracking:{order_package_id}"
            
            test_message = {
                "type": "order_update",
                "data": {
                    "order_package_id": order_package_id,
                    "status": "ASSIGNED",
                    "driver_id": "test_driver_123",
                    "timestamp": datetime.now().isoformat()
                }
            }
            
            await redis_client.publish(channel_name, json.dumps(test_message))
            print(f"✅ Published message to Redis channel: {channel_name}")
            
            # Wait for websocket to receive the message
            try:
                websocket_message = await asyncio.wait_for(websocket.recv(), timeout=5.0)
                print(f"✅ Websocket received message: {websocket_message}")
            except asyncio.TimeoutError:
                print("❌ Websocket did not receive message from Redis")
            
            await redis_client.close()
            
    except Exception as e:
        print(f"❌ Redis publish test failed: {e}")

async def main():
    """Run all tests."""
    print("=== Customer Websocket Test ===")
    await test_customer_websocket()
    
    print("\n=== Redis Publish to Websocket Test ===")
    await test_redis_publish_to_websocket()

if __name__ == "__main__":
    asyncio.run(main()) 