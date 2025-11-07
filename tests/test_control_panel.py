import pytest
import json
import uuid
from datetime import datetime
from fastapi.testclient import TestClient
import redis
from app.main import app
import random
import asyncio
from app.main import startup_event

# Test client
client = TestClient(app)

# Redis client for testing
REDIS_URL = "redis://localhost:6379"
redis_client = redis.Redis.from_url(REDIS_URL, decode_responses=True)

# Test data
TEST_REGION_ID = "Flushing_11354_A"
FLUSHING_POLYGON = {
    "type": "Polygon",
    "coordinates": [[
        [-73.85413937906634, 40.79443690204853],
        [-73.84495549539935, 40.79661365790089],
        [-73.83838944773089, 40.79723093388416],
        [-73.83568578104388, 40.79277992064845],
        [-73.83662991861712, 40.790115667778196],
        [-73.83199506143939, 40.789693276407974],
        [-73.83045010904681, 40.78166732986938],
        [-73.86036210398089, 40.781374868158274],
        [-73.86001878122698, 40.788783501253945],
        [-73.85413937906634, 40.79443690204853]
    ]]
}

def generate_test_driver(driver_id=None):
    """Generate test driver data"""
    if not driver_id:
        driver_id = f"test_driver_{uuid.uuid4()}"
    return {
        "driver_id": driver_id,
        "name": "Test Driver",
        "email": f"test_{driver_id}@example.com",
        "phone": "1234567890",
        "password": "testpassword123",
        "driver_info": {
            "vehicle_type": "car",
            "license_plate": "TEST123",
            "vehicle_color": "white",
            "vehicle_model": "Toyota Camry"
        }
    }

def generate_test_order(order_id=None):
    """Generate test order data"""
    if not order_id:
        order_id = f"test_order_{uuid.uuid4()}"
    
    current_time = datetime.utcnow()
    
    return {
        "business_id": f"test_business_{uuid.uuid4()}",
        "order_uid": order_id,
        "pickup_location": {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        },
        "delivery_location": {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        },
        "pickup_address": {
            "street": "135-20 39th Ave",
            "city": "Flushing",
            "state": "NY",
            "zip": "11354"
        },
        "delivery_address": {
            "street": "136-20 Roosevelt Ave",
            "city": "Flushing",
            "state": "NY",
            "zip": "11354"
        },
        "order": {
            "unique_id": order_id,
            "order_id": {
                "id": order_id,
                "type": "DELIVERY"
            },
            "business_id": f"test_business_{uuid.uuid4()}",
            "server_name": "Test Server",
            "total_item": 1,
            "other_charge": {
                "amount": 0.0,
                "description": "No additional charges"
            },
            "order_time": int(current_time.timestamp()),
            "tax_rate": 0.08,
            "order_status": "PENDING",
            "update_time": int(current_time.timestamp()),
            "driver": "none",
            "payment": {
                "method": "CASH",
                "status": "PENDING"
            },
            "order_type": "DELIVERY",
            "order_items": [
                {
                    "name": "Test Item 1",
                    "quantity": 1,
                    "price": 10.99
                }
            ],
            "coupon": {
                "code": None,
                "discount": 0.0
            },
            "total": 10.99,
            "payment_type": "CASH",
            "business_info": {
                "name": "Test Restaurant",
                "address": "135-20 39th Ave, Flushing, NY 11354"
            },
            "customer_info": {
                "name": "Test Customer",
                "address": "136-20 Roosevelt Ave, Flushing, NY 11354"
            }
        }
    }

@pytest.fixture(scope="session", autouse=True)
def setup_test_environment():
    """Setup test environment and initialize Redis"""
    # Initialize Redis
    asyncio.run(startup_event())
    yield
    # Cleanup after tests
    redis_client.flushdb()

@pytest.fixture(scope="function")
def test_region(setup_test_environment):
    """Create a test region"""
    region_data = {
        "name": "Flushing",
        "region_id": TEST_REGION_ID,
        "controller": "test_controller",
        "region_polygon": FLUSHING_POLYGON
    }
    response = client.post("/create_test_region", json=region_data)
    assert response.status_code == 200
    return response.json()

@pytest.fixture(scope="function")
def test_driver(setup_test_environment):
    """Register a test driver"""
    driver_data = generate_test_driver()
    files = {
        'resume': ('test_resume.pdf', b'fake resume content'),
        'avatar': ('test_avatar.jpg', b'fake avatar content')
    }
    data = {
        'name': driver_data['name'],
        'email': driver_data['email'],
        'phone': driver_data['phone'],
        'password': driver_data['password'],
        'region_id': TEST_REGION_ID,
        'driver_info': json.dumps(driver_data['driver_info'])
    }
    response = client.post("/driver/register", data=data, files=files)
    assert response.status_code == 200
    return response.json()

def test_control_panel_websocket(test_region):
    """Test WebSocket connection to control panel"""
    with client.websocket_connect(f"/ws/control_panel/{TEST_REGION_ID}") as websocket:
        data = websocket.receive_json()
        assert data["type"] == "map_area"
        assert data["region_id"] == TEST_REGION_ID

