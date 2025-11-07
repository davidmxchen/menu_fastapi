# Order Update Logging Tests

This document explains the test cases created to verify that package_status updates are being properly added to the order package log when drivers send updates through the WebSocket.

## Overview

The tests verify that when a driver sends an `order_update` message through the WebSocket with `message_type: order_update`, the server properly:

1. Updates the package status in the database
2. Adds a log entry to the order package log
3. Publishes the update to relevant Redis channels
4. Sends a confirmation back to the driver

## Test Files

### `tests/test_order_update_logging.py`
Comprehensive test suite that covers:

- **Individual Status Updates**: Tests for PICKED_UP, ON_DELIVERY, DELIVERED, and CANCELLED status updates
- **Error Handling**: Tests for invalid status, missing fields, and non-existent packages
- **Complete Lifecycle**: Tests the full order lifecycle from pickup to delivery
- **WebSocket Integration**: Tests WebSocket connection and message formatting

### `run_order_update_tests.py`
Simple test runner script to execute the tests with nice formatting.

## Test Cases

### 1. Individual Status Update Tests

#### `test_order_update_picked_up_logging`
- Verifies that PICKED_UP status updates are logged correctly
- Checks that the log entry contains correct driver information
- Validates that location data is captured

#### `test_order_update_on_delivery_logging`
- Verifies that ON_DELIVERY status updates are logged correctly
- Ensures proper order status mapping (ORDER_ON_DELIVERY)

#### `test_order_update_delivered_logging`
- Verifies that DELIVERED status updates are logged correctly
- Checks that delivery transaction is created
- Validates final status and log entry

#### `test_order_update_cancelled_logging`
- Verifies that CANCELLED status updates are logged correctly
- Checks that cancellation reason is captured

### 2. Error Handling Tests

#### `test_order_update_invalid_status`
- Tests that invalid package status returns an error
- Verifies that no log entry is added for invalid status

#### `test_order_update_missing_fields`
- Tests that missing required fields returns an error
- Validates error message format

#### `test_order_update_nonexistent_package`
- Tests that non-existent order package returns an error
- Ensures proper error handling for invalid package IDs

### 3. Complete Lifecycle Test

#### `test_order_update_complete_lifecycle`
- Tests the complete order lifecycle: PICKED_UP → ON_DELIVERY → DELIVERED
- Verifies that each status update is logged correctly
- Checks that the final package status is correct
- Validates that all expected log entries exist

### 4. WebSocket Integration Tests

#### `test_websocket_connection_establishment`
- Tests that WebSocket connections can be established

#### `test_websocket_message_format`
- Tests that WebSocket messages are properly formatted
- Validates response format

#### `test_websocket_error_handling`
- Tests WebSocket error handling for malformed messages

## How to Run the Tests

### Option 1: Using the Test Runner Script
```bash
# Run all tests
python run_order_update_tests.py

# Run a specific test
python run_order_update_tests.py TestOrderUpdateLogging::test_order_update_picked_up_logging
```

### Option 2: Using pytest directly
```bash
# Run all order update tests
pytest tests/test_order_update_logging.py -v

# Run a specific test class
pytest tests/test_order_update_logging.py::TestOrderUpdateLogging -v

# Run a specific test method
pytest tests/test_order_update_logging.py::TestOrderUpdateLogging::test_order_update_picked_up_logging -v
```

### Option 3: Using the existing test structure
```bash
# Run all tests including the new order update tests
pytest tests/ -v
```

## Test Data and Setup

The tests use:
- **Test Region**: `Flushing_11354_A`
- **Test Driver ID**: `test_driver_order_update`
- **Test Business ID**: `test_business_order_update`
- **Test Order Package**: Generated with realistic delivery data

## What the Tests Verify

### Database Updates
- Package status is updated in the database
- Current location is updated when provided
- Driver information is properly stored

### Log Entry Creation
- Log entries are added to the `package_log` array
- Each log entry contains:
  - Event source (DRIVER)
  - Event source ID (driver_id)
  - Event source name (driver_name)
  - Order status (ORDER_PICKED_UP, ORDER_ON_DELIVERY, etc.)
  - Package status (PICKED_UP, ON_DELIVERY, etc.)
  - Location data when available
  - Human-readable event notes

### WebSocket Communication
- Messages are sent with correct format
- Responses are received and validated
- Error messages are properly formatted

### Redis Publishing
- Updates are published to relevant channels:
  - `order_tracking:{order_package_id}`
  - `restaurant:{business_id}:order_update`
  - `{region_id}:order_update`

## Expected Log Entry Structure

For a PICKED_UP status update, the log entry should look like:

```json
{
  "log_id": "uuid",
  "timestamp": "2024-01-01T12:00:00",
  "event_source": "DRIVER",
  "event_source_id": "test_driver_order_update",
  "event_source_name": "Test Driver",
  "order_status": "ORDER_PICKED_UP",
  "package_status": "PICKED_UP",
  "package_location": {
    "lat": 40.7593046,
    "lng": -73.82913429999999
  },
  "event_notes": "Package picked up by Test Driver",
  "event_metadata": null
}
```

## Troubleshooting

If tests fail, check:

1. **Database Connection**: Ensure MongoDB is running and accessible
2. **Redis Connection**: Ensure Redis is running on localhost:6379
3. **Dependencies**: Ensure all required packages are installed
4. **Test Data**: Verify that test fixtures are creating data correctly

## Integration with Driver Dashboard

These tests verify that the driver dashboard's `sendOrderStatusUpdate()` function properly:

1. Sends the correct message format to the WebSocket
2. Includes all required fields (order_package_id, package_status, driver_id, etc.)
3. Handles the response from the server
4. Updates the UI based on the server response

The tests ensure that the server-side `handle_order_update()` function correctly processes these messages and adds the appropriate log entries. 