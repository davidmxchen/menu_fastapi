#!/usr/bin/env python3
import requests
import json

def test_get_nearby_cities():
    url = "http://localhost:8000/get_nearby_cities"
    params = {
        "lat": 40.7881218,
        "lng": -73.84122839999999,
        "max_distance": 50000
    }
    
    try:
        response = requests.get(url, params=params)
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"Success! Found {len(data)} cities")
            if data:
                print("First city:", json.dumps(data[0], indent=2))
        else:
            print(f"Error: {response.text}")
            
    except Exception as e:
        print(f"Exception: {e}")

if __name__ == "__main__":
    test_get_nearby_cities() 