def test_driver_location_updates(test_driver, test_region):
    """Test driver location updates"""
    driver_update = {
        "region_id": TEST_REGION_ID,
        "driver_id": test_driver["driver_id"],
        "name": test_driver["name"],
        "driver_location": {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        },
        "status": "available"
    }
    response = client.post("/driver/status", json=driver_update)
    assert response.status_code == 200

def test_order_submission_and_tracking(test_region):
    """Test order submission and tracking"""
    order_data = generate_test_order()
    response = client.post("/submit_order/", json=order_data)
    assert response.status_code == 200
    response_data = response.json()
    assert response_data["message_type"] == "ordering response"
    assert response_data["message_title"] == "Order submitted"
    
    # Get the order ID from the order data
    order_id = order_data["order"]["unique_id"]
    
    with client.websocket_connect(f"/ws/control_panel/{TEST_REGION_ID}") as websocket:
        data = websocket.receive_json()
        assert data["type"] == "new_order"
        assert data["order_id"] == order_id

def test_order_assignment(test_driver, test_region):
    """Test assigning an order to a driver"""
    # First create an order
    order_data = generate_test_order()
    order_response = client.post("/submit_order/", json=order_data)
    assert order_response.status_code == 200
    response_data = order_response.json()
    assert response_data["message_type"] == "ordering response"
    assert response_data["message_title"] == "Order submitted"
    
    # Get the order ID from the order data
    order_id = order_data["order"]["unique_id"]
    
    # Then assign it to the driver
    assignment_data = {
        "driver_id": test_driver["driver_id"],
        "region_id": TEST_REGION_ID
    }
    response = client.post(f"/controller/order/{order_id}/assign", json=assignment_data)
    assert response.status_code == 200

def test_order_tracking(test_driver, test_region):
    """Test order tracking through WebSocket"""
    # Create and assign an order
    order_data = generate_test_order()
    order_response = client.post("/submit_order/", json=order_data)
    assert order_response.status_code == 200
    response_data = order_response.json()
    assert response_data["message_type"] == "ordering response"
    assert response_data["message_title"] == "Order submitted"
    
    # Get the order ID from the order data
    order_id = order_data["order"]["unique_id"]
    
    assignment_data = {
        "driver_id": test_driver["driver_id"],
        "region_id": TEST_REGION_ID
    }
    client.post(f"/controller/order/{order_id}/assign", json=assignment_data)
    
    # Connect to order tracking WebSocket
    with client.websocket_connect(f"/ws/order/{order_id}") as websocket:
        data = websocket.receive_json()
        assert data["type"] == "order_status"
        assert data["order_id"] == order_id

def test_driver_connection(test_driver, test_region):
    """Test driver WebSocket connection"""
    with client.websocket_connect(f"/ws/driver/{test_driver['driver_id']}") as websocket:
        # Send driver status update
        status_update = {
            "region_id": TEST_REGION_ID,
            "driver_id": test_driver["driver_id"],
            "name": test_driver["name"],
            "driver_location": {
                "lat": 40.7593046,
                "lng": -73.82913429999999
            },
            "status": "available"
        }
        websocket.send_json(status_update)
        
        # Receive acknowledgment
        response = websocket.receive_json()
        assert response["type"] == "status_update"
        assert response["status"] == "success"

def test_assign_order_to_driver(test_driver, test_region):
    """Test assigning an order to a driver"""
    # Create test order
    order_data = generate_test_order()
    order_response = client.post("/submit_order/", json=order_data)
    assert order_response.status_code == 200
    order_id = order_response.json()["order_package_id"]
    
    # Assign order to driver
    assignment_data = {
        "driver_id": test_driver["driver_id"],
        "region_id": TEST_REGION_ID
    }
    response = client.post(f"/controller/order/{order_id}/assign", json=assignment_data)
    assert response.status_code == 200
    
    # Verify driver received order
    with client.websocket_connect(f"/ws/driver/{test_driver['driver_id']}") as websocket:
        data = websocket.receive_json()
        assert data["type"] == "new_assignment"
        assert data["order_id"] == order_id

def test_reassign_order(test_driver, test_region):
    """Test reassigning an order to a different driver"""
    # First update driver's region
    driver_update = {
        "region_id": TEST_REGION_ID,
        "driver_id": test_driver["driver_id"],
        "name": test_driver["name"],
        "driver_location": {
            "lat": 40.7593046,
            "lng": -73.82913429999999
        },
        "status": "available"
    }
    response = client.post("/driver/status", json=driver_update)
    assert response.status_code == 200
    
    # Create and assign order
    order_data = generate_test_order()
    order_response = client.post("/submit_order/", json=order_data)
    assert order_response.status_code == 200
    order_id = order_response.json()["order_package_id"]
    
    # Reassign order
    reassignment_data = {
        "driver_id": test_driver["driver_id"],
        "region_id": TEST_REGION_ID,
        "reason": "Driver requested reassignment"
    }
    response = client.post(f"/controller/order/{order_id}/reassign", json=reassignment_data)
    assert response.status_code == 200

