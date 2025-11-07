from pyspark.sql import SparkSession

def process_numbers():
    # Create a Spark Session
    spark = SparkSession.builder \
        .appName("NumberProcessor") \
        .master("local[*]") \
        .getOrCreate()

    # Create an RDD (Resilient Distributed Dataset)
    data = spark.sparkContext.parallelize(range(1, 101))

    # Filter even numbers
    filtered_data = data.filter(lambda x: x % 2 == 0)

    # Collect and return the results
    result = filtered_data.collect()
    spark.stop()
    return result

if __name__ == "__main__":
    result = process_numbers()
    print(result)
