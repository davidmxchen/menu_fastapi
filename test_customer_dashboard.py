#!/usr/bin/env python3
"""
Test script for customer dashboard functionality
"""

import asyncio
import json
import sys
import os

# Add the app directory to the path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from app.models import OrderModule, CustomerCreateRequest
from app.services.cancellation_service import CancellationService

async def test_customer_dashboard():
    """Test customer dashboard functionality"""
    print("Testing Customer Dashboard...")
    
    # Initialize services
    order_module = OrderModule("mongodb://localhost:27017/")
    cancellation_service = CancellationService(order_module)
    
    # Test customer creation
    print("\n1. Testing customer creation...")
    try:
        customer_data = CustomerCreateRequest(
            name="John Doe",
            email="john.doe@example.com",
            phone="+1234567890",
            address={
                "street": "123 Main St",
                "city": "New York",
                "state": "NY",
                "zip": "10001"
            },
            geo_location={"lat": 40.7128, "lng": -74.0060},
            region_id="test_region"
        )
        print(f"Customer data created: {customer_data.name}")
    except Exception as e:
        print(f"Error creating customer data: {e}")
    
    # Test order package retrieval
    print("\n2. Testing order package retrieval...")
    try:
        # This would typically be a real order ID from the database
        test_order_id = "test_order_123"
        order_package = order_module.get_order_package_by_unique_id(test_order_id)
        if order_package:
            print(f"Order package found: {order_package.order_package_id}")
        else:
            print("No order package found (expected for test data)")
    except Exception as e:
        print(f"Error retrieving order package: {e}")
    
    # Test cancellation service
    print("\n3. Testing cancellation service...")
    try:
        # Test cancellation validation
        validation = await cancellation_service.validate_cancellation_request(
            "test_order_123",
            "customer",
            "test_reason"
        )
        print(f"Cancellation validation result: {validation.allowed}")
    except Exception as e:
        print(f"Error testing cancellation service: {e}")
    
    print("\nCustomer dashboard test completed!")

if __name__ == "__main__":
    asyncio.run(test_customer_dashboard()) 