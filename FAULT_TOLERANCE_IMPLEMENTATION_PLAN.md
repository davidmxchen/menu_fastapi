# Fault Tolerance Implementation Plan

## Phase 1: Critical Fault Tolerance Features

### 1. Enhanced Cancellation System

#### 1.1 Database Schema Updates

```python
# New models for enhanced cancellation tracking
class CancellationInfo(BaseModel):
    cancellation_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    cancelled_by: str  # customer/restaurant/controller/driver
    cancellation_source: str  # web/app/phone/system
    cancellation_reason: str
    refund_amount: Optional[float] = None
    refund_status: str = "pending"  # pending/processed/failed
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    processed_at: Optional[datetime] = None

class CancellationRules(BaseModel):
    rule_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    actor_type: str  # customer/restaurant/controller/driver
    max_cancellation_time: int  # minutes from order creation
    refund_percentage: float  # percentage of order amount to refund
    requires_approval: bool = False
    allowed_statuses: List[str]  # order statuses when cancellation is allowed
    business_rules: Dict = Field(default_factory=dict)
```

#### 1.2 API Endpoints

```python
# Enhanced cancellation endpoints
@app.post("/order/{order_package_id}/cancel")
async def cancel_order_enhanced(
    order_package_id: str,
    cancellation_request: CancellationRequest,
    current_user: str = Depends(get_current_user)
):
    """
    Enhanced order cancellation with validation and automated refund processing
    """
    pass

@app.post("/order/{order_package_id}/cancel/validate")
async def validate_cancellation(
    order_package_id: str,
    cancellation_request: CancellationRequest
):
    """
    Validate if cancellation is allowed based on business rules
    """
    pass

@app.post("/order/{order_package_id}/cancel/refund")
async def process_cancellation_refund(
    order_package_id: str,
    refund_request: RefundRequest
):
    """
    Process refund for cancelled order
    """
    pass
```

#### 1.3 Business Logic Implementation

```python
class CancellationService:
    def __init__(self, order_module: OrderModule, payment_service: PaymentService):
        self.order_module = order_module
        self.payment_service = payment_service
        self.cancellation_rules = self.load_cancellation_rules()
    
    async def validate_cancellation(self, order_package_id: str, cancellation_request: CancellationRequest) -> CancellationValidation:
        """Validate cancellation request against business rules"""
        order_package = self.order_module.get_order_package(order_package_id)
        if not order_package:
            raise ValueError("Order not found")
        
        # Check if cancellation is allowed for this actor
        rule = self.get_cancellation_rule(cancellation_request.cancelled_by)
        if not rule:
            return CancellationValidation(allowed=False, reason="No cancellation rule found")
        
        # Check time limit
        order_age = datetime.utcnow() - order_package.created_at
        if order_age.total_seconds() / 60 > rule.max_cancellation_time:
            return CancellationValidation(allowed=False, reason="Cancellation time limit exceeded")
        
        # Check status restrictions
        if order_package.package_status not in rule.allowed_statuses:
            return CancellationValidation(allowed=False, reason="Cancellation not allowed in current status")
        
        return CancellationValidation(allowed=True, refund_amount=self.calculate_refund_amount(order_package, rule))
    
    async def process_cancellation(self, order_package_id: str, cancellation_request: CancellationRequest) -> bool:
        """Process cancellation with all necessary updates"""
        # Validate cancellation
        validation = await self.validate_cancellation(order_package_id, cancellation_request)
        if not validation.allowed:
            raise ValueError(f"Cancellation not allowed: {validation.reason}")
        
        # Update order status
        success = self.order_module.cancel_package(order_package_id, cancellation_request.cancellation_reason)
        if not success:
            return False
        
        # Create cancellation log
        cancellation_info = CancellationInfo(
            order_package_id=order_package_id,
            cancelled_by=cancellation_request.cancelled_by,
            cancellation_source=cancellation_request.cancellation_source,
            cancellation_reason=cancellation_request.cancellation_reason,
            refund_amount=validation.refund_amount,
            notes=cancellation_request.notes
        )
        
        # Process refund if applicable
        if validation.refund_amount and validation.refund_amount > 0:
            refund_success = await self.payment_service.process_refund(
                order_package_id, 
                validation.refund_amount, 
                f"Cancellation: {cancellation_request.cancellation_reason}"
            )
            if refund_success:
                cancellation_info.refund_status = "processed"
                cancellation_info.processed_at = datetime.utcnow()
        
        # Notify all stakeholders
        await self.notify_cancellation(order_package_id, cancellation_info)
        
        return True
```