def test_cancel_order(test_region):
    """Test cancelling an order"""
    # Create a test order first
    order_data = generate_test_order()
    order_response = client.post("/submit_order/", json=order_data)
    assert order_response.status_code == 200
    response_data = order_response.json()
    assert response_data["message_type"] == "ordering response"
    assert response_data["message_title"] == "Order submitted"
    
    # Get the order ID from the order data
    order_id = order_data["order"]["unique_id"]
    
    # Cancel the order
    cancel_data = {
        "reason": "Customer requested cancellation"
    }
    response = client.post(f"/controller/order/{order_id}/cancel", json=cancel_data)
    assert response.status_code == 200

class TestBackgroundProcesses:
    """Test cases for background processes"""
    
    def test_driver_location_updates(self):
        """Test driver location updates in background"""
        driver_id = f"test_driver_{uuid.uuid4()}"
        driver_data = generate_test_driver(driver_id)
        
        # Register driver first
        files = {
            'resume': ('test_resume.pdf', b'fake resume content'),
            'avatar': ('test_avatar.jpg', b'fake avatar content')
        }
        data = {
            'name': driver_data['name'],
            'email': driver_data['email'],
            'phone': driver_data['phone'],
            'password': driver_data['password'],
            'region_id': TEST_REGION_ID,
            'driver_info': json.dumps(driver_data['driver_info'])
        }
        response = client.post("/driver/register", data=data, files=files)
        assert response.status_code == 200
        driver_id = response.json()["driver_id"]
        
        # Simulate location updates within Flushing region
        for _ in range(3):
            location_data = {
                "region_id": TEST_REGION_ID,
                "driver_id": driver_id,
                "name": driver_data['name'],
                "driver_location": {
                    "lat": 40.7593046,
                    "lng": -73.82913429999999
                },
                "status": "available"
            }
            response = client.post("/driver/status", json=location_data)
            assert response.status_code == 200

    def test_order_status_updates(self):
        """Test order status updates in background"""
        # Create test order first
        order_data = generate_test_order()
        response = client.post("/submit_order/", json=order_data)
        assert response.status_code == 200
        response_data = response.json()
        assert response_data["message_type"] == "ordering response"
        assert response_data["message_title"] == "Order submitted"
        
        # Get the order ID from the order data
        order_id = order_data["order"]["unique_id"]
        
        # Simulate order status updates
        status_updates = ["PICKED_UP", "IN_TRANSIT", "DELIVERED"]
        for status in status_updates:
            update_data = {
                "status": status,
                "driver_id": "test_driver",
                "region_id": TEST_REGION_ID
            }
            response = client.post(f"/controller/order/{order_id}/status", json=update_data)
            assert response.status_code == 200

class TestControlPanelIntegration:
    """Integration tests for control panel functionality"""
    
    def test_order_submission_flow(self):
        """Test complete order submission flow including WebSocket and Redis pub/sub"""
        # 1. Connect to region control panel WebSocket
        with client.websocket_connect(f"/ws/control_panel/{TEST_REGION_ID}") as websocket:
            # 2. Submit a test order
            order_data = generate_test_order()
            response = client.post("/submit_order/", json=order_data)
            assert response.status_code == 200
            response_data = response.json()
            assert response_data["message_type"] == "ordering response"
            assert response_data["message_title"] == "Order submitted"
            
            # Get the order ID from the order data
            order_id = order_data["order"]["unique_id"]
            
            # 3. Verify order appears in control panel
            data = websocket.receive_json()
            assert data["type"] == "new_order"
            assert data["order_id"] == order_id

    def test_full_order_lifecycle(self):
        """Test complete order lifecycle through control panel"""
        # 1. Create test driver
        driver_data = generate_test_driver()
        files = {
            'resume': ('test_resume.pdf', b'fake resume content'),
            'avatar': ('test_avatar.jpg', b'fake avatar content')
        }
        data = {
            'name': driver_data['name'],
            'email': driver_data['email'],
            'phone': driver_data['phone'],
            'password': driver_data['password'],
            'region_id': TEST_REGION_ID,
            'driver_info': json.dumps(driver_data['driver_info'])
        }
        driver_response = client.post("/driver/register", data=data, files=files)
        assert driver_response.status_code == 200
        driver_id = driver_response.json()["driver_id"]
        
        # 2. Create test order
        order_data = generate_test_order()
        order_response = client.post("/submit_order/", json=order_data)
        assert order_response.status_code == 200
        order_id = order_response.json()["order_package_id"]
        
        # 3. Assign order to driver
        assignment_data = {
            "driver_id": driver_id,
            "region_id": TEST_REGION_ID
        }
        response = client.post(f"/controller/order/{order_id}/assign", json=assignment_data)
        assert response.status_code == 200
        
        # 4. Update order status
        status_updates = ["PICKED_UP", "IN_TRANSIT", "DELIVERED"]
        for status in status_updates:
            update_data = {
                "status": status,
                "driver_id": driver_id,
                "region_id": TEST_REGION_ID
            }
            response = client.post(f"/controller/order/{order_id}/status", json=update_data)
            assert response.status_code == 200

if __name__ == "__main__":
    pytest.main(["-v", "test_control_panel.py"]) 