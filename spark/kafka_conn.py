from kafka import KafkaConsumer, KafkaProducer
import json
import threading
from datetime import datetime

# Kafka service URL in Kubernetes, use 'localhost:9092' for local Kafka
KAFKA_BOOTSTRAP_SERVERS = 'localhost:9092'

class KafkaConsumerManager:
    def __init__(self, topic_name):
        self.consumer = KafkaConsumer(
            topic_name,
            bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
            auto_offset_reset='earliest',
            value_deserializer=lambda x: json.loads(x.decode('utf-8')),
            #allow_auto_create_topics=True
        )
        self.topic_name = topic_name
        print(f"Subscribed to topic: {topic_name}")

    def consume_messages(self):
        try:
            for message in self.consumer:
                print(f"Received message: {message.value}")
        except KeyboardInterrupt:
            print("Stopping consumer...")
        finally:
            self.delete()

    def delete(self):
        self.consumer.unsubscribe()
        self.consumer.close()
        print(f"Unsubscribed and closed consumer for topic: {self.topic_name}")

# List of topics
topics = ["test-topic", "chat_topic", "topic3", "driver_status_updates", "new_orders", "order_assignments"]

# Create and start a thread for each consumer
for topic in topics:
    consumer = KafkaConsumerManager(topic)
    thread = threading.Thread(target=consumer.consume_messages, daemon=True)
    thread.start()

# Kafka Producer
producer = KafkaProducer(bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                         value_serializer=lambda v: json.dumps(v).encode('utf-8'),
                         key_serializer=lambda k: k.encode('utf-8') if k else None)

# Send a message with a key
producer.send('test-topic', {'not-a-key': 'faked-value'})
producer.send('test-topic', key='key1', value={'key': 'value'})
producer.send('test-topic', key='key2', value={"key": "1", "value": "Hello, Spark!"})
producer.send('test-topic', key='key3', value={"key": "2", "value": "This is a test message."})
producer.send('test-topic', key='key4', value={"key": "3", "value": "Another test message."})
producer.flush()

producer.send('topic3', key='key5', value={'key': 'topic3-value'})
producer.flush()

# Send test data for 'new_orders' topic
new_order_data = [
    {
        "order_id": "1234544",
        "pickup_location": {
            "latitude": 37.77482,
            "longitude": -122.4184
        },
        "delivery_location": {
            "latitude": 34.05224,
            "longitude": -118.24367
        },
        "created_at": datetime.utcnow().isoformat(),
        "status": "pending"
    },
    {
        "order_id": "1234545",
        "pickup_location": {
            "latitude": 37.7749,
            "longitude": -122.4194
        },
        "delivery_location": {
            "latitude": 34.0522,
            "longitude": -118.2437
        },
        "created_at": datetime.utcnow().isoformat(),
        "status": "pending"
    },
    {
        "order_id": "1234546",
        "pickup_location": {
            "latitude": 40.7128,
            "longitude": -74.0060
        },
        "delivery_location": {
            "latitude": 34.0522,
            "longitude": -118.2437
        },
        "created_at": datetime.utcnow().isoformat(),
        "status": "pending"
    }
]

for order in new_order_data:
    producer.send('new_orders', key=order['order_id'], value=order)
    producer.flush()

# Send test data for 'driver_status_updates' topic
driver_data = [
    {
        "driver_id": "driver_1",
        "name": "John Doe",
        "current_location": {
            "latitude": 37.7749,
            "longitude": -122.4194,
            "timestamp": datetime.utcnow().isoformat()
        },
        "status": "available"
    },
    {
        "driver_id": "driver_2",
        "name": "Jane Smith",
        "current_location": {
            "latitude": 34.0522,
            "longitude": -118.2437,
            "timestamp": datetime.utcnow().isoformat()
        },
        "status": "on_trip"
    },
    {
        "driver_id": "driver_3",
        "name": "Alice Johnson",
        "current_location": {
            "latitude": 40.7128,
            "longitude": -74.0060,
            "timestamp": datetime.utcnow().isoformat()
        },
        "status": "available"
    },
    {
        "driver_id": "driver_4",
        "name": "Alyce John",
        "current_location": {
            "latitude": 40.7129,
            "longitude": -74.0070,
            "timestamp": datetime.utcnow().isoformat()
        },
        "status": "available"
    }
]

for driver in driver_data:
    producer.send('driver_status_updates', key=driver['driver_id'], value=driver)
    producer.flush()

# Kafka Consumer
consumer = KafkaConsumer('test-topic',
                         bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                         auto_offset_reset='earliest',
                         value_deserializer=lambda x: json.loads(x.decode('utf-8')),
                         key_deserializer=lambda k: k.decode('utf-8') if k else None)

for message in consumer:
    print(f"Received: key==> {message.key}, value: {message.value}")
    #break  # Remove this to keep listening for messages

# Test again
users = ["petere", "johndoe", "janedoe"]
for user in users:
    producer.send('test-topic', key='user_key', value={'user': user, 'message': 'Hello World!'})
    producer.flush()