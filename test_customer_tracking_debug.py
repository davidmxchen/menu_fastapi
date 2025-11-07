#!/usr/bin/env python3
"""
Test script to debug customer tracking websocket Redis message issues.
"""

import asyncio
import json
import aioredis
from datetime import datetime

async def test_redis_connection():
    """Test Redis connection and basic operations."""
    try:
        # Connect to Redis
        redis_client = await aioredis.from_url('redis://localhost:6379')
        
        # Test basic connection
        await redis_client.ping()
        print("✅ Redis connection successful")
        
        # Test publish/subscribe
        test_channel = "test_channel"
        test_message = {"test": "data", "timestamp": datetime.now().isoformat()}
        
        # Create pubsub
        pubsub = redis_client.pubsub()
        await pubsub.subscribe(test_channel)
        print(f"✅ Subscribed to channel: {test_channel}")
        
        # Publish a test message
        await redis_client.publish(test_channel, json.dumps(test_message))
        print(f"✅ Published test message to {test_channel}")
        
        # Try to receive the message
        message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
        if message:
            print(f"✅ Received message: {message}")
        else:
            print("❌ No message received")
        
        await pubsub.unsubscribe(test_channel)
        await pubsub.close()
        await redis_client.close()
        
    except Exception as e:
        print(f"❌ Redis connection failed: {e}")

async def test_order_tracking_channel():
    """Test the specific order_tracking channel."""
    try:
        redis_client = await aioredis.from_url('redis://localhost:6379')
        
        # Test with a specific order_package_id
        order_package_id = "test_order_123"
        channel_name = f"order_tracking:{order_package_id}"
        
        # Create pubsub
        pubsub = redis_client.pubsub()
        await pubsub.subscribe(channel_name)
        print(f"✅ Subscribed to channel: {channel_name}")
        
        # Publish a test order update
        test_update = {
            "type": "order_update",
            "data": {
                "order_package_id": order_package_id,
                "status": "ASSIGNED",
                "driver_id": "test_driver_123",
                "timestamp": datetime.now().isoformat()
            }
        }
        
        await redis_client.publish(channel_name, json.dumps(test_update))
        print(f"✅ Published test order update to {channel_name}")
        
        # Try to receive the message
        message = await pubsub.get_message(ignore_subscribe_messages=True, timeout=1.0)
        if message:
            print(f"✅ Received order tracking message: {message}")
            try:
                data = json.loads(message["data"])
                print(f"✅ Parsed message data: {data}")
            except json.JSONDecodeError as e:
                print(f"❌ Failed to parse message: {e}")
        else:
            print("❌ No order tracking message received")
        
        await pubsub.unsubscribe(channel_name)
        await pubsub.close()
        await redis_client.close()
        
    except Exception as e:
        print(f"❌ Order tracking test failed: {e}")

async def main():
    """Run all tests."""
    print("=== Redis Connection Test ===")
    await test_redis_connection()
    
    print("\n=== Order Tracking Channel Test ===")
    await test_order_tracking_channel()

if __name__ == "__main__":
    asyncio.run(main()) 