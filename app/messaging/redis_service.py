
import json
import asyncio
import logging
from typing import Dict, Any, List, Callable, Awaitable, Optional, Tuple
import redis.asyncio as redis

logger = logging.getLogger(__name__)

class RedisService:
    """Service to handle Redis communication and caching"""
    
    def __init__(self, url: str = "redis://localhost:6379"):
        self.url = url
        self.redis = None
        self.pubsub = None
        self.handlers = {}
        self.pubsub_task = None
    
    async def connect(self):
        """Connect to Redis"""
        try:
            self.redis = redis.from_url(self.url, decode_responses=True)
            # Test the connection
            await self.redis.ping()
            logger.info("Connected to Redis")
            return True
        except Exception as e:
            logger.error(f"Error connecting to Redis: {e}")
            return False
    
    async def get(self, key: str) -> Optional[str]:
        """Get a value from Redis"""
        if not self.redis:
            await self.connect()
        try:
            return await self.redis.get(key)
        except Exception as e:
            logger.error(f"Error getting key {key} from Redis: {e}")
            return None
    
    async def set(self, key: str, value: str, expiry: int = None) -> bool:
        """Set a value in Redis with optional expiry in seconds"""
        if not self.redis:
            await self.connect()
        try:
            if expiry:
                await self.redis.setex(key, expiry, value)
            else:
                await self.redis.set(key, value)
            return True
        except Exception as e:
            logger.error(f"Error setting key {key} in Redis: {e}")
            return False
    
    async def delete(self, key: str) -> bool:
        """Delete a key from Redis"""
        if not self.redis:
            await self.connect()
        try:
            await self.redis.delete(key)
            return True
        except Exception as e:
            logger.error(f"Error deleting key {key} from Redis: {e}")
            return False
    
    async def publish(self, channel: str, message: Dict[str, Any]) -> bool:
        """Publish a message to a Redis channel"""
        if not self.redis:
            await self.connect()
        try:
            await self.redis.publish(channel, json.dumps(message))
            logger.info(f"Published message to {channel}: {message}")
            return True
        except Exception as e:
            logger.error(f"Error publishing to channel {channel}: {e}")
            return False
    
    async def register_handler(self, channel: str, handler: Callable[[Dict[str, Any]], Awaitable[None]]):
        """Register a handler for a specific channel"""
        self.handlers[channel] = handler
        logger.info(f"Registered handler for channel {channel}")
    
    async def start_subscriber(self):
        """Start the subscriber to listen for messages"""
        if not self.redis:
            await self.connect()
        
        if not self.handlers:
            logger.warning("No handlers registered for Redis channels")
            return
        
        try:
            self.pubsub = self.redis.pubsub()
            await self.pubsub.subscribe(*self.handlers.keys())
            logger.info(f"Subscribed to channels: {list(self.handlers.keys())}")
            
            # Start the pubsub task
            self.pubsub_task = asyncio.create_task(self._process_messages())
        except Exception as e:
            logger.error(f"Error starting Redis subscriber: {e}")
    
    async def _process_messages(self):
        """Process messages received from Redis channels"""
        try:
            async for message in self.pubsub.listen():
                if message['type'] == 'message':
                    channel = message['channel']
                    data = json.loads(message['data'])
                    handler = self.handlers.get(channel)
                    
                    if handler:
                        try:
                            logger.info(f"Received message on channel {channel}: {data}")
                            await handler(data)
                        except Exception as e:
                            logger.error(f"Error processing message from channel {channel}: {e}")
        except Exception as e:
            logger.error(f"Error in Redis pubsub loop: {e}")
        finally:
            if self.pubsub:
                await self.pubsub.unsubscribe()
    
    async def add_driver_location(self, driver_id: str, longitude: float, latitude: float) -> bool:
        """Add a driver location to the geospatial index"""
        if not self.redis:
            await self.connect()
        try:
            await self.redis.geoadd("driver_locations", longitude, latitude, driver_id)
            return True
        except Exception as e:
            logger.error(f"Error adding driver location for {driver_id}: {e}")
            return False
    
    async def get_nearby_drivers(self, longitude: float, latitude: float, radius: float = 5, unit: str = "km", count: int = 10) -> List[Tuple[str, float]]:
        """Get nearby drivers within the specified radius"""
        if not self.redis:
            await self.connect()
        try:
            # Returns (driver_id, distance) tuples
            results = await self.redis.georadius("driver_locations", longitude, latitude, radius, unit=unit, 
                                                  withdist=True, count=count, sort="ASC")
            return [(driver_id, distance) for driver_id, distance in results]
        except Exception as e:
            logger.error(f"Error getting nearby drivers: {e}")
            return []
    
    async def store_connection(self, connection_id: str, user_id: str, connection_type: str, expiry: int = 3600) -> bool:
        """Store a connection mapping (WebSocket, etc.)"""
        if not self.redis:
            await self.connect()
        try:
            # Store as a hash with connection details
            await self.redis.hset(f"connection:{connection_id}", mapping={
                "user_id": user_id,
                "type": connection_type,
                "created_at": str(int(time.time()))
            })
            
            # Set expiry to avoid stale connections
            if expiry:
                await self.redis.expire(f"connection:{connection_id}", expiry)
            
            # Also maintain a set of all connections for this user
            await self.redis.sadd(f"user_connections:{user_id}", connection_id)
            return True
        except Exception as e:
            logger.error(f"Error storing connection {connection_id}: {e}")
            return False
    
    async def remove_connection(self, connection_id: str, user_id: str = None) -> bool:
        """Remove a connection mapping"""
        if not self.redis:
            await self.connect()
        try:
            if not user_id:
                # Get user_id from the connection if not provided
                user_data = await self.redis.hgetall(f"connection:{connection_id}")
                user_id = user_data.get("user_id")
            
            if user_id:
                await self.redis.srem(f"user_connections:{user_id}", connection_id)
            
            await self.redis.delete(f"connection:{connection_id}")
            return True
        except Exception as e:
            logger.error(f"Error removing connection {connection_id}: {e}")
            return False
    
    async def get_user_connections(self, user_id: str) -> List[str]:
        """Get all connection IDs for a user"""
        if not self.redis:
            await self.connect()
        try:
            return await self.redis.smembers(f"user_connections:{user_id}")
        except Exception as e:
            logger.error(f"Error getting connections for user {user_id}: {e}")
            return []
    
    async def stop(self):
        """Stop the Redis service"""
        if self.pubsub_task:
            self.pubsub_task.cancel()
            try:
                await self.pubsub_task
            except asyncio.CancelledError:
                pass
        
        if self.pubsub:
            await self.pubsub.unsubscribe()
            await self.pubsub.close()
        
        if self.redis:
            await self.redis.close()
        
        logger.info("Redis service stopped")