### 2. Emergency Detection and Response System

#### 2.1 Database Schema Updates

```python
class EmergencyEvent(BaseModel):
    emergency_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    driver_id: str
    emergency_type: str  # accident/medical/vehicle/communication/weather
    emergency_location: GeoLocation
    detected_at: datetime = Field(default_factory=datetime.utcnow)
    response_protocol: str  # immediate_reassign/contact_driver/wait/escalate
    status: str = "detected"  # detected/responding/resolved
    backup_driver_id: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None

class SafetyCheck(BaseModel):
    check_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    driver_id: str
    order_package_id: Optional[str] = None
    check_type: str  # location/communication/vehicle/health
    status: str = "pending"  # pending/passed/failed
    location: Optional[GeoLocation] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    requires_attention: bool = False
    notes: Optional[str] = None
```

#### 2.2 Emergency Detection Service

```python
class EmergencyDetectionService:
    def __init__(self, redis_client, order_module: OrderModule):
        self.redis_client = redis_client
        self.order_module = order_module
        self.emergency_thresholds = {
            "location_timeout": 900,  # 15 minutes
            "communication_timeout": 300,  # 5 minutes
            "stationary_threshold": 600,  # 10 minutes
            "speed_anomaly_threshold": 120  # km/h
        }
    
    async def monitor_driver_safety(self, driver_id: str, order_package_id: str):
        """Continuous monitoring of driver safety"""
        while True:
            try:
                # Get current driver status
                driver_status = await self.redis_client.hgetall(f"driver:{driver_id}")
                if not driver_status:
                    continue
                
                # Check location timeout
                last_location_update = driver_status.get("last_location_update")
                if last_location_update:
                    time_since_update = (datetime.utcnow() - datetime.fromisoformat(last_location_update)).total_seconds()
                    if time_since_update > self.emergency_thresholds["location_timeout"]:
                        await self.detect_emergency(driver_id, order_package_id, "communication", "Location timeout detected")
                
                # Check if driver is stationary for too long
                if await self.is_driver_stationary(driver_id):
                    await self.detect_emergency(driver_id, order_package_id, "vehicle", "Driver stationary for extended period")
                
                # Check for speed anomalies
                if await self.detect_speed_anomaly(driver_id):
                    await self.detect_emergency(driver_id, order_package_id, "vehicle", "Speed anomaly detected")
                
                await asyncio.sleep(30)  # Check every 30 seconds
                
            except Exception as e:
                print(f"Error in driver safety monitoring: {e}")
                await asyncio.sleep(60)
    
    async def detect_emergency(self, driver_id: str, order_package_id: str, emergency_type: str, reason: str):
        """Detect and log emergency event"""
        # Get driver location
        driver_location = await self.get_driver_location(driver_id)
        
        # Create emergency event
        emergency_event = EmergencyEvent(
            order_package_id=order_package_id,
            driver_id=driver_id,
            emergency_type=emergency_type,
            emergency_location=driver_location,
            detected_at=datetime.utcnow(),
            response_protocol=self.determine_response_protocol(emergency_type),
            status="detected"
        )
        
        # Log emergency event
        self.order_module.create_emergency_event(emergency_event)
        
        # Trigger emergency response
        await self.trigger_emergency_response(emergency_event)
    
    async def trigger_emergency_response(self, emergency_event: EmergencyEvent):
        """Trigger appropriate emergency response"""
        if emergency_event.response_protocol == "immediate_reassign":
            await self.emergency_reassign_order(emergency_event)
        elif emergency_event.response_protocol == "contact_driver":
            await self.contact_driver(emergency_event)
        elif emergency_event.response_protocol == "escalate":
            await self.escalate_emergency(emergency_event)
        
        # Notify control panel
        await self.notify_control_panel(emergency_event)
```

#### 2.3 Emergency Reassignment Service

