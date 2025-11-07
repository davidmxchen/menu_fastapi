import pytest
import json
import uuid
import asyncio
from datetime import datetime
from fastapi.testclient import TestClient
import redis
import aioredis
from app.main import app, order_module_db, startup_event
from app.models import OrderPackage, GeoLocation, PackageSize, OrderPackageLogEntry
import random

# Test client
client = TestClient(app)

# Redis client for testing
REDIS_URL = "redis://localhost:6379"
redis_client = redis.Redis.from_url(REDIS_URL, decode_responses=True)

# Test data
TEST_REGION_ID = "Flushing_11354_A"
TEST_DRIVER_ID = "test_driver_order_update"
TEST_BUSINESS_ID = "test_business_order_update"

def generate_test_order_package():
    """Generate a test order package for testing"""
    order_package_id = f"test_order_package_{uuid.uuid4()}"
    unique_id = f"test_unique_{uuid.uuid4()}"
    
    return OrderPackage(
        order_package_id=order_package_id,
        unique_id=unique_id,
        order_id=unique_id,
        order_info={
            "unique_id": unique_id,
            "business_id": TEST_BUSINESS_ID,
            "total": 25.99,
            "customer_info": {
                "name": "Test Customer",
                "phone": "1234567890"
            }
        },
        region_id=TEST_REGION_ID,
        business_id=TEST_BUSINESS_ID,
        package_type="DELIVERY",
        package_size=PackageSize(
            width=10.0,
            height=10.0,
            length=10.0,
            weight=1.0
        ),
        delivery_charge=5.99,
        pickup_location=GeoLocation(lat=40.7593046, lng=-73.82913429999999),
        delivery_location=GeoLocation(lat=40.7593046, lng=-73.82913429999999),
        current_location=GeoLocation(lat=40.7593046, lng=-73.82913429999999),
        pickup_address={
            "street": "135-20 39th Ave",
            "city": "Flushing",
            "state": "NY",
            "zip": "11354"
        },
        delivery_address={
            "street": "136-20 Roosevelt Ave",
            "city": "Flushing",
            "state": "NY",
            "zip": "11354"
        },
        created_at=datetime.now(),
        order_status="READY",
        package_status="ASSIGNED",
        driver_id=TEST_DRIVER_ID,
        driver_info={
            "name": "Test Driver",
            "phone": "9876543210",
            "vehicle": "Toyota Camry"
        }
    )

@pytest.fixture(scope="session", autouse=True)
async def setup_test_environment():
    """Setup test environment and initialize Redis"""
    global redis_client
    
    # Initialize Redis client for the app
    from app.main import redis_client
    redis_client = await aioredis.from_url(REDIS_URL)
    
    # Run startup event to initialize other components
    await startup_event()
    
    yield
    
    # Cleanup
    if redis_client:
        await redis_client.close()

@pytest.fixture(scope="function")
def test_order_package():
    """Create a test order package in the database"""
    order_package = generate_test_order_package()
    
    # Save to database
    result = order_module_db.create_order_package(order_package)
    assert result is not None
    
    # Log initial package creation
    order_module_db.log_package_created(order_package.order_package_id, "Test order package created")
    
    yield order_package
    
    # Cleanup - remove the test order package
    try:
        order_module_db.order_packages.delete_one({"order_package_id": order_package.order_package_id})
    except Exception as e:
        print(f"Error cleaning up test order package: {e}")

@pytest.fixture(scope="function")
def test_driver_websocket():
    """Create a WebSocket connection for the test driver"""
    with client.websocket_connect(f"/ws/driver_connection/{TEST_DRIVER_ID}") as websocket:
        yield websocket

