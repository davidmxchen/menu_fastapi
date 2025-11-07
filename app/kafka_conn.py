from kafka import KafkaConsumer, KafkaProducer
import json
import threading

# Kafka service URL in Kubernetes, use 'localhiost:9092' for local Kafka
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
topics = ["test-topic", "chat_topic", "topic3", "driver_status_updates"]

# Create and start a thread for each consumer
for topic in topics:
    consumer = KafkaConsumerManager(topic)
    thread = threading.Thread(target=consumer.consume_messages, daemon=True)
    thread.start()


# Kafka Producer
producer = KafkaProducer(
            bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
            value_serializer=lambda v: json.dumps(v).encode('utf-8'),
            key_serializer=lambda k: k.encode('utf-8') if k else None)

# Send a message
producer.send('test-topic', {'key': 'value'})
producer.flush()

producer.send('topic3', {'key': 'topic3-value'})
producer.flush()

# Kafka Consumer
consumer = KafkaConsumer('test-topic',
                         bootstrap_servers=KAFKA_BOOTSTRAP_SERVERS,
                         auto_offset_reset='earliest',
                         value_deserializer=lambda x: json.loads(x.decode('utf-8')))

for message in consumer:
    print(f"Received: {message.value}")
    #break  # Remove this to keep listening for messages

# test again
users = ["petere", "johndoe", "janedoe"]
for user in users:
    producer.send('test-topic', {'user': user, 'message': 'Hello World!'})
    producer.flush()