```python
class EmergencyReassignmentService:
    def __init__(self, order_module: OrderModule, driver_service: DriverService):
        self.order_module = order_module
        self.driver_service = driver_service
    
    async def emergency_reassign_order(self, emergency_event: EmergencyEvent):
        """Emergency reassignment of order to backup driver"""
        # Find backup driver within 2km radius
        backup_driver = await self.find_backup_driver(emergency_event.emergency_location)
        
        if backup_driver:
            # Reassign order
            success = self.order_module.assign_driver(
                emergency_event.order_package_id,
                backup_driver.driver_id,
                backup_driver.driver_info
            )
            
            if success:
                # Update emergency event
                emergency_event.backup_driver_id = backup_driver.driver_id
                emergency_event.status = "responding"
                self.order_module.update_emergency_event(emergency_event)
                
                # Notify all stakeholders
                await self.notify_emergency_reassignment(emergency_event, backup_driver)
            else:
                # Escalate if reassignment fails
                await self.escalate_emergency(emergency_event)
        else:
            # No backup driver available, escalate
            await self.escalate_emergency(emergency_event)
    
    async def find_backup_driver(self, location: GeoLocation) -> Optional[Driver]:
        """Find available backup driver within 2km radius"""
        nearby_drivers = await self.driver_service.find_nearby_drivers(
            location.lat, location.lng, max_distance=2.0
        )
        
        # Filter for available drivers
        available_drivers = [d for d in nearby_drivers if d.status == "AVAILABLE"]
        
        if available_drivers:
            # Return closest available driver
            return min(available_drivers, key=lambda d: self.calculate_distance(location, d.driver_location))
        
        return None
```

### 3. Delivery Verification and Dispute Resolution

#### 3.1 Database Schema Updates

```python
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
    location_accuracy: float  # distance from expected delivery location
    customer_confirmed: bool = False
    customer_confirmation_time: Optional[datetime] = None

class DeliveryDispute(BaseModel):
    dispute_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    customer_id: str
    driver_id: str
    dispute_type: str  # wrong_location/wrong_item/damaged/late/other
    dispute_reason: str
    customer_evidence: Optional[str] = None  # photo/description
    driver_response: Optional[str] = None
    control_panel_decision: Optional[str] = None
    resolution: Optional[str] = None  # refund/redelivery/compensation/none
    resolution_amount: Optional[float] = None
    status: str = "open"  # open/under_review/resolved
    created_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[str] = None
```

#### 3.2 Delivery Verification Service

```python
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
        
        # Calculate distance from expected delivery location
        expected_location = order_package.delivery_location
        distance = self.calculate_distance(delivery_location, expected_location)
        
        # Create verification record
        verification = DeliveryVerification(
            order_package_id=order_package_id,
            driver_id=order_package.driver_id,
            delivery_location=delivery_location,
            location_accuracy=distance,
            verification_status="pending"
        )
        
        # Check if location is within acceptable range
        if distance <= self.location_threshold:
            verification.verification_status = "verified"
        else:
            verification.verification_status = "disputed"
            # Automatically create dispute for wrong location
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
        
        # Send SMS/email confirmation request
        confirmation_message = f"""
        Your order #{order_package_id} has been delivered.
        Please confirm delivery by replying YES or NO.
        If you have any issues, please contact customer support.
        """
        
        await self.notification_service.send_customer_notification(
            customer_info.get("phone"),
            customer_info.get("email"),
            confirmation_message
        )
    
    async def process_customer_confirmation(self, order_package_id: str, confirmed: bool, rating: Optional[float] = None):
        """Process customer delivery confirmation"""
        verification = self.order_module.get_delivery_verification(order_package_id)
        if not verification:
            return
        
        verification.customer_confirmed = confirmed
        verification.customer_confirmation_time = datetime.utcnow()
        verification.customer_rating = rating
        
        if confirmed:
            verification.verification_status = "verified"
        else:
            verification.verification_status = "disputed"
            # Create dispute for customer rejection
            await self.create_delivery_dispute(
                order_package_id,
                "customer_rejection",
                "Customer did not confirm delivery"
            )
        
        self.order_module.update_delivery_verification(verification)
```

#### 3.3 Dispute Resolution Service

