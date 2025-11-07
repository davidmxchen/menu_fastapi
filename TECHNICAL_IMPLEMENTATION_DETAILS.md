# Technical Implementation Details

## 1. Enhanced Cancellation System

### Database Models

```python
# app/models.py - Add to existing models
class CancellationRequest(BaseModel):
    order_package_id: str
    cancellation_reason: str
    cancelled_by: str  # customer/restaurant/controller/driver
    cancellation_source: str  # web/app/phone/system
    refund_amount: Optional[float] = None
    notes: Optional[str] = None

class CancellationValidation(BaseModel):
    allowed: bool
    reason: Optional[str] = None
    refund_amount: Optional[float] = None
    requires_approval: bool = False
```

### Service Implementation

```python
# app/services/cancellation_service.py
class CancellationService:
    def __init__(self, order_module: OrderModule, payment_service: PaymentService):
        self.order_module = order_module
        self.payment_service = payment_service
        self.cancellation_rules = {
            "customer": {
                "max_time_minutes": 5,
                "refund_percentage": 100,
                "allowed_statuses": ["NEW", "RECEIVED"]
            },
            "restaurant": {
                "max_time_minutes": 30,
                "refund_percentage": 100,
                "allowed_statuses": ["NEW", "RECEIVED", "IN_PROCESSING"]
            },
            "controller": {
                "max_time_minutes": 1440,  # 24 hours
                "refund_percentage": 100,
                "allowed_statuses": ["NEW", "RECEIVED", "IN_PROCESSING", "READY", "ASSIGNED"]
            }
        }
    
    async def validate_cancellation(self, order_package_id: str, request: CancellationRequest) -> CancellationValidation:
        order_package = self.order_module.get_order_package(order_package_id)
        if not order_package:
            return CancellationValidation(allowed=False, reason="Order not found")
        
        rule = self.cancellation_rules.get(request.cancelled_by)
        if not rule:
            return CancellationValidation(allowed=False, reason="Invalid cancellation actor")
        
        # Check time limit
        order_age = (datetime.utcnow() - order_package.created_at).total_seconds() / 60
        if order_age > rule["max_time_minutes"]:
            return CancellationValidation(allowed=False, reason="Cancellation time limit exceeded")
        
        # Check status restrictions
        if order_package.package_status not in rule["allowed_statuses"]:
            return CancellationValidation(allowed=False, reason="Cancellation not allowed in current status")
        
        # Calculate refund amount
        refund_amount = self.calculate_refund_amount(order_package, rule)
        
        return CancellationValidation(
            allowed=True,
            refund_amount=refund_amount,
            requires_approval=request.cancelled_by == "controller"
        )
    
    def calculate_refund_amount(self, order_package: OrderPackage, rule: dict) -> float:
        order_total = order_package.order_info.get("total", 0)
        return order_total * (rule["refund_percentage"] / 100)
```

### API Endpoints

```python
# app/main.py - Add new endpoints
@app.post("/order/{order_package_id}/cancel/enhanced")
async def cancel_order_enhanced(
    order_package_id: str,
    request: CancellationRequest,
    current_user: str = Depends(get_current_user)
):
    """Enhanced order cancellation with validation"""
    try:
        cancellation_service = CancellationService(order_module_db, payment_service)
        
        # Validate cancellation
        validation = await cancellation_service.validate_cancellation(order_package_id, request)
        if not validation.allowed:
            raise HTTPException(status_code=400, detail=validation.reason)
        
        # Process cancellation
        success = await cancellation_service.process_cancellation(order_package_id, request)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to process cancellation")
        
        return {"message": "Order cancelled successfully", "refund_amount": validation.refund_amount}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

## 2. Emergency Detection System

### Database Models

```python
# app/models.py - Add emergency models
class EmergencyEvent(BaseModel):
    emergency_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    driver_id: str
    emergency_type: str  # accident/medical/vehicle/communication
    emergency_location: GeoLocation
    detected_at: datetime = Field(default_factory=datetime.utcnow)
    response_protocol: str  # immediate_reassign/contact_driver/wait
    status: str = "detected"  # detected/responding/resolved
    backup_driver_id: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
