#!/usr/bin/env python3
"""
Test script for Order Management System
This script tests the database structure and adds sample data for testing refunds, voids, and tips.
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.models import OrderModule, OrderPackage, PaymentTransaction, DeliveryTransaction, RefundTransaction, AccountingEntry
from datetime import datetime
import uuid

def test_order_management():
    """Test the order management system"""
    
    # Initialize the order module
    mongo_uri = "mongodb://localhost:27017/"
    order_module = OrderModule(mongo_uri)
    
    print("Testing Order Management System...")
    
    # Create a sample order package
    sample_order = OrderPackage(
        order_package_id=str(uuid.uuid4()),
        unique_id=str(uuid.uuid4()),
        order_id="TEST_ORDER_001",
        order_info={
            "total": 45.99,
            "business_info": {
                "name": "Test Restaurant",
                "business_id": "rest_001"
            },
            "customer_info": {
                "name": "John Doe",
                "email": "john@example.com"
            }
        },
        region_id="region_001",
        business_id="rest_001",
        package_type="DELIVERY",
        pickup_location={"lat": 40.7128, "lng": -74.0060},
        delivery_location={"lat": 40.7589, "lng": -73.9851},
        pickup_address={
            "street": "123 Restaurant St",
            "city": "New York",
            "state": "NY",
            "zipCode": "10001"
        },
        delivery_address={
            "street": "456 Customer Ave",
            "city": "New York", 
            "state": "NY",
            "zipCode": "10002"
        },
        order_status="COMPLETED",
        package_status="DELIVERED",
        customer_info={
            "name": "John Doe",
            "email": "john@example.com",
            "phone": "+1234567890"
        }
    )
    
    # Create the order package
    order_id = order_module.create_order_package(sample_order)
    print(f"Created order package: {order_id}")
    
    # Create a sample payment transaction
    sample_payment = PaymentTransaction(
        delivery_transaction_id=sample_order.order_package_id,
        order_package_id=sample_order.order_package_id,
        payment_processor="stripe",
        processor_transaction_id="ch_test_123456789",
        payment_method="card",
        payment_method_details={
            "card_brand": "visa",
            "card_last4": "4242",
            "card_country": "US"
        },
        amount=45.99,
        currency="usd",
        status="succeeded",
        processed_at=datetime.utcnow(),
        customer_email="john@example.com",
        customer_name="John Doe"
    )
    
    # Create the payment transaction
    payment_id = order_module.create_payment_transaction(sample_payment)
    print(f"Created payment transaction: {payment_id}")
    
    # Create a sample delivery transaction
    sample_delivery = DeliveryTransaction(
        order_package_id=sample_order.order_package_id,
        customer_id="cust_001",
        business_id="rest_001",
        driver_id="driver_001",
        region_id="region_001",
        total_order_amount=45.99,
        restaurant_payout=35.99,
        driver_fee=8.00,
        platform_commission=2.00,
        tax=0.00,
        tip=0.00,
        delivery_fee=2.00,
        payment_method="card",
        payment_status="paid",
        payment_processor="stripe",
        payment_reference="ch_test_123456789",
        paid_at=datetime.utcnow()
    )
    
    # Create the delivery transaction
    delivery_id = order_module.create_delivery_transaction(sample_delivery)
    print(f"Created delivery transaction: {delivery_id}")
    
    # Test getting order summary
    summary = order_module.get_order_summary(sample_order.order_package_id)
    print(f"Order summary: {summary}")
    
    # Test creating a refund
    sample_refund = RefundTransaction(
        payment_transaction_id=payment_id,
        delivery_transaction_id=sample_order.order_package_id,
        order_package_id=sample_order.order_package_id,
        refund_amount=20.00,
        refund_reason="customer_request",
        refund_type="partial",
        status="succeeded",
        processed_at=datetime.utcnow(),
        processor_refund_id="re_test_123456789",
        notes="Customer requested partial refund"
    )
    
    refund_id = order_module.create_refund_transaction(sample_refund)
    print(f"Created refund transaction: {refund_id}")
    
    # Test creating an accounting entry
    sample_accounting = AccountingEntry(
        delivery_transaction_id=sample_order.order_package_id,
        payment_transaction_id=payment_id,
        debit_account="accounts_receivable",
        credit_account="cash",
        debit_amount=20.00,
        credit_amount=20.00,
        entry_type="refund",
        description="Partial refund for customer request"
    )
    
    accounting_id = order_module.create_accounting_entry(sample_accounting)
    print(f"Created accounting entry: {accounting_id}")
    
    # Test getting all orders
    all_orders = order_module.get_all_packages(10)
    print(f"Found {len(all_orders)} orders")
    
    # Test getting orders by status
    delivered_orders = order_module.get_packages_by_status("DELIVERED")
    print(f"Found {len(delivered_orders)} delivered orders")
    
    # Test getting payment transaction
    payment_tx = order_module.get_payment_transaction_by_order(sample_order.order_package_id)
    if payment_tx:
        print(f"Found payment transaction: {payment_tx.payment_transaction_id}")
    
    # Test getting refund transactions
    refunds = order_module.get_refund_transactions_by_order(sample_order.order_package_id)
    print(f"Found {len(refunds)} refund transactions")
    
    # Test getting accounting entries
    entries = order_module.get_accounting_entries_by_order(sample_order.order_package_id)
    print(f"Found {len(entries)} accounting entries")
    
    print("\nOrder Management System Test Completed Successfully!")
    print(f"Test Order Package ID: {sample_order.order_package_id}")
    print(f"Test Payment Transaction ID: {payment_id}")
    print(f"Test Delivery Transaction ID: {delivery_id}")
    print(f"Test Refund Transaction ID: {refund_id}")
    print(f"Test Accounting Entry ID: {accounting_id}")

if __name__ == "__main__":
    test_order_management() 