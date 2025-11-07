from pyspark.sql import SparkSession
from pyspark.sql.functions import *
from pyspark.sql.types import *
from pyspark.sql.window import Window
from kafka import KafkaProducer
from datetime import datetime
import json
from math import radians, sin, cos, sqrt, atan2


class DeliveryProcessor:
    def __init__(self):
        # Initialize SparkSession
        self.spark = SparkSession.builder \
            .appName("DeliveryProcessor") \
            .master("local[*]") \
            .config("spark.jars.packages", "org.apache.spark:spark-sql-kafka-0-10_2.12:3.3.0") \
            .getOrCreate()

        # Kafka producer for assignments
        self.kafka_producer = KafkaProducer(
            bootstrap_servers="localhost:9092",
            value_serializer=lambda v: json.dumps(v).encode('utf-8'),
            key_serializer=lambda k: k.encode('utf-8') if k else None
        )

        # Define schemas
        self.driver_status_schema = self.get_driver_status_schema()
        self.order_schema = self.get_order_schema()

    def start_processing(self):
        # Read driver status stream
        driver_status_stream = self.spark \
            .readStream \
            .format("kafka") \
            .option("kafka.bootstrap.servers", "localhost:9092") \
            .option("subscribe", "driver_status_updates") \
            .load() \
            .select(from_json(col("value").cast("string"), self.driver_status_schema).alias("status")) \
            .select("status.*")

        # Create sliding window for driver statuses
        driver_window = driver_status_stream \
            .withWatermark("timestamp", "1 minute") \
            .groupBy(
                window(col("timestamp"), "1 minute", "30 seconds"),
                "driver_id"
            ) \
            .agg(
                last("current_location").alias("location"),
                last("status").alias("status"),
                last("current_order_id").alias("current_order_id")
            )

        # Read order stream
        order_stream = self.spark \
            .readStream \
            .format("kafka") \
            .option("kafka.bootstrap.servers", "localhost:9092") \
            .option("subscribe", "new_orders") \
            .load() \
            .select(from_json(col("value").cast("string"), self.order_schema).alias("order")) \
            .select("order.*")

        # Define batch processing for orders
        def process_assignment(batch_df, epoch_id):
            try:
                # Collect current driver statuses as a DataFrame
                driver_snapshot = driver_window \
                    .filter(col("status") == "AVAILABLE") \
                    .select("driver_id", "location") \
                    .cache()

                # For each order in the batch
                for order in batch_df.collect():
                    # Check if there are available drivers
                    if driver_snapshot.count() > 0:
                        # Calculate distances to all available drivers
                        drivers_with_distance = driver_snapshot \
                            .withColumn("distance",
                                        calculate_distance_udf(
                                            col("location.latitude"),
                                            col("location.longitude"),
                                            lit(order.pickup_location.latitude),
                                            lit(order.pickup_location.longitude)
                                        ))

                        # Select the closest driver
                        closest_driver = drivers_with_distance \
                            .orderBy("distance") \
                            .first()

                        if closest_driver:
                            # Publish assignment to Kafka
                            self.publish_assignment(order.order_id, closest_driver.driver_id)
            except Exception as e:
                print(f"Error processing batch: {e}")

        # Process orders in micro-batches
        order_stream \
            .writeStream \
            .foreachBatch(process_assignment) \
            .start() \
            .awaitTermination()

    def publish_assignment(self, order_id: str, driver_id: str):
        """Publish order assignment to Kafka"""
        assignment = {
            "order_id": order_id,
            "driver_id": driver_id,
            "timestamp": datetime.utcnow().isoformat()
        }

        self.kafka_producer.send(
            "order_assignments",
            value=assignment
        )
        print(f"Published assignment: {assignment}")

    @staticmethod
    def get_driver_status_schema():
        """Define schema for driver status stream"""
        return StructType([
            StructField("id", StringType(), False),
            StructField("name", StringType(), True),
            StructField("current_location", StructType([
                StructField("latitude", DoubleType(), False),
                StructField("longitude", DoubleType(), False),
                StructField("timestamp", TimestampType(), False)  # Add timestamp field
            ]), False),
            StructField("status", StringType(), False),
            StructField("current_order_id", StringType(), True)
        ])

    @staticmethod
    def get_order_schema():
        """Define schema for order stream"""
        return StructType([
            StructField("order_id", StringType(), False),
            StructField("pickup_location", StructType([
                StructField("latitude", DoubleType(), False),
                StructField("longitude", DoubleType(), False)
            ]), False),
            StructField("delivery_location", StructType([
                StructField("latitude", DoubleType(), False),
                StructField("longitude", DoubleType(), False)
            ]), False),
            StructField("created_at", TimestampType(), False),
            StructField("status", StringType(), False),
            StructField("driver_id", StringType(), True)
        ])


def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate Haversine distance"""
    R = 6371  # Earth's radius in kilometers

    # Convert latitude and longitude to radians
    lat1_rad = radians(float(lat1))
    lon1_rad = radians(float(lon1))
    lat2_rad = radians(float(lat2))
    lon2_rad = radians(float(lon2))

    # Differences in coordinates
    dlat = lat2_rad - lat1_rad
    dlon = lon2_rad - lon1_rad

    # Haversine formula
    a = sin(dlat / 2) ** 2 + cos(lat1_rad) * cos(lat2_rad) * sin(dlon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    distance = R * c

    return distance


# Register the UDF for calculating distances
calculate_distance_udf = udf(calculate_distance, DoubleType())

if __name__ == "__main__":
    processor = DeliveryProcessor()
    processor.start_processing()