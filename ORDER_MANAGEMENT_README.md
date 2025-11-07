# Order Management System

A comprehensive order management system for handling refunds, voids, and additional tips with Stripe payment processing integration.

## Features

### 🔄 Refund Management
- Process full or partial refunds
- Track refund reasons and status
- Automatic accounting entries
- Stripe integration for payment processing

### ❌ Void Transactions
- Void completed transactions
- Track void reasons
- Update payment status
- Maintain audit trail

### 💰 Additional Tips
- Add tips to completed orders
- Process through Stripe
- Track tip reasons
- Separate accounting entries

### 📊 Comprehensive Reporting
- Order summaries with payment details
- Refund history
- Accounting entries
- Financial reconciliation

## Database Models

### PaymentTransaction
Tracks payment processor details and status:
```python
{
    "payment_transaction_id": "uuid",
    "delivery_transaction_id": "uuid",
    "order_package_id": "uuid",
    "payment_processor": "stripe",
    "processor_transaction_id": "ch_123456789",
    "payment_method": "card",
    "amount": 45.99,
    "status": "succeeded",
    "processed_at": "datetime"
}
```

### RefundTransaction
Tracks refund details:
```python
{
    "refund_id": "uuid",
    "payment_transaction_id": "uuid",
    "order_package_id": "uuid",
    "refund_amount": 20.00,
    "refund_reason": "customer_request",
    "refund_type": "partial",
    "status": "succeeded",
    "processor_refund_id": "re_123456789"
}
```

### AccountingEntry
Double-entry bookkeeping:
```python
{
    "entry_id": "uuid",
    "delivery_transaction_id": "uuid",
    "debit_account": "accounts_receivable",
    "credit_account": "cash",
    "debit_amount": 20.00,
    "credit_amount": 20.00,
    "entry_type": "refund",
    "description": "Partial refund for customer request"
}
```

## API Endpoints

### Order Management
- `GET /crm/order-management.html` - Order management interface
- `GET /crm/orders` - Get all orders
- `GET /crm/orders/search` - Search orders by ID or status

### Refund Processing
- `POST /crm/order/{order_package_id}/refund` - Process refund
```json
{
    "refund_amount": 20.00,
    "refund_reason": "customer_request",
    "notes": "Customer requested partial refund"
}
```

### Void Processing
- `POST /crm/order/{order_package_id}/void` - Void transaction
```json
{
    "void_reason": "order_cancelled",
    "notes": "Order was cancelled by customer"
}
```

### Tip Processing
- `POST /crm/order/{order_package_id}/tip` - Add additional tip
```json
{
    "tip_amount": 5.00,
    "tip_reason": "excellent_service",
    "notes": "Customer added tip for excellent service"
}
```

## Web Interface

### Features
- **Modern UI**: Clean, responsive design with gradient backgrounds
- **Real-time Search**: Search orders by ID or status
- **Action Modals**: Separate modals for refund, void, and tip actions
- **Status Tracking**: Visual status indicators for orders
- **Error Handling**: Comprehensive error messages and success notifications

### Usage
1. Navigate to `/crm/order-management.html`
2. Search for orders using the search form
3. Click action buttons to process refunds, voids, or tips
4. Fill in the required information in the modal
5. Submit to process the action

## Database Indexes

The system creates optimized indexes for efficient querying:

### Order Packages
- `order_package_id` (unique)
- `order_id`
- `unique_id`
- `region_id`
- `business_id`
- `driver_id`
- `package_status`
- `created_at`

### Payment Transactions
- `payment_transaction_id` (unique)
- `order_package_id`
- `delivery_transaction_id`
- `processor_transaction_id`
- `status`
- `created_at`

### Refund Transactions
- `refund_id` (unique)
- `payment_transaction_id`
- `order_package_id`
- `status`
- `created_at`

### Accounting Entries
- `entry_id` (unique)
- `delivery_transaction_id`
- `payment_transaction_id`
- `entry_type`
- `created_at`

## Stripe Integration

### Configuration
Set your Stripe API key in the environment:
```bash
export STRIPE_SECRET_KEY="sk_test_..."
```

### Supported Operations
- **Refunds**: Process full or partial refunds
- **Voids**: Cancel transactions (implemented as full refunds)
- **Tips**: Create additional charges for tips

### Error Handling
- Network errors
- Invalid charge IDs
- Insufficient funds
- Stripe API errors

## Testing

Run the test script to verify the system:
```bash
python test_order_management.py
```

This will:
1. Create sample order data
2. Test all database operations
3. Verify payment processing
4. Test refund and tip functionality

## Security Considerations

### Payment Processing
- Use HTTPS for all API calls
- Validate all input data
- Implement proper error handling
- Log all financial transactions

### Access Control
- Implement authentication for admin access
- Audit all refund and void operations
- Track who processed each transaction

### Data Protection
- Encrypt sensitive payment data
- Implement data retention policies
- Regular security audits

## Monitoring and Logging

### Key Metrics
- Refund rate
- Void rate
- Tip frequency
- Processing time
- Error rates

### Logging
- All financial transactions
- User actions
- System errors
- Performance metrics

## Future Enhancements

### Planned Features
- **Bulk Operations**: Process multiple orders at once
- **Advanced Reporting**: Detailed financial reports
- **Automated Refunds**: Rule-based automatic refunds
- **Integration APIs**: Connect with accounting systems
- **Mobile Interface**: Mobile-optimized management interface

### Technical Improvements
- **Caching**: Redis caching for frequently accessed data
- **Queue Processing**: Background job processing
- **Real-time Updates**: WebSocket notifications
- **Advanced Search**: Full-text search capabilities

## Troubleshooting

### Common Issues

#### Payment Not Found
- Verify the order package ID exists
- Check if payment transaction was created
- Ensure Stripe charge ID is valid

#### Refund Failed
- Check Stripe API key configuration
- Verify charge ID format
- Ensure sufficient funds for refund

#### Database Errors
- Check MongoDB connection
- Verify collection indexes
- Check data format consistency

### Debug Mode
Enable debug logging:
```python
import logging
logging.basicConfig(level=logging.DEBUG)
```

## Support

For technical support or feature requests, please contact the development team.

---

**Version**: 1.0.0  
**Last Updated**: 2024  
**Compatibility**: Python 3.9+, FastAPI, MongoDB, Stripe 