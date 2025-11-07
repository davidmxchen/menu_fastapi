
import json
import asyncio
import logging
from typing import Dict, Any, List, Callable, Awaitable
from kafka import KafkaProducer, KafkaConsumer
from kafka.admin import KafkaAdminClient, NewTopic
from aiokafka import AIOKafkaProducer, AIOKafkaConsumer
from ..models import OrderPackage

logger = logging.getLogger(__name__)

class KafkaService:
    """Service to handle Kafka communication between microservices"""
    
    def __init__(self, bootstrap_servers: str = "localhost:9092"):
        self.bootstrap_servers = bootstrap_servers
        self.admin_client = None
        self.producer = None
        self.consumers = {}
        self.handlers = {}
        
        # Define topics used by the system with their purposes
        self.topics = {
            "order_submissions": "New orders received from restaurants or POS system",
            "order_status_updates": "Updates to order status throughout the delivery process",
            "driver_assignments": "Assignment of drivers to orders",
            "driver_status_updates": "Updates on driver availability and location",
            "payment_events": "Payment processing events",
            "restaurant_notifications": "Notifications sent to restaurants"
        }
    
    async def init_producer(self):
        """Initialize the Kafka producer"""
        self.producer = AIOKafkaProducer(
            bootstrap_servers=self.bootstrap_servers,
            value_serializer=lambda v: json.dumps(v).encode('utf-8'),
            key_serializer=lambda k: k.encode('utf-8') if k else None
        )
        await self.producer.start()
        logger.info("Kafka producer initialized")
    
    async def init_topics(self):
        """Initialize Kafka topics if they don't exist"""
        try:
            self.admin_client = KafkaAdminClient(
                bootstrap_servers=self.bootstrap_servers
            )
            
            # Get existing topics
            existing_topics = self.admin_client.list_topics()
            
            # Create any missing topics
            topics_to_create = []
            for topic in self.topics.keys():
                if topic not in existing_topics:
                    topics_to_create.append(NewTopic(
                        name=topic,
                        num_partitions=3,  # Adjust based on expected throughput
                        replication_factor=1  # Increase for production
                    ))
            
            if topics_to_create:
                self.admin_client.create_topics(topics_to_create)
                logger.info(f"Created Kafka topics: {[t.name for t in topics_to_create]}")
        except Exception as e:
            logger.error(f"Error initializing Kafka topics: {e}")
        finally:
            if self.admin_client:
                self.admin_client.close()
    
    async def send_message(self, topic: str, message: Dict[str, Any], key: str = None):
        """Send a message to a Kafka topic"""
        try:
            if self.producer is None:
                await self.init_producer()
            
            await self.producer.send_and_wait(topic, message, key=key)
            logger.info(f"Sent message to {topic}: key={key}, message={message}")
            return True
        except Exception as e:
            logger.error(f"Error sending Kafka message to {topic}: {e}")
            return False
    
    async def register_handler(self, topic: str, handler: Callable[[Dict[str, Any]], Awaitable[None]]):
        """Register a handler for a specific topic"""
        self.handlers[topic] = handler
        logger.info(f"Registered handler for topic {topic}")
    
    async def start_consumer(self, topic: str, group_id: str):
        """Start a consumer for a specific topic"""
        if topic in self.consumers:
            logger.warning(f"Consumer for topic {topic} already exists")
            return
        
        try:
            consumer = AIOKafkaConsumer(
                topic,
                bootstrap_servers=self.bootstrap_servers,
                group_id=group_id,
                auto_offset_reset="earliest",
                value_deserializer=lambda m: json.loads(m.decode('utf-8')),
                key_deserializer=lambda m: m.decode('utf-8') if m else None
            )
            
            await consumer.start()
            self.consumers[topic] = consumer
            
            # Start the consumer task
            asyncio.create_task(self._consume_messages(topic))
            logger.info(f"Started consumer for topic {topic} with group {group_id}")
        except Exception as e:
            logger.error(f"Error starting consumer for topic {topic}: {e}")
    
    async def _consume_messages(self, topic: str):
        """Consume messages from a topic and process them with the registered handler"""
        consumer = self.consumers.get(topic)
        if not consumer:
            logger.error(f"No consumer found for topic {topic}")
            return
        
        handler = self.handlers.get(topic)
        if not handler:
            logger.error(f"No handler registered for topic {topic}")
            return
        
        try:
            async for msg in consumer:
                try:
                    logger.info(f"Received message from {topic}: key={msg.key}, value={msg.value}")
                    await handler(msg.value)
                except Exception as e:
                    logger.error(f"Error processing message from {topic}: {e}")
        except Exception as e:
            logger.error(f"Error in consumer loop for topic {topic}: {e}")
        finally:
            await consumer.stop()
            del self.consumers[topic]
    
    async def stop(self):
        """Stop all Kafka producers and consumers"""
        if self.producer:
            await self.producer.stop()
        
        for topic, consumer in self.consumers.items():
            await consumer.stop()
        
        self.consumers = {}
        logger.info("Kafka service stopped")