```

### Emergency Detection Service

```python
# app/services/emergency_detection_service.py
class EmergencyDetectionService:
    def __init__(self, redis_client, order_module: OrderModule):
        self.redis_client = redis_client
        self.order_module = order_module
        self.thresholds = {
            "location_timeout": 900,  # 15 minutes
            "stationary_threshold": 600,  # 10 minutes
            "speed_anomaly": 120  # km/h
        }
    
    async def start_monitoring(self, driver_id: str, order_package_id: str):
        """Start monitoring driver for emergencies"""
        asyncio.create_task(self.monitor_driver_safety(driver_id, order_package_id))
    
    async def monitor_driver_safety(self, driver_id: str, order_package_id: str):
        """Continuous safety monitoring"""
        while True:
            try:
                # Get driver status from Redis
                driver_key = f"driver:{driver_id}"
                driver_data = await self.redis_client.hgetall(driver_key)
                
                if not driver_data:
                    await asyncio.sleep(30)
                    continue
                
                # Check location timeout
                last_update = driver_data.get("last_location_update")
                if last_update:
                    time_since_update = (datetime.utcnow() - datetime.fromisoformat(last_update)).total_seconds()
                    if time_since_update > self.thresholds["location_timeout"]:
                        await self.detect_emergency(driver_id, order_package_id, "communication", "Location timeout")
                
                # Check if stationary too long
                if await self.is_driver_stationary(driver_id):
                    await self.detect_emergency(driver_id, order_package_id, "vehicle", "Driver stationary")
                
                await asyncio.sleep(30)  # Check every 30 seconds
                
            except Exception as e:
                print(f"Error in safety monitoring: {e}")
                await asyncio.sleep(60)
    
    async def detect_emergency(self, driver_id: str, order_package_id: str, emergency_type: str, reason: str):
        """Detect and log emergency"""
        # Get driver location
        driver_location = await self.get_driver_location(driver_id)
        
        # Create emergency event
        emergency = EmergencyEvent(
            order_package_id=order_package_id,
            driver_id=driver_id,
            emergency_type=emergency_type,
            emergency_location=driver_location,
            response_protocol=self.determine_response_protocol(emergency_type)
        )
        
        # Save emergency event
        self.order_module.create_emergency_event(emergency)
        
        # Trigger response
        await self.trigger_emergency_response(emergency)
    
    async def trigger_emergency_response(self, emergency: EmergencyEvent):
        """Trigger appropriate emergency response"""
        if emergency.response_protocol == "immediate_reassign":
            await self.emergency_reassign_order(emergency)
        elif emergency.response_protocol == "contact_driver":
            await self.contact_driver(emergency)
        
        # Notify control panel
        await self.notify_control_panel(emergency)
```

### Emergency Reassignment

```python
# app/services/emergency_reassignment_service.py
class EmergencyReassignmentService:
    def __init__(self, order_module: OrderModule, driver_service: DriverService):
        self.order_module = order_module
        self.driver_service = driver_service
    
    async def emergency_reassign_order(self, emergency: EmergencyEvent):
        """Emergency reassignment to backup driver"""
        # Find backup driver within 2km
        backup_driver = await self.find_backup_driver(emergency.emergency_location)
        
        if backup_driver:
            # Reassign order
            success = self.order_module.assign_driver(
                emergency.order_package_id,
                backup_driver.driver_id,
                backup_driver.driver_info
            )
            
            if success:
                # Update emergency event
                emergency.backup_driver_id = backup_driver.driver_id
                emergency.status = "responding"
                self.order_module.update_emergency_event(emergency)
                
                # Notify stakeholders
                await self.notify_emergency_reassignment(emergency, backup_driver)
            else:
                await self.escalate_emergency(emergency)
        else:
            await self.escalate_emergency(emergency)
    
    async def find_backup_driver(self, location: GeoLocation) -> Optional[Driver]:
        """Find available backup driver within 2km"""
        nearby_drivers = await self.driver_service.find_nearby_drivers(
            location.lat, location.lng, max_distance=2.0
        )
        
        available_drivers = [d for d in nearby_drivers if d.status == "AVAILABLE"]
        
        if available_drivers:
            return min(available_drivers, key=lambda d: self.calculate_distance(location, d.driver_location))
        
        return None
```

## 3. Delivery Verification System

### Database Models

```python
# app/models.py - Add verification models
class DeliveryVerification(BaseModel):
    verification_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    driver_id: str
    delivery_location: GeoLocation
    delivery_timestamp: datetime = Field(default_factory=datetime.utcnow)
    customer_signature: Optional[str] = None
    photo_proof: Optional[str] = None
    customer_rating: Optional[float] = None
    delivery_notes: Optional[str] = None
    verification_status: str = "pending"  # pending/verified/disputed
    location_accuracy: float  # distance from expected location
    customer_confirmed: bool = False
    customer_confirmation_time: Optional[datetime] = None
