# creat model used by spark
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, from_json, struct
from pyspark.sql.types import StructType, StringType, DoubleType, TimestampType

import redis
redis_client = redis.Redis(host="redis-server", port=6379)

# Spark Session
spark = SparkSession.builder \
    .appName("DriverAssignment") \
    .master("spark://spark-master:7077") \
    .getOrCreate()

# Kafka Configurations
kafka_brokers = "localhost:9092"

# Define Schemas
driver_schema = StructType([
    ("driver_id", StringType()),
    ("latitude", DoubleType()),
    ("longitude", DoubleType()),
    ("status", StringType()),
    ("timestamp", TimestampType())
])

order_schema = StructType([
    ("order_id", StringType()),
    ("pickup_lat", DoubleType()),
    ("pickup_lon", DoubleType()),
    ("created_at", TimestampType())
])

# Read stream from kafka
drivers = spark.readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", kafka_brokers) \
    .option("subscribe", "driver-locations") \
    .load() \
    .selectExpr("CAST(value AS STRING)") \
    .select(from_json(col("value"), driver_schema).alias("data")) \
    .select("data.*")

# Read new orders
orders = spark.readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", kafka_brokers) \
    .option("subscribe", "new-orders") \
    .load() \
    .selectExpr("CAST(value AS STRING)") \
    .select(from_json(col("value"), order_schema).alias("data")) \
    .select("data.*") \
    .format("kafka") \
    .option("kafka.bootstrap.servers", kafka_brokers) \
    .option("subscribe", "driver-assignments") \
    .load() \
    .select(from_json(col("value").cast("string"), driver_schema).alias("data")) \
    .select("data.*")

# Spark continuously matches new orders with nearby drivers.
# Use Spark’s stateful operations or Redis for real-time geospatial indexing of drivers.
def update_driver_state(batch_df, epoch_id):
    for row in batch_df.collect():
        redis_client.geoadd("drivers", (row.longitude, row.latitude, row.driver_id))
drivers.writeStream.foreachBatch(update_driver_state).start()