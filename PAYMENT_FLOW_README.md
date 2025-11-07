# Payment Flow for Order Processing

This document describes the new multi-step order flow with delivery charge calculation and payment processing using Stripe.

## Overview

The new order flow consists of three main steps:

1. **Calculate Delivery Charge** - Check delivery availability and calculate fees
2. **Create Payment Intent** - Set up Stripe payment with total amount
3. **Submit Order with Payment** - Final order submission after payment confirmation

## API Endpoints

### 1. Calculate Delivery Charge

**Endpoint:** `POST /calculate_delivery_charge`

**Purpose:** Calculate delivery charge based on pickup and delivery locations.

**Request Body:**
```json
{
    "business_id": "Lucky001",
    "pickup_address": "123 Main St, New York, NY 10001",
    "delivery_address": "456 Park Ave, New York, NY 10022",
    "order_amount": 25.99,
    "order_items": []
}
```

**Response:**
```json
{
    "delivery_available": true,
    "delivery_charge": 4.99,
    "estimated_delivery_time": 45,
    "region_id": "Flushing_11354_A",
    "pickup_location": {
        "lat": 40.758,
        "lng": -73.828
    },
    "delivery_location": {
        "lat": 40.788,
        "lng": -73.841
    },
    "distance_km": 3.2,
    "message": "Delivery available! Estimated delivery time: 45 minutes"
}
```

**Delivery Charge Calculation:**
- Base charge: $3.99 for first 2km
- Additional charge: $0.50 per km after 2km
- Small order fee: $2.00 if order amount < $15

### 2. Create Payment Intent

**Endpoint:** `POST /create_payment_intent`

**Purpose:** Create a Stripe payment intent for the order total.

**Request Body:**
```json
{
    "order_data": {
        "order": {
            "order_type": "delivery",
            "total": 25.99,
            "business_id": "Lucky001",
            "customer_info": {
                "name": "John Doe",
                "email": "customer@example.com"
            }
        },
        "pickup_address": "123 Main St, New York, NY 10001",
        "delivery_address": "456 Park Ave, New York, NY 10022"
    },
    "delivery_charge": 4.99,
    "total_amount": 30.98,
    "customer_email": "customer@example.com",
    "customer_name": "John Doe"
}
```

**Response:**
```json
{
    "payment_intent_id": "pi_1234567890abcdef",
    "client_secret": "pi_1234567890abcdef_secret_abcdef123456",
    "total_amount": 30.98,
    "currency": "usd",
    "order_id": "uuid-generated-order-id"
}
```

### 3. Submit Order with Payment

**Endpoint:** `POST /submit_order_with_payment`

**Purpose:** Submit order after successful payment confirmation.

**Request Body:**
```json
{
    "order_data": {
        "order": {
            "order_type": "delivery",
            "total": 25.99,
            "business_id": "Lucky001",
            "customer_info": {
                "name": "John Doe",
                "email": "customer@example.com"
            }
        },
        "pickup_address": "123 Main St, New York, NY 10001",
        "delivery_address": "456 Park Ave, New York, NY 10022"
    },
    "payment_intent_id": "pi_1234567890abcdef",
    "delivery_charge": 4.99,
    "total_amount": 30.98,
    "payment_status": "paid"
}
```

**Response:**
```json
{
    "message_type": "ordering response",
    "message_title": "Order submitted successfully",
    "content": "Your order has been submitted and payment confirmed. We will arrange delivery service for you.",
    "message_from": "system",
    "message_to": "customer",
    "order_package_id": "uuid-generated-package-id",
    "payment_intent_id": "pi_1234567890abcdef"
}
```

## Frontend Integration

### Step 1: Calculate Delivery Charge

```javascript
async function calculateDeliveryCharge() {
    const requestData = {
        business_id: "Lucky001",
        pickup_address: "123 Main St, New York, NY 10001",
        delivery_address: "456 Park Ave, New York, NY 10022",
        order_amount: 25.99,
        order_items: []
    };
    
    const response = await fetch('/calculate_delivery_charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
    });
    
    const data = await response.json();
    
    if (data.delivery_available) {
        const deliveryCharge = data.delivery_charge;
        const totalAmount = requestData.order_amount + deliveryCharge;
        
        // Show delivery information to customer
        console.log(`Delivery charge: $${deliveryCharge}`);
        console.log(`Total amount: $${totalAmount}`);
        console.log(`Estimated delivery time: ${data.estimated_delivery_time} minutes`);
    } else {
        console.log('Delivery not available:', data.message);
    }
}
```

### Step 2: Create Payment Intent

