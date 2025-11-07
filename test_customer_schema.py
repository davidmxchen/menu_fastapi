#!/usr/bin/env python3
"""
Test script for Customer CRM functionality
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.models import CustomerModule
from datetime import datetime

def test_customer_operations():
    """Test customer database operations"""
    
    # Initialize customer module
    mongo_service = 'mongodb://localhost:27017/'
    customer_module = CustomerModule(mongo_service)
    
    print("Testing Customer CRM Operations...")
    print("=" * 50)
    
    # Test 1: Create a customer
    print("\n1. Creating a test customer...")
    customer_data = {
        "name": "John Doe",
        "email": "john.doe@example.com",
        "phone": "+1234567890",
        "address": {
            "street": "123 Main St",
            "city": "New York",
            "state": "NY",
            "zip": "10001"
        }
    }
    
    try:
        customer_id = customer_module.create_customer(customer_data)
        print(f"✓ Customer created with ID: {customer_id}")
    except Exception as e:
        print(f"✗ Error creating customer: {e}")
        return
    
    # Test 2: Retrieve customer
    print("\n2. Retrieving customer...")
    try:
        customer = customer_module.get_customer_by_id(customer_id)
        if customer:
            print(f"✓ Customer retrieved: {customer['name']}")
        else:
            print("✗ Customer not found")
            return
    except Exception as e:
        print(f"✗ Error retrieving customer: {e}")
        return
    
    # Test 3: Add order to customer history
    print("\n3. Adding order to customer history...")
    order_data = {
        "order_id": "order_123",
        "business_id": "business_456",
        "order_date": datetime.now(),
        "total": 45.99,
        "status": "completed"
    }
    
    try:
        success = customer_module.add_order_to_history(customer_id, order_data)
        if success:
            print("✓ Order added to customer history")
        else:
            print("✗ Failed to add order to history")
    except Exception as e:
        print(f"✗ Error adding order: {e}")
    
    # Test 4: Add survey response
    print("\n4. Adding survey response...")
    survey_data = {
        "order_id": "order_123",
        "rating": 4.5,
        "comment": "Great service and fast delivery!",
        "survey_type": "restaurant",
        "date": datetime.now()
    }
    
    try:
        success = customer_module.add_survey_response(customer_id, survey_data)
        if success:
            print("✓ Survey response added")
        else:
            print("✗ Failed to add survey response")
    except Exception as e:
        print(f"✗ Error adding survey: {e}")
    
    # Test 5: Get customer order history
    print("\n5. Retrieving customer order history...")
    try:
        orders = customer_module.get_customer_order_history(customer_id)
        print(f"✓ Found {len(orders)} orders in history")
        for order in orders:
            print(f"  - Order {order['order_id']}: ${order['total']} ({order['status']})")
    except Exception as e:
        print(f"✗ Error retrieving order history: {e}")
    
    # Test 6: Get customer survey responses
    print("\n6. Retrieving customer survey responses...")
    try:
        surveys = customer_module.get_customer_survey_responses(customer_id)
        print(f"✓ Found {len(surveys)} survey responses")
        for survey in surveys:
            print(f"  - {survey['survey_type']}: {survey['rating']}/5 - {survey['comment']}")
    except Exception as e:
        print(f"✗ Error retrieving survey responses: {e}")
    
    # Test 7: Get customer statistics
    print("\n7. Retrieving customer statistics...")
    try:
        stats = customer_module.get_customer_summary_stats()
        print(f"✓ Customer stats:")
        print(f"  - Total customers: {stats['total_customers']}")
        print(f"  - Total orders: {stats['total_orders']}")
        print(f"  - Total revenue: ${stats['total_revenue']:.2f}")
        print(f"  - Avg orders per customer: {stats['avg_orders_per_customer']:.1f}")
    except Exception as e:
        print(f"✗ Error retrieving stats: {e}")
    
    # Test 8: Search customers
    print("\n8. Testing customer search...")
    try:
        search_results = customer_module.search_customers("John")
        print(f"✓ Found {len(search_results)} customers matching 'John'")
    except Exception as e:
        print(f"✗ Error searching customers: {e}")
    
    # Test 9: Get top customers
    print("\n9. Retrieving top customers...")
    try:
        top_customers = customer_module.get_top_customers(limit=5)
        print(f"✓ Found {len(top_customers)} top customers")
        for i, customer in enumerate(top_customers, 1):
            print(f"  {i}. {customer['name']}: ${customer['total_spent']:.2f} ({customer['total_orders']} orders)")
    except Exception as e:
        print(f"✗ Error retrieving top customers: {e}")
    
    print("\n" + "=" * 50)
    print("Customer CRM tests completed!")
    print(f"Test customer ID: {customer_id}")
    print("You can now test the API endpoints and dashboard.")

if __name__ == "__main__":
    test_customer_operations() 