class TestOrderUpdateLogging:
    """Test cases for order_update functionality and package log verification"""
    
    def test_order_update_picked_up_logging(self, test_order_package, test_driver_websocket):
        """Test that PICKED_UP status update is logged in package log"""
        # Get initial log count
        initial_log = order_module_db.get_package_log(test_order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Send order update for PICKED_UP status
        order_update_data = {
            "order_package_id": test_order_package.order_package_id,
            "package_status": "PICKED_UP",
            "region_id": TEST_REGION_ID,
            "driver_id": TEST_DRIVER_ID,
            "business_id": TEST_BUSINESS_ID,
            "location": {
                "lat": 40.7593046,
                "lng": -73.82913429999999
            },
            "driver_info": {
                "name": "Test Driver",
                "phone": "9876543210",
                "vehicle": "Toyota Camry"
            },
            "driver_name": "Test Driver"
        }
        
        # Send the order update through WebSocket
        test_driver_websocket.send_text(json.dumps({
            "message_type": "order_update",
            "data": order_update_data
        }))
        
        # Wait for processing
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert response_data.get("message") == "Order status updated successfully"
        
        # Verify package status was updated
        updated_package = order_module_db.get_order_package(test_order_package.order_package_id)
        assert updated_package.package_status == "PICKED_UP"
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(test_order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the PICKED_UP log entry
        picked_up_entry = None
        for entry in updated_log:
            if entry.package_status == "PICKED_UP" and entry.event_source == "DRIVER":
                picked_up_entry = entry
                break
        
        assert picked_up_entry is not None
        assert picked_up_entry.event_source == "DRIVER"
        assert picked_up_entry.event_source_id == TEST_DRIVER_ID
        assert picked_up_entry.event_source_name == "Test Driver"
        assert picked_up_entry.order_status == "ORDER_PICKED_UP"
        assert picked_up_entry.package_status == "PICKED_UP"
        assert "Package picked up by Test Driver" in picked_up_entry.event_notes
        assert picked_up_entry.package_location is not None
        assert picked_up_entry.package_location["lat"] == 40.7593046
        assert picked_up_entry.package_location["lng"] == -73.82913429999999
    
    def test_order_update_on_delivery_logging(self, test_order_package, test_driver_websocket):
        """Test that ON_DELIVERY status update is logged in package log"""
        # Get initial log count
        initial_log = order_module_db.get_package_log(test_order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Send order update for ON_DELIVERY status
        order_update_data = {
            "order_package_id": test_order_package.order_package_id,
            "package_status": "ON_DELIVERY",
            "region_id": TEST_REGION_ID,
            "driver_id": TEST_DRIVER_ID,
            "business_id": TEST_BUSINESS_ID,
            "location": {
                "lat": 40.7593046,
                "lng": -73.82913429999999
            },
            "driver_info": {
                "name": "Test Driver",
                "phone": "9876543210",
                "vehicle": "Toyota Camry"
            },
            "driver_name": "Test Driver"
        }
        
        # Send the order update through WebSocket
        test_driver_websocket.send_text(json.dumps({
            "message_type": "order_update",
            "data": order_update_data
        }))
        
        # Wait for processing
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert response_data.get("message") == "Order status updated successfully"
        
        # Verify package status was updated
        updated_package = order_module_db.get_order_package(test_order_package.order_package_id)
        assert updated_package.package_status == "ON_DELIVERY"
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(test_order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the ON_DELIVERY log entry
        on_delivery_entry = None
        for entry in updated_log:
            if entry.package_status == "ON_DELIVERY" and entry.event_source == "DRIVER":
                on_delivery_entry = entry
                break
        
        assert on_delivery_entry is not None
        assert on_delivery_entry.event_source == "DRIVER"
        assert on_delivery_entry.event_source_id == TEST_DRIVER_ID
        assert on_delivery_entry.event_source_name == "Test Driver"
        assert on_delivery_entry.order_status == "ORDER_ON_DELIVERY"
        assert on_delivery_entry.package_status == "ON_DELIVERY"
        assert "Package on delivery by Test Driver" in on_delivery_entry.event_notes
        assert on_delivery_entry.package_location is not None
    
    def test_order_update_delivered_logging(self, test_order_package, test_driver_websocket):
        """Test that DELIVERED status update is logged in package log"""
        # Get initial log count
        initial_log = order_module_db.get_package_log(test_order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Send order update for DELIVERED status
        order_update_data = {
            "order_package_id": test_order_package.order_package_id,
            "package_status": "DELIVERED",
            "region_id": TEST_REGION_ID,
            "driver_id": TEST_DRIVER_ID,
            "business_id": TEST_BUSINESS_ID,
            "location": {
                "lat": 40.7593046,
                "lng": -73.82913429999999
            },
            "driver_info": {
                "name": "Test Driver",
                "phone": "9876543210",
                "vehicle": "Toyota Camry"
            },
            "driver_name": "Test Driver"
        }
        
        # Send the order update through WebSocket
        test_driver_websocket.send_text(json.dumps({
            "message_type": "order_update",
            "data": order_update_data
        }))
        
        # Wait for processing
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert response_data.get("message") == "Order status updated successfully"
        
        # Verify package status was updated
        updated_package = order_module_db.get_order_package(test_order_package.order_package_id)
        assert updated_package.package_status == "DELIVERED"
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(test_order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the DELIVERED log entry
        delivered_entry = None
        for entry in updated_log:
            if entry.package_status == "DELIVERED" and entry.event_source == "DRIVER":
                delivered_entry = entry
                break
        
        assert delivered_entry is not None
        assert delivered_entry.event_source == "DRIVER"
        assert delivered_entry.event_source_id == TEST_DRIVER_ID
        assert delivered_entry.event_source_name == "Test Driver"
        assert delivered_entry.order_status == "ORDER_DELIVERED"
        assert delivered_entry.package_status == "DELIVERED"
        assert "Package delivered by Test Driver" in delivered_entry.event_notes
        assert delivered_entry.package_location is not None
    
    def test_order_update_cancelled_logging(self, test_order_package, test_driver_websocket):
        """Test that CANCELLED status update is logged in package log"""
        # Get initial log count
        initial_log = order_module_db.get_package_log(test_order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Send order update for CANCELLED status
        order_update_data = {
            "order_package_id": test_order_package.order_package_id,
            "package_status": "CANCELLED",
            "region_id": TEST_REGION_ID,
            "driver_id": TEST_DRIVER_ID,
            "business_id": TEST_BUSINESS_ID,
            "reason": "Customer requested cancellation",
            "driver_info": {
                "name": "Test Driver",
                "phone": "9876543210",
                "vehicle": "Toyota Camry"
            },
            "driver_name": "Test Driver"
        }
        
        # Send the order update through WebSocket
        test_driver_websocket.send_text(json.dumps({
            "message_type": "order_update",
            "data": order_update_data
        }))
        
        # Wait for processing
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert response_data.get("message") == "Order status updated successfully"
        
        # Verify package status was updated
        updated_package = order_module_db.get_order_package(test_order_package.order_package_id)
        assert updated_package.package_status == "CANCELLED"
        
        # Verify log entry was added
        updated_log = order_module_db.get_package_log(test_order_package.order_package_id)
        assert len(updated_log) == initial_log_count + 1
        
        # Find the CANCELLED log entry
        cancelled_entry = None
        for entry in updated_log:
            if entry.package_status == "CANCELLED" and entry.event_source == "DRIVER":
                cancelled_entry = entry
                break
        
        assert cancelled_entry is not None
        assert cancelled_entry.event_source == "DRIVER"
        assert cancelled_entry.event_source_id == TEST_DRIVER_ID
        assert cancelled_entry.event_source_name == "Test Driver"
        assert cancelled_entry.order_status == "ORDER_CANCELLED"
        assert cancelled_entry.package_status == "CANCELLED"
        assert "Package cancelled: Customer requested cancellation" in cancelled_entry.event_notes
    
    def test_order_update_invalid_status(self, test_order_package, test_driver_websocket):
        """Test that invalid package status returns error and doesn't log"""
        # Get initial log count
        initial_log = order_module_db.get_package_log(test_order_package.order_package_id)
        initial_log_count = len(initial_log)
        
        # Send order update with invalid status
        order_update_data = {
            "order_package_id": test_order_package.order_package_id,
            "package_status": "INVALID_STATUS",
            "region_id": TEST_REGION_ID,
            "driver_id": TEST_DRIVER_ID,
            "business_id": TEST_BUSINESS_ID,
            "location": {
                "lat": 40.7593046,
                "lng": -73.82913429999999
            },
            "driver_info": {
                "name": "Test Driver",
                "phone": "9876543210",
                "vehicle": "Toyota Camry"
            }
        }
        
        # Send the order update through WebSocket
        test_driver_websocket.send_text(json.dumps({
            "message_type": "order_update",
            "data": order_update_data
        }))
        
        # Wait for processing - should get error response
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert "error" in response_data
        
        # Verify no log entry was added
        updated_log = order_module_db.get_package_log(test_order_package.order_package_id)
        assert len(updated_log) == initial_log_count
    
    def test_order_update_missing_fields(self, test_order_package, test_driver_websocket):
        """Test that missing required fields returns error"""
        # Send order update with missing required fields
        order_update_data = {
            "order_package_id": test_order_package.order_package_id,
            # Missing package_status, driver_id
            "region_id": TEST_REGION_ID,
            "business_id": TEST_BUSINESS_ID
        }
        
        # Send the order update through WebSocket
        test_driver_websocket.send_text(json.dumps({
            "message_type": "order_update",
            "data": order_update_data
        }))
        
        # Wait for processing - should get error response
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert "error" in response_data
        assert "Missing required fields" in response_data["error"]
    
    def test_order_update_nonexistent_package(self, test_driver_websocket):
        """Test that non-existent order package returns error"""
        # Send order update for non-existent package
        order_update_data = {
            "order_package_id": "nonexistent_package_id",
            "package_status": "PICKED_UP",
            "region_id": TEST_REGION_ID,
            "driver_id": TEST_DRIVER_ID,
            "business_id": TEST_BUSINESS_ID,
            "location": {
                "lat": 40.7593046,
                "lng": -73.82913429999999
            },
            "driver_info": {
                "name": "Test Driver",
                "phone": "9876543210",
                "vehicle": "Toyota Camry"
            }
        }
        
        # Send the order update through WebSocket
        test_driver_websocket.send_text(json.dumps({
            "message_type": "order_update",
            "data": order_update_data
        }))
        
        # Wait for processing - should get error response
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert "error" in response_data
        assert "Order package not found" in response_data["error"]
    
    def test_order_update_complete_lifecycle(self, test_order_package, test_driver_websocket):
        """Test complete order lifecycle with all status updates and verify logging"""
        # Track all status updates
        status_updates = ["PICKED_UP", "ON_DELIVERY", "DELIVERED"]
        expected_log_entries = []
        
        for status in status_updates:
            # Get current log count
            current_log = order_module_db.get_package_log(test_order_package.order_package_id)
            current_log_count = len(current_log)
            
            # Send order update
            order_update_data = {
                "order_package_id": test_order_package.order_package_id,
                "package_status": status,
                "region_id": TEST_REGION_ID,
                "driver_id": TEST_DRIVER_ID,
                "business_id": TEST_BUSINESS_ID,
                "location": {
                    "lat": 40.7593046,
                    "lng": -73.82913429999999
                },
                "driver_info": {
                    "name": "Test Driver",
                    "phone": "9876543210",
                    "vehicle": "Toyota Camry"
                },
                "driver_name": "Test Driver"
            }
            
            # Send the order update through WebSocket
            test_driver_websocket.send_text(json.dumps({
                "message_type": "order_update",
                "data": order_update_data
            }))
            
            # Wait for processing
            response = test_driver_websocket.receive_text()
            response_data = json.loads(response)
            assert response_data.get("message") == "Order status updated successfully"
            
            # Verify package status was updated
            updated_package = order_module_db.get_order_package(test_order_package.order_package_id)
            assert updated_package.package_status == status
            
            # Verify log entry was added
            updated_log = order_module_db.get_package_log(test_order_package.order_package_id)
            assert len(updated_log) == current_log_count + 1
            
            # Find the new log entry
            new_entry = None
            for entry in updated_log:
                if entry.package_status == status and entry.event_source == "DRIVER":
                    new_entry = entry
                    break
            
            assert new_entry is not None
            assert new_entry.event_source == "DRIVER"
            assert new_entry.event_source_id == TEST_DRIVER_ID
            assert new_entry.event_source_name == "Test Driver"
            assert new_entry.package_status == status
            
            expected_log_entries.append(new_entry)
        
        # Verify final package status
        final_package = order_module_db.get_order_package(test_order_package.order_package_id)
        assert final_package.package_status == "DELIVERED"
        
        # Verify all expected log entries exist
        final_log = order_module_db.get_package_log(test_order_package.order_package_id)
        assert len(final_log) >= len(expected_log_entries)
        
        # Verify specific log entries for each status
        status_to_order_status = {
            "PICKED_UP": "ORDER_PICKED_UP",
            "ON_DELIVERY": "ORDER_ON_DELIVERY", 
            "DELIVERED": "ORDER_DELIVERED"
        }
        
        for status in status_updates:
            found_entry = None
            for entry in final_log:
                if entry.package_status == status and entry.event_source == "DRIVER":
                    found_entry = entry
                    break
            
            assert found_entry is not None
            assert found_entry.order_status == status_to_order_status[status]
            assert found_entry.package_location is not None
            assert "Test Driver" in found_entry.event_notes

class TestOrderUpdateWebSocketIntegration:
    """Test WebSocket integration for order updates"""
    
    def test_websocket_connection_establishment(self):
        """Test that WebSocket connection can be established"""
        with client.websocket_connect(f"/ws/driver_connection/{TEST_DRIVER_ID}") as websocket:
            # Connection should be established successfully
            assert websocket is not None
    
    def test_websocket_message_format(self, test_order_package, test_driver_websocket):
        """Test that WebSocket messages are properly formatted"""
        # Send a test order update
        order_update_data = {
            "order_package_id": test_order_package.order_package_id,
            "package_status": "PICKED_UP",
            "region_id": TEST_REGION_ID,
            "driver_id": TEST_DRIVER_ID,
            "business_id": TEST_BUSINESS_ID,
            "location": {
                "lat": 40.7593046,
                "lng": -73.82913429999999
            },
            "driver_info": {
                "name": "Test Driver",
                "phone": "9876543210",
                "vehicle": "Toyota Camry"
            }
        }
        
        message = {
            "message_type": "order_update",
            "data": order_update_data
        }
        
        # Send the message
        test_driver_websocket.send_text(json.dumps(message))
        
        # Receive response
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        
        # Verify response format
        assert "message" in response_data
        assert response_data["message"] == "Order status updated successfully"
    
    def test_websocket_error_handling(self, test_driver_websocket):
        """Test WebSocket error handling for malformed messages"""
        # Send malformed message
        malformed_message = {
            "message_type": "order_update",
            "data": {
                # Missing required fields
            }
        }
        
        test_driver_websocket.send_text(json.dumps(malformed_message))
        
        # Should receive error response
        response = test_driver_websocket.receive_text()
        response_data = json.loads(response)
        assert "error" in response_data 