```javascript
async function createPaymentIntent() {
    const orderData = {
        order: {
            order_type: "delivery",
            total: 25.99,
            business_id: "Lucky001",
            customer_info: {
                name: "John Doe",
                email: "customer@example.com"
            }
        },
        pickup_address: "123 Main St, New York, NY 10001",
        delivery_address: "456 Park Ave, New York, NY 10022"
    };
    
    const paymentIntentRequest = {
        order_data: orderData,
        delivery_charge: 4.99,
        total_amount: 30.98,
        customer_email: "customer@example.com",
        customer_name: "John Doe"
    };
    
    const response = await fetch('/create_payment_intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentIntentRequest)
    });
    
    const paymentData = await response.json();
    
    // Use Stripe to confirm payment
    const { error, paymentIntent } = await stripe.confirmCardPayment(
        paymentData.client_secret,
        {
            payment_method: {
                card: cardElement,
                billing_details: {
                    name: "John Doe",
                    email: "customer@example.com"
                }
            }
        }
    );
    
    if (error) {
        console.log('Payment failed:', error.message);
    } else {
        console.log('Payment successful:', paymentIntent.id);
        // Proceed to submit order
        await submitOrderWithPayment(paymentData.payment_intent_id);
    }
}
```

### Step 3: Submit Order

```javascript
async function submitOrderWithPayment(paymentIntentId) {
    const orderData = {
        order: {
            order_type: "delivery",
            total: 25.99,
            business_id: "Lucky001",
            customer_info: {
                name: "John Doe",
                email: "customer@example.com"
            }
        },
        pickup_address: "123 Main St, New York, NY 10001",
        delivery_address: "456 Park Ave, New York, NY 10022"
    };
    
    const submitRequest = {
        order_data: orderData,
        payment_intent_id: paymentIntentId,
        delivery_charge: 4.99,
        total_amount: 30.98,
        payment_status: "paid"
    };
    
    const response = await fetch('/submit_order_with_payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(submitRequest)
    });
    
    const data = await response.json();
    
    if (data.message_type === "ordering response") {
        console.log('Order submitted successfully:', data.order_package_id);
        // Show success message to customer
    } else {
        console.log('Order submission failed:', data.content);
    }
}
```

## Configuration

### Environment Variables

Add these environment variables to your `.env` file:

```bash
# Stripe configuration
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here

# Google Maps API key (for geocoding)
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### Dependencies

Install the required Python packages:

```bash
pip install stripe geopy
```

## Testing

### Test the Flow

1. **Start the server:**
   ```bash
   uvicorn app.main:app --reload
   ```

2. **Open the test page:**
   ```
   http://localhost:8000/static/order-with-payment.html
   ```

3. **Test with Stripe test cards:**
   - Success: `4242 4242 4242 4242`
   - Decline: `4000 0000 0000 0002`
   - Expired: `4000 0000 0000 0069`

### API Testing with curl

**Calculate delivery charge:**
```bash
curl -X POST "http://localhost:8000/calculate_delivery_charge" \
  -H "Content-Type: application/json" \
  -d '{
    "business_id": "Lucky001",
    "pickup_address": "123 Main St, New York, NY 10001",
    "delivery_address": "456 Park Ave, New York, NY 10022",
    "order_amount": 25.99,
    "order_items": []
  }'
```

**Create payment intent:**
```bash
curl -X POST "http://localhost:8000/create_payment_intent" \
  -H "Content-Type: application/json" \
  -d '{
    "order_data": {
      "order": {
        "order_type": "delivery",
        "total": 25.99,
        "business_id": "Lucky001",
        "customer_info": {
          "name": "John Doe",
          "email": "customer@example.com"
        }
      },
      "pickup_address": "123 Main St, New York, NY 10001",
      "delivery_address": "456 Park Ave, New York, NY 10022"
    },
    "delivery_charge": 4.99,
    "total_amount": 30.98,
    "customer_email": "customer@example.com",
    "customer_name": "John Doe"
  }'
```

## Integration with Existing Ordering System

The new payment flow can be integrated with your existing ordering system:

1. **Replace the old order submission** in your ordering page with the new three-step flow
2. **Update the order summary page** to show delivery charges before payment
3. **Add Stripe Elements** to your payment form
4. **Handle payment confirmation** before submitting the order

## Error Handling

The endpoints include comprehensive error handling:

- **Address geocoding failures** - Returns error message if addresses can't be geocoded
- **Delivery service unavailable** - Returns message if no delivery service in the area
- **Payment processing errors** - Handles Stripe errors and returns appropriate messages
- **Order submission failures** - Validates all required data before processing

## Security Considerations

- **Payment verification** - Orders are only submitted after successful payment confirmation
- **Stripe integration** - Uses Stripe's secure payment processing
- **Input validation** - All inputs are validated before processing
- **Error messages** - Generic error messages to avoid exposing sensitive information

## Monitoring and Logging

The system includes logging for:
- Delivery charge calculations
- Payment intent creation
- Order submissions
- Payment verification
- Error conditions

Check the server logs for detailed information about each step in the process. 