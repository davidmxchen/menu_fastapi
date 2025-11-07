import unittest
from pyspark.sql import SparkSession
from spark_app import process_numbers

class TestProcessNumbers(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.spark = SparkSession.builder \
            .appName("TestNumberProcessor") \
            .master("local[*]") \
            .getOrCreate()

    @classmethod
    def tearDownClass(cls):
        cls.spark.stop()

    def test_process_numbers(self):
        expected_result = list(range(2, 101, 2))
        result = process_numbers()
        self.assertEqual(result, expected_result)

if __name__ == '__main__':
    unittest.main()