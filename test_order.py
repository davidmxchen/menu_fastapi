#!/usr/bin/env python3

import requests
import json

def test_order_submission():
    """Test order submission to verify the fix works"""
    
    url = "http://localhost:8000/submit_order/"
    
    # Test order data
    order_data = {
        "order": {
            "order_type": "delivery",
            "unique_id": "test123",
            "business_id": "business123"
        },
        "pickup_address": {
            "street": "123 Main St",
            "city": "New York", 
            "state": "NY",
            "zipCode": "10001"
        },
        "pickup_location": {
            "lat": 40.7881218,
            "lng": -73.8412284
        },
        "delivery_address": {
            "street": "456 Broadway",
            "city": "New York",
            "state": "NY", 
            "zipCode": "10002"
        },
        "delivery_location": {
            "lat": 40.7581218,
            "lng": -73.8512284
        }
    }
    
    try:
        response = requests.post(url, json=order_data)
        print(f"Status Code: {response.status_code}")
        print(f"Response: {response.text}")
        
        if response.status_code == 200:
            print("✓ Order submission successful!")
        else:
            print("✗ Order submission failed!")
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_order_submission() 