```python
class DisputeResolutionService:
    def __init__(self, order_module: OrderModule, payment_service: PaymentService):
        self.order_module = order_module
        self.payment_service = payment_service
    
    async def create_delivery_dispute(self, order_package_id: str, dispute_type: str, reason: str, evidence: Optional[str] = None) -> str:
        """Create a new delivery dispute"""
        order_package = self.order_module.get_order_package(order_package_id)
        
        dispute = DeliveryDispute(
            order_package_id=order_package_id,
            customer_id=order_package.customer_info.get("customer_id"),
            driver_id=order_package.driver_id,
            dispute_type=dispute_type,
            dispute_reason=reason,
            customer_evidence=evidence,
            status="open"
        )
        
        dispute_id = self.order_module.create_delivery_dispute(dispute)
        
        # Notify control panel
        await self.notify_control_panel_dispute(dispute)
        
        return dispute_id
    
    async def resolve_dispute(self, dispute_id: str, resolution: str, resolution_amount: Optional[float] = None, resolved_by: str = "control_panel"):
        """Resolve delivery dispute"""
        dispute = self.order_module.get_delivery_dispute(dispute_id)
        if not dispute:
            raise ValueError("Dispute not found")
        
        dispute.resolution = resolution
        dispute.resolution_amount = resolution_amount
        dispute.status = "resolved"
        dispute.resolved_at = datetime.utcnow()
        dispute.resolved_by = resolved_by
        
        # Process resolution
        if resolution == "refund" and resolution_amount:
            await self.payment_service.process_refund(
                dispute.order_package_id,
                resolution_amount,
                f"Dispute resolution: {dispute.dispute_reason}"
            )
        elif resolution == "redelivery":
            await self.schedule_redelivery(dispute.order_package_id)
        elif resolution == "compensation":
            await self.process_compensation(dispute.order_package_id, resolution_amount)
        
        # Update dispute
        self.order_module.update_delivery_dispute(dispute)
        
        # Notify customer and driver
        await self.notify_dispute_resolution(dispute)
```

### 4. Enhanced Control Panel Features

#### 4.1 Emergency Dashboard

```javascript
// Emergency Dashboard Component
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
        alertElement.className = 'emergency-alert';
        alertElement.innerHTML = `
            <div class="alert-header">
                <span class="emergency-type ${emergency.type}">${emergency.type.toUpperCase()}</span>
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

#### 4.2 Dispute Management Interface

```javascript
// Dispute Management Component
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

## Implementation Timeline

### Week 1: Enhanced Cancellation System
- [ ] Database schema updates for cancellation tracking
- [ ] Cancellation validation business logic
- [ ] Automated refund processing
- [ ] Enhanced cancellation API endpoints
- [ ] Control panel cancellation management interface

### Week 2: Emergency Detection System
- [ ] Emergency event database schema
- [ ] Driver safety monitoring service
- [ ] Emergency detection algorithms
- [ ] Emergency response protocols
- [ ] Emergency dashboard in control panel

### Week 3: Delivery Verification System
- [ ] Delivery verification database schema
- [ ] Location validation service
- [ ] Customer confirmation system
- [ ] Photo proof integration
- [ ] Delivery verification API endpoints

### Week 4: Dispute Resolution System
- [ ] Dispute database schema
- [ ] Dispute creation and management
- [ ] Dispute resolution workflow
- [ ] Dispute management interface
- [ ] Integration with payment system

### Week 5: Testing and Integration
- [ ] Unit tests for all new services
- [ ] Integration tests for end-to-end workflows
- [ ] Load testing for emergency systems
- [ ] User acceptance testing
- [ ] Documentation updates

## Success Metrics

1. **Cancellation Processing Time**: < 2 minutes for automated cancellations
2. **Emergency Response Time**: < 5 minutes from detection to response
3. **Dispute Resolution Time**: < 24 hours for standard disputes
4. **Delivery Accuracy**: > 95% successful deliveries
5. **Customer Satisfaction**: > 4.5/5 rating for dispute resolution

## Risk Mitigation

1. **Database Performance**: Implement proper indexing and query optimization
2. **Real-time System Load**: Implement rate limiting and circuit breakers
3. **Payment Processing**: Implement retry mechanisms and fallback options
4. **Customer Communication**: Implement multiple notification channels
5. **Data Privacy**: Ensure compliance with data protection regulations 