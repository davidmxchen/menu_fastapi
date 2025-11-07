import os
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, from_json
from pyspark.sql.types import StructType, StringType

# Set the necessary Spark packages
os.environ['PYSPARK_SUBMIT_ARGS'] = '--packages org.apache.spark:spark-sql-kafka-0-10_2.12:3.1.2 pyspark-shell'

def start_spark_kafka_test():
    # Create Spark Session
    # Create Spark Session
    spark = SparkSession.builder \
        .appName("KafkaSparkTest") \
        .master("local[*]") \
        .config("spark.jars.packages", "org.apache.spark:spark-sql-kafka-0-10_2.12:3.1.2") \
        .getOrCreate()

    print(f"Spark session started {spark}")

    # Define the Kafka topic to read from
    kafka_topic = "test-topic"  # Replace with your Kafka topic
    kafka_bootstrap_servers = "localhost:9092"

    # Define a schema for the JSON messages (if applicable)
    schema = StructType().add("key", StringType()).add("value", StringType())

    # Read the Kafka topic as a stream
    kafka_stream = spark.readStream \
        .format("kafka") \
        .option("kafka.bootstrap.servers", kafka_bootstrap_servers) \
        .option("subscribe", kafka_topic) \
        .option("startingOffsets", "earliest") \
        .load()

    print("Kafka stream started", kafka_stream)

    # Parse Kafka message values
    parsed_stream = kafka_stream.selectExpr("CAST(value AS STRING) as json") \
        .select(from_json(col("json"), schema).alias("data")) \
        .select("data.*")

    print(f"Parsed stream {parsed_stream}")

    # Write the parsed stream to the console
    query = parsed_stream.writeStream \
        .format("console") \
        .outputMode("append") \
        .start()

    query.awaitTermination()

if __name__ == "__main__":
    start_spark_kafka_test()