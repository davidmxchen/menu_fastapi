#!/usr/bin/env python3
"""
Test script for phone verification functionality
"""

import asyncio
import json
import sys
import os

# Add the app directory to the path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from app.models import OrderModule, Customer
from app.services.cancellation_service import CancellationService

async def test_phone_verification():
    """Test phone verification functionality"""
    print("Testing Phone Verification...")
    
    # Initialize services
    order_module = OrderModule("mongodb://localhost:27017/")
    cancellation_service = CancellationService(order_module)
    
    # Test phone number validation
    print("\n1. Testing phone number validation...")
    test_phone_numbers = [
        "+1234567890",  # Valid US number
        "1234567890",   # Valid without country code
        "123",          # Invalid (too short)
        "",             # Invalid (empty)
    ]
    
    for phone in test_phone_numbers:
        is_valid = len(phone) >= 10
        print(f"Phone: {phone} -> Valid: {is_valid}")
    
    # Test customer creation with phone
    print("\n2. Testing customer creation with phone...")
    try:
        customer_data = Customer(
            name="Test Customer",
            phone="+1234567890",
            email="test@example.com",
            region_id="test_region"
        )
        print(f"Customer data created: {customer_data.name} - {customer_data.phone}")
    except Exception as e:
        print(f"Error creating customer data: {e}")
    
    # Test verification code generation
    print("\n3. Testing verification code generation...")
    import random
    verification_code = str(random.randint(100000, 999999))
    print(f"Generated verification code: {verification_code}")
    
    # Test session management
    print("\n4. Testing session management...")
    session_id = "test_session_123"
    verification_data = {
        "phone_number": "+1234567890",
        "code": verification_code,
        "created_at": "2024-01-01T00:00:00",
        "expires_at": "2024-01-01T00:10:00"
    }
    print(f"Session data: {session_id}")
    print(f"Verification data: {verification_data}")
    
    print("\nPhone verification test completed!")

if __name__ == "__main__":
    asyncio.run(test_phone_verification()) 