```

### Verification Service

```python
# app/services/delivery_verification_service.py
class DeliveryVerificationService:
    def __init__(self, order_module: OrderModule, notification_service: NotificationService):
        self.order_module = order_module
        self.notification_service = notification_service
        self.location_threshold = 50  # meters
    
    async def verify_delivery_location(self, order_package_id: str, delivery_location: GeoLocation) -> DeliveryVerification:
        """Verify delivery location accuracy"""
        order_package = self.order_module.get_order_package(order_package_id)
        if not order_package:
            raise ValueError("Order not found")
        
        # Calculate distance from expected location
        expected_location = order_package.delivery_location
        distance = self.calculate_distance(delivery_location, expected_location)
        
        # Create verification record
        verification = DeliveryVerification(
            order_package_id=order_package_id,
            driver_id=order_package.driver_id,
            delivery_location=delivery_location,
            location_accuracy=distance
        )
        
        # Check if location is within acceptable range
        if distance <= self.location_threshold:
            verification.verification_status = "verified"
        else:
            verification.verification_status = "disputed"
            # Create dispute for wrong location
            await self.create_delivery_dispute(
                order_package_id, 
                "wrong_location", 
                f"Delivery location {distance}m from expected location"
            )
        
        # Save verification record
        self.order_module.create_delivery_verification(verification)
        
        # Request customer confirmation
        await self.request_customer_confirmation(order_package_id, verification)
        
        return verification
    
    async def request_customer_confirmation(self, order_package_id: str, verification: DeliveryVerification):
        """Request customer confirmation of delivery"""
        order_package = self.order_module.get_order_package(order_package_id)
        customer_info = order_package.customer_info
        
        # Send SMS confirmation request
        message = f"Your order #{order_package_id} has been delivered. Reply YES to confirm or NO if there's an issue."
        
        await self.notification_service.send_sms(
            customer_info.get("phone"),
            message
        )
```

## 4. Control Panel Enhancements

### Emergency Dashboard Component

```javascript
// static/js/emergency-dashboard.js
class EmergencyDashboard {
    constructor() {
        this.emergencyEvents = [];
        this.activeEmergencies = new Map();
        this.initializeWebSocket();
    }
    
    initializeWebSocket() {
        this.ws = new WebSocket(`ws://${window.location.host}/ws/control_panel/${regionId}`);
        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            if (data.type === 'emergency_alert') {
                this.handleEmergencyAlert(data);
            }
        };
    }
    
    handleEmergencyAlert(emergencyData) {
        const emergency = {
            id: emergencyData.emergency_id,
            driverId: emergencyData.driver_id,
            orderId: emergencyData.order_package_id,
            type: emergencyData.emergency_type,
            location: emergencyData.emergency_location,
            detectedAt: new Date(emergencyData.detected_at),
            status: emergencyData.status
        };
        
        this.activeEmergencies.set(emergency.id, emergency);
        this.displayEmergencyAlert(emergency);
        this.updateEmergencyMap(emergency);
    }
    
    displayEmergencyAlert(emergency) {
        const alertContainer = document.getElementById('emergency-alerts');
        const alertElement = document.createElement('div');
        alertElement.className = `emergency-alert ${emergency.type}`;
        alertElement.innerHTML = `
            <div class="alert-header">
                <span class="emergency-type">${emergency.type.toUpperCase()}</span>
                <span class="emergency-time">${emergency.detectedAt.toLocaleTimeString()}</span>
            </div>
            <div class="alert-body">
                <p><strong>Driver:</strong> ${emergency.driverId}</p>
                <p><strong>Order:</strong> ${emergency.orderId}</p>
                <p><strong>Location:</strong> ${emergency.location.lat}, ${emergency.location.lng}</p>
            </div>
            <div class="alert-actions">
                <button onclick="emergencyDashboard.contactDriver('${emergency.driverId}')">Contact Driver</button>
                <button onclick="emergencyDashboard.reassignOrder('${emergency.orderId}')">Reassign Order</button>
                <button onclick="emergencyDashboard.escalateEmergency('${emergency.id}')">Escalation</button>
            </div>
        `;
        alertContainer.appendChild(alertElement);
    }
    
    async contactDriver(driverId) {
        try {
            const response = await fetch(`/controller/driver/${driverId}/contact`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                showNotification('Driver contacted successfully', 'success');
            }
        } catch (error) {
            showNotification('Failed to contact driver', 'error');
        }
    }
    
    async reassignOrder(orderId) {
        try {
            const response = await fetch(`/controller/order/${orderId}/emergency-reassign`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            if (response.ok) {
                showNotification('Order reassigned successfully', 'success');
            }
        } catch (error) {
            showNotification('Failed to reassign order', 'error');
        }
    }
}
```

### Dispute Management Component

```javascript
// static/js/dispute-management.js
class DisputeManagement {
    constructor() {
        this.disputes = [];
        this.loadDisputes();
    }
    
