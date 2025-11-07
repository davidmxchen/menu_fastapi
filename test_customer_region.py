#!/usr/bin/env python3
"""
Test script for region-based customer functionality
"""

import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:8000"

def test_customer_creation_with_region():
    """Test creating a customer with region and geo-location"""
    print("Testing customer creation with region...")
    
    customer_data = {
        "name": "John Doe",
        "email": "john.doe@example.com",
        "phone": "555-123-4567",
        "address": {
            "street": "123 Main St",
            "city": "Flushing",
            "state": "NY",
            "zip": "11354"
        },
        "geo_location": {
            "lat": 40.7881218,
            "lng": -73.8412284
        },
        "region_id": "Flushing_11354_A"
    }
    
    response = requests.post(f"{BASE_URL}/crm/customer/create", json=customer_data)
    print(f"Response: {response.status_code}")
    print(f"Data: {response.json()}")
    
    if response.status_code == 200:
        customer_id = response.json()["customer_id"]
        return customer_id
    return None

def test_get_region_customers():
    """Test getting customers by region"""
    print("\nTesting get customers by region...")
    
    region_id = "Flushing_11354_A"
    response = requests.get(f"{BASE_URL}/crm/region/{region_id}/customers")
    print(f"Response: {response.status_code}")
    print(f"Data: {response.json()}")

def test_get_region_customer_stats():
    """Test getting customer statistics for a region"""
    print("\nTesting get region customer stats...")
    
    region_id = "Flushing_11354_A"
    response = requests.get(f"{BASE_URL}/crm/region/{region_id}/customers/stats")
    print(f"Response: {response.status_code}")
    print(f"Data: {response.json()}")

def test_get_nearby_customers():
    """Test getting customers by geo-location"""
    print("\nTesting get nearby customers...")
    
    lat, lng = 40.7881218, -73.8412284
    max_distance = 5000  # 5km
    
    response = requests.get(f"{BASE_URL}/crm/customers/nearby", params={
        "lat": lat,
        "lng": lng,
        "max_distance": max_distance
    })
    print(f"Response: {response.status_code}")
    print(f"Data: {response.json()}")

def test_update_customer_region(customer_id):
    """Test updating customer region"""
    print(f"\nTesting update customer region for {customer_id}...")
    
    new_region_id = "Flushing_11354_B"
    response = requests.put(f"{BASE_URL}/crm/customer/{customer_id}/region", params={
        "region_id": new_region_id
    })
    print(f"Response: {response.status_code}")
    print(f"Data: {response.json()}")

def test_update_customer_location(customer_id):
    """Test updating customer geo-location"""
    print(f"\nTesting update customer location for {customer_id}...")
    
    lat, lng = 40.7900000, -73.8400000
    response = requests.put(f"{BASE_URL}/crm/customer/{customer_id}/location", params={
        "lat": lat,
        "lng": lng
    })
    print(f"Response: {response.status_code}")
    print(f"Data: {response.json()}")

def test_get_customer_details(customer_id):
    """Test getting customer details"""
    print(f"\nTesting get customer details for {customer_id}...")
    
    response = requests.get(f"{BASE_URL}/crm/customer/{customer_id}")
    print(f"Response: {response.status_code}")
    print(f"Data: {response.json()}")

def main():
    """Run all tests"""
    print("=== Testing Region-Based Customer Functionality ===\n")
    
    # Test customer creation
    customer_id = test_customer_creation_with_region()
    
    if customer_id:
        # Test getting customer details
        test_get_customer_details(customer_id)
        
        # Test region-based queries
        test_get_region_customers()
        test_get_region_customer_stats()
        test_get_nearby_customers()
        
        # Test updates
        test_update_customer_region(customer_id)
        test_update_customer_location(customer_id)
        
        # Test updated customer details
        test_get_customer_details(customer_id)
    
    print("\n=== Test Complete ===")

if __name__ == "__main__":
    main() 