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
        print("Reading driver status updates from Kafka...")
        driver_status_stream = self.spark \
            .readStream \
            .format("kafka") \
            .option("kafka.bootstrap.servers", "localhost:9092") \
            .option("subscribe", "driver_status_updates") \
            .load() \
            .select(from_json(col("value").cast("string"), self.driver_status_schema).alias("status")) \
            .select("status.*")

        # Extract timestamp from current_location and cast to TimestampType
        driver_status_stream = driver_status_stream \
            .withColumn("timestamp", col("current_location.timestamp").cast(TimestampType()))

        # Debug print: Show the schema of the driver status stream
        print("Driver Status Stream Schema:")
        driver_status_stream.printSchema()

        # Create sliding window for driver statuses
        print("Creating sliding window for driver statuses...")
        driver_window = driver_status_stream \
            .withWatermark("timestamp", "1 minute") \
            .groupBy(
                window(col("timestamp"), "1 minute", "30 seconds"),
                "driver_id"
            ) \
            .agg(
                last("current_location").alias("location"),
                last("status").alias("status")
            )
        
        # Write driver statuses to a temporary in-memory table
        print("Writing driver statuses to in-memory table...")
        driver_window_query = driver_window \
            .writeStream \
            .outputMode("update") \
            .format("memory") \
            .queryName("driver_status_snapshot") \
            .start()

        # Read order stream
        print("Reading new orders from Kafka...")
        order_stream = self.spark \
            .readStream \
            .format("kafka") \
            .option("kafka.bootstrap.servers", "localhost:9092") \
            .option("subscribe", "new_orders") \
            .load() \
            .select(from_json(col("value").cast("string"), self.order_schema).alias("order")) \
            .select("order.*")

        # Debug print: Show the schema of the order stream
        print("Order Stream Schema:")
        order_stream.printSchema()

        # Define batch processing for orders
        def process_assignment(batch_df, epoch_id):
            try:
                print(f"Processing batch {epoch_id}...")
                # Query the in-memory driver snapshot
                driver_snapshot = self.spark.sql("SELECT * FROM driver_status_snapshot WHERE status = 'available'")
                print(f"Available drivers in snapshot: {driver_snapshot.count()}")

                # For each order in the batch
                for order in batch_df.collect():
                    print(f"Processing order: {order.order_id}")
                    # Check if there are available drivers
                    if driver_snapshot.count() > 0:
                        print(f"Calculating distances for order {order.order_id}...")
                        # Calculate distances to all available drivers
                        drivers_with_distance = driver_snapshot \
                            .withColumn("distance",
                                        calculate_distance_udf(
                                            col("location.latitude"),
                                            col("location.longitude"),
                                            lit(order.pickup_location.latitude),
                                            lit(order.pickup_location.longitude)
                                        ))

                        # Debug print: Show drivers with distances
                        print("Drivers with distances:")
                        drivers_with_distance.show()

                        # Select the closest driver
                        closest_driver = drivers_with_distance \
                            .orderBy("distance") \
                            .first()

                        if closest_driver:
                            print(f"Closest driver found: {closest_driver.driver_id} (Distance: {closest_driver.distance} km)")
                            # Publish assignment to Kafka
                            self.publish_assignment(order.order_id, closest_driver.driver_id)
                        else:
                            print("No closest driver found.")
                    else:
                        print("No available drivers found for this order.")
            except Exception as e:
                print(f"Error processing batch: {e}")

        # Process orders in micro-batches
        print("Starting order processing stream...")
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

        print(f"Publishing assignment: {assignment}")
        self.kafka_producer.send(
            "order_assignments",
            value=assignment
        )

    @staticmethod
    def get_driver_status_schema():
        """Define schema for driver status stream"""
        return StructType([
            StructField("driver_id", StringType(), False),
            StructField("name", StringType(), True),
            StructField("current_location", StructType([
                StructField("latitude", DoubleType(), False),
                StructField("longitude", DoubleType(), False),
                StructField("timestamp", TimestampType(), False)  # Add timestamp field
            ]), False),
            StructField("status", StringType(), False)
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
            StructField("status", StringType(), False)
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