    async loadDisputes() {
        try {
            const response = await fetch('/controller/disputes');
            this.disputes = await response.json();
            this.renderDisputes();
        } catch (error) {
            console.error('Failed to load disputes:', error);
        }
    }
    
    renderDisputes() {
        const container = document.getElementById('disputes-container');
        container.innerHTML = this.disputes.map(dispute => `
            <div class="dispute-card ${dispute.status}">
                <div class="dispute-header">
                    <span class="dispute-id">#${dispute.dispute_id}</span>
                    <span class="dispute-type ${dispute.dispute_type}">${dispute.dispute_type}</span>
                    <span class="dispute-status ${dispute.status}">${dispute.status}</span>
                </div>
                <div class="dispute-body">
                    <p><strong>Order:</strong> ${dispute.order_package_id}</p>
                    <p><strong>Customer:</strong> ${dispute.customer_id}</p>
                    <p><strong>Driver:</strong> ${dispute.driver_id}</p>
                    <p><strong>Reason:</strong> ${dispute.dispute_reason}</p>
                    <p><strong>Created:</strong> ${new Date(dispute.created_at).toLocaleString()}</p>
                </div>
                <div class="dispute-actions">
                    <button onclick="disputeManagement.viewDisputeDetails('${dispute.dispute_id}')">View Details</button>
                    <button onclick="disputeManagement.resolveDispute('${dispute.dispute_id}')">Resolve</button>
                </div>
            </div>
        `).join('');
    }
    
    async resolveDispute(disputeId) {
        const resolution = prompt('Enter resolution (refund/redelivery/compensation/none):');
        const amount = prompt('Enter resolution amount (if applicable):');
        
        try {
            const response = await fetch(`/controller/dispute/${disputeId}/resolve`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    resolution: resolution,
                    resolution_amount: amount ? parseFloat(amount) : null
                })
            });
            
            if (response.ok) {
                showNotification('Dispute resolved successfully', 'success');
                this.loadDisputes(); // Refresh list
            }
        } catch (error) {
            showNotification('Failed to resolve dispute', 'error');
        }
    }
}
```

## 5. Integration Points

### WebSocket Message Handling

```python
# app/main.py - Add to existing WebSocket handlers
async def handle_emergency_message(websocket: WebSocket, data: dict):
    """Handle emergency-related WebSocket messages"""
    message_type = data.get("message_type")
    
    if message_type == "emergency_detected":
        emergency_service = EmergencyDetectionService(redis_client, order_module_db)
        await emergency_service.handle_emergency_detection(data)
    
    elif message_type == "emergency_resolved":
        emergency_service = EmergencyDetectionService(redis_client, order_module_db)
        await emergency_service.handle_emergency_resolution(data)
    
    elif message_type == "delivery_verification":
        verification_service = DeliveryVerificationService(order_module_db, notification_service)
        await verification_service.handle_delivery_verification(data)
```

### Database Indexes

```javascript
// MongoDB indexes for performance
db.emergency_events.createIndex({"order_package_id": 1, "status": 1})
db.emergency_events.createIndex({"driver_id": 1, "detected_at": -1})
db.emergency_events.createIndex({"emergency_type": 1, "status": 1})

db.delivery_verifications.createIndex({"order_package_id": 1, "verification_status": 1})
db.delivery_verifications.createIndex({"driver_id": 1, "delivery_timestamp": -1})

db.delivery_disputes.createIndex({"order_package_id": 1, "status": 1})
db.delivery_disputes.createIndex({"created_at": -1})
db.delivery_disputes.createIndex({"dispute_type": 1, "status": 1})
```

## 6. Testing Strategy

### Unit Tests

```python
# tests/test_fault_tolerance.py
import pytest
from app.services.cancellation_service import CancellationService
from app.services.emergency_detection_service import EmergencyDetectionService

class TestCancellationService:
    def test_validate_cancellation_customer_early(self):
        """Test customer cancellation within time limit"""
        service = CancellationService(mock_order_module, mock_payment_service)
        request = CancellationRequest(
            order_package_id="test_order",
            cancellation_reason="Changed mind",
            cancelled_by="customer"
        )
        
        validation = await service.validate_cancellation("test_order", request)
        assert validation.allowed == True
        assert validation.refund_amount == 100.0  # Full refund
    
    def test_validate_cancellation_customer_late(self):
        """Test customer cancellation after time limit"""
        service = CancellationService(mock_order_module, mock_payment_service)
        request = CancellationRequest(
            order_package_id="test_order_late",
            cancellation_reason="Changed mind",
            cancelled_by="customer"
        )
        
        validation = await service.validate_cancellation("test_order_late", request)
        assert validation.allowed == False
        assert "time limit exceeded" in validation.reason.lower()

