#!/usr/bin/env python3
"""
Test script for enhanced customer dashboard functionality
"""

import asyncio
import json
import sys
import os
import requests
from datetime import datetime, timedelta

# Add the app directory to the path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

def test_customer_dashboard_features():
    """Test customer dashboard features"""
    print("Testing Enhanced Customer Dashboard Features...")
    
    # Test 1: URL Parameter Handling
    print("\n1. Testing URL parameter handling...")
    test_urls = [
        "/customer-dashboard.html?customer_id=abc123",
        "/customer-dashboard.html",
        "/customer-dashboard.html?customer_id=def456&source=email"
    ]
    
    for url in test_urls:
        print(f"URL: {url}")
        # In a real test, you would make HTTP requests to these URLs
    
    # Test 2: Cookie Management
    print("\n2. Testing cookie management...")
    cookie_tests = [
        {"name": "customerId", "value": "abc123", "days": 30},
        {"name": "customerInfo", "value": '{"name":"John Doe","phone":"+1234567890"}', "days": 30},
        {"name": "sessionId", "value": "xyz789", "days": 1}
    ]
    
    for cookie in cookie_tests:
        print(f"Cookie: {cookie['name']} = {cookie['value']} (expires in {cookie['days']} days)")
    
    # Test 3: Phone Verification Flow
    print("\n3. Testing phone verification flow...")
    verification_steps = [
        "User enters phone number",
        "System validates phone format",
        "System generates 6-digit code",
        "System stores verification session in Redis",
        "User enters verification code",
        "System validates code against stored session",
        "System creates or retrieves customer",
        "System sets customer ID in cookies"
    ]
    
    for i, step in enumerate(verification_steps, 1):
        print(f"  {i}. {step}")
    
    # Test 4: Session Management
    print("\n4. Testing session management...")
    session_sources = [
        "URL parameters (highest priority)",
        "SessionStorage (medium priority)", 
        "Cookies (lowest priority, but persistent)"
    ]
    
    for i, source in enumerate(session_sources, 1):
        print(f"  {i}. {source}")
    
    # Test 5: Logout Process
    print("\n5. Testing logout process...")
    logout_steps = [
        "Clear sessionStorage",
        "Delete cookies",
        "Redirect to order page"
    ]
    
    for i, step in enumerate(logout_steps, 1):
        print(f"  {i}. {step}")
    
    print("\nEnhanced customer dashboard test completed!")

def test_phone_verification_api():
    """Test phone verification API endpoints"""
    print("\nTesting Phone Verification API...")
    
    # Test data
    test_phone = "+1234567890"
    test_code = "123456"
    
    # Note: These would be actual HTTP requests in a real test
    print(f"1. Send verification code to {test_phone}")
    print("   POST /customer/send-verification")
    print("   Expected: 200 OK with session_id")
    
    print(f"\n2. Verify code {test_code} for {test_phone}")
    print("   POST /customer/verify-code")
    print("   Expected: 200 OK with customer_id")
    
    print("\n3. Test invalid phone number")
    print("   POST /customer/send-verification")
    print("   Expected: 400 Bad Request")
    
    print("\n4. Test expired verification code")
    print("   POST /customer/verify-code")
    print("   Expected: 400 Bad Request - Code expired")

def test_cookie_functions():
    """Test cookie management functions"""
    print("\nTesting Cookie Management Functions...")
    
    # Simulate JavaScript cookie functions
    def set_cookie(name, value, days):
        expires = datetime.now() + timedelta(days=days)
        return f"{name}={value}; expires={expires.strftime('%a, %d %b %Y %H:%M:%S GMT')}; path=/"
    
    def get_cookie(name):
        # Simulate cookie parsing
        cookies = "customerId=abc123; customerInfo={\"name\":\"John\"}; sessionId=xyz789"
        name_eq = name + "="
        for cookie in cookies.split(';'):
            cookie = cookie.strip()
            if cookie.startswith(name_eq):
                return cookie[len(name_eq):]
        return None
    
    def delete_cookie(name):
        return f"{name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/"
    
    # Test cookie operations
    print("1. Setting customer ID cookie...")
    cookie_string = set_cookie("customerId", "abc123", 30)
    print(f"   Result: {cookie_string}")
    
    print("\n2. Getting customer ID from cookies...")
    customer_id = get_cookie("customerId")
    print(f"   Result: {customer_id}")
    
    print("\n3. Deleting customer ID cookie...")
    delete_string = delete_cookie("customerId")
    print(f"   Result: {delete_string}")

if __name__ == "__main__":
    test_customer_dashboard_features()
    test_phone_verification_api()
    test_cookie_functions() 