import requests
import time

url = "http://127.0.0.1:8000/driver_update"

# List of test driver data
test_data = [
    {"driver_id": "driver_1", "latitude": 37.7749, "longitude": -122.4194, "status": "AVAILABLE", "timestamp": "2025-01-22T10:00:00Z"},
    {"driver_id": "driver_2", "latitude": 37.7840, "longitude": -122.4090, "status": "BUSY", "timestamp": "2025-01-22T10:05:00Z"},
    {"driver_id": "driver_3", "latitude": 37.7640, "longitude": -122.4290, "status": "AVAILABLE", "timestamp": "2025-01-22T10:10:00Z"},
    {"driver_id": "driver_4", "latitude": 37.7540, "longitude": -122.4190, "status": "OFFLINE", "timestamp": "2025-01-22T10:15:00Z"},
    {"driver_id": "driver_5", "latitude": 37.7940, "longitude": -122.4390, "status": "AVAILABLE", "timestamp": "2025-01-22T10:20:00Z"},
]

# Send each update
for data in test_data:
    response = requests.post(url, json=data)
    print(f"Sent: {data}")
    print(f"Response: {response.json()}")
    time.sleep(1)  # Simulate real-time updates