class TestEmergencyDetectionService:
    def test_emergency_detection_location_timeout(self):
        """Test emergency detection for location timeout"""
        service = EmergencyDetectionService(mock_redis, mock_order_module)
        
        # Simulate driver not updating location for 16 minutes
        await service.simulate_location_timeout("driver_123", "order_456")
        
        # Check if emergency was detected
        emergency_events = mock_order_module.get_emergency_events("order_456")
        assert len(emergency_events) == 1
        assert emergency_events[0].emergency_type == "communication"
```

### Integration Tests

```python
# tests/test_integration_fault_tolerance.py
class TestFaultToleranceIntegration:
    async def test_end_to_end_cancellation_workflow(self):
        """Test complete cancellation workflow"""
        # Create test order
        order_package = create_test_order_package()
        
        # Request cancellation
        cancellation_request = CancellationRequest(
            order_package_id=order_package.order_package_id,
            cancellation_reason="Customer request",
            cancelled_by="customer"
        )
        
        # Process cancellation
        cancellation_service = CancellationService(order_module_db, payment_service)
        success = await cancellation_service.process_cancellation(
            order_package.order_package_id, 
            cancellation_request
        )
        
        assert success == True
        
        # Verify order status
        updated_order = order_module_db.get_order_package(order_package.order_package_id)
        assert updated_order.package_status == "CANCELLED"
        
        # Verify refund was processed
        refund_transactions = order_module_db.get_refund_transactions_by_order(
            order_package.order_package_id
        )
        assert len(refund_transactions) == 1
        assert refund_transactions[0].status == "succeeded"
    
    async def test_emergency_reassignment_workflow(self):
        """Test emergency reassignment workflow"""
        # Create test order with driver
        order_package = create_test_order_package_with_driver()
        
        # Simulate emergency
        emergency_service = EmergencyDetectionService(redis_client, order_module_db)
        await emergency_service.detect_emergency(
            order_package.driver_id,
            order_package.order_package_id,
            "vehicle",
            "Vehicle breakdown"
        )
        
        # Verify emergency event was created
        emergency_events = order_module_db.get_emergency_events(order_package.order_package_id)
        assert len(emergency_events) == 1
        assert emergency_events[0].emergency_type == "vehicle"
        
        # Verify order was reassigned
        updated_order = order_module_db.get_order_package(order_package.order_package_id)
        assert updated_order.driver_id != order_package.driver_id
        assert updated_order.driver_id is not None
```

## 7. Deployment Considerations

### Environment Variables

```bash
# .env file additions
EMERGENCY_DETECTION_ENABLED=true
EMERGENCY_LOCATION_TIMEOUT=900
EMERGENCY_STATIONARY_THRESHOLD=600
DELIVERY_VERIFICATION_ENABLED=true
DELIVERY_LOCATION_THRESHOLD=50
CANCELLATION_RULES_ENABLED=true
CUSTOMER_CANCELLATION_TIME_LIMIT=5
RESTAURANT_CANCELLATION_TIME_LIMIT=30
```

### Monitoring and Alerting

```python
# app/monitoring/fault_tolerance_metrics.py
class FaultToleranceMetrics:
    def __init__(self):
        self.cancellation_counter = Counter('order_cancellations_total', 'Total order cancellations')
        self.emergency_counter = Counter('emergency_events_total', 'Total emergency events')
        self.dispute_counter = Counter('delivery_disputes_total', 'Total delivery disputes')
        self.verification_counter = Counter('delivery_verifications_total', 'Total delivery verifications')
    
    def record_cancellation(self, actor: str, reason: str):
        self.cancellation_counter.labels(actor=actor, reason=reason).inc()
    
    def record_emergency(self, emergency_type: str, response_time: float):
        self.emergency_counter.labels(type=emergency_type).inc()
        # Record response time as histogram
    
    def record_dispute(self, dispute_type: str, resolution_time: float):
        self.dispute_counter.labels(type=dispute_type).inc()
        # Record resolution time as histogram
```

This technical implementation provides a comprehensive foundation for fault tolerance in the order delivery system, with specific code examples and integration points for immediate implementation. 