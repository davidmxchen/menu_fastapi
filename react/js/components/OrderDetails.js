const OrderDetails = ({ order, socket, driverInfo }) => {
  const [currentStep, setCurrentStep] = React.useState('heading_to_pickup');
  const [showPickupUi, setShowPickupUi] = React.useState(false);
  const [showDeliveryUi, setShowDeliveryUi] = React.useState(false);
  
  // Steps: heading_to_pickup -> arrived_at_pickup -> picked_up -> heading_to_delivery -> arrived_at_delivery -> delivered
  
  const updateOrderStatus = (status) => {
    const statusUpdate = {
      order_package_id: order.order_package_id,
      driver_id: driverInfo.driverId,
      region_id: driverInfo.regionId,
      status: status
    };
    
    // Send status update via WebSocket
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(statusUpdate));
    }
  };
  
  const handleArriveAtRestaurant = () => {
    setCurrentStep('arrived_at_pickup');
    setShowPickupUi(true);
    updateOrderStatus('ARRIVED_AT_PICKUP');
  };
  
  const handlePickupComplete = () => {
    setCurrentStep('picked_up');
    setShowPickupUi(false);
    
    // Send order_pickup event
    const pickupEvent = {
      type: 'order_pickup',
      order_package_id: order.order_package_id,
      driver_id: driverInfo.driverId,
      region_id: driverInfo.regionId
    };
    
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(pickupEvent));
    }
    
    // After a short delay, move to the heading to delivery step
    setTimeout(() => {
      setCurrentStep('heading_to_delivery');
    }, 1000);
  };
  
  const handleArriveAtDelivery = () => {
    setCurrentStep('arrived_at_delivery');
    setShowDeliveryUi(true);
    updateOrderStatus('ARRIVED_AT_DELIVERY');
  };
  
  const handleCompleteDelivery = () => {
    setCurrentStep('delivered');
    setShowDeliveryUi(false);
    
    // Send order_delivered event
    const deliveredEvent = {
      type: 'order_delivered',
      order_package_id: order.order_package_id,
      driver_id: driverInfo.driverId,
      region_id: driverInfo.regionId
    };
    
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(deliveredEvent));
    }
  };
  
  // Render different UI based on current step
  let actionButton = null;
  let statusText = '';
  
  switch (currentStep) {
    case 'heading_to_pickup':
      actionButton = (
        <button className="btn btn-primary action-btn" onClick={handleArriveAtRestaurant}>
          I've Arrived at Restaurant
        </button>
      );
      statusText = 'Heading to Restaurant';
      break;
    case 'arrived_at_pickup':
      statusText = 'At Restaurant';
      break;
    case 'picked_up':
      statusText = 'Order Picked Up';
      break;
    case 'heading_to_delivery':
      actionButton = (
        <button className="btn btn-primary action-btn" onClick={handleArriveAtDelivery}>
          I've Arrived at Customer
        </button>
      );
      statusText = 'Heading to Customer';
      break;
    case 'arrived_at_delivery':
      statusText = 'At Customer';
      break;
    case 'delivered':
      statusText = 'Order Delivered';
      break;
    default:
      statusText = 'Unknown Status';
  }
  
  return (
    <div className="order-details">
      <div className="mb-3 d-flex justify-content-between align-items-center">
        <h3 className="mb-0">Order #{order.order_package_id && order.order_package_id.substring(0, 6).toUpperCase()}</h3>
        <span className="badge bg-primary">{statusText}</span>
      </div>
      
      {/* Pickup Location */}
      <div className="location-card">
        <h5>Pickup Location</h5>
        <div className="address-line">
          <strong>Restaurant:</strong> {(order.business_info && order.business_info.name) || "Restaurant Name"}
        </div>
        <div className="address-line">
          <strong>Address:</strong> {(order.pickup_address && order.pickup_address.street) || "Restaurant Address"}
        </div>
        <div className="address-line">
          <strong>Phone:</strong> {(order.business_info && order.business_info.phone_number && order.business_info.phone_number[0]) || "Restaurant Phone"}
        </div>
      </div>
      
      {/* Delivery Location */}
      <div className="location-card">
        <h5>Delivery Location</h5>
        <div className="address-line">
          <strong>Customer:</strong> {(order.customer_info && order.customer_info.name) || "Customer Name"}
        </div>
        <div className="address-line">
          <strong>Address:</strong> {(order.delivery_address && order.delivery_address.street) || "Customer Address"}
        </div>
        <div className="address-line">
          <strong>Phone:</strong> {(order.customer_info && order.customer_info.phone) || "Customer Phone"}
        </div>
      </div>
      
      {/* Order Items Summary */}
      <div className="mt-3">
        <h5>Order Summary</h5>
        <div className="d-flex justify-content-between">
          <span>Total Items:</span>
          <span>{(order.order_info && order.order_info.total_item) || "N/A"}</span>
        </div>
        <div className="d-flex justify-content-between">
          <span>Order Total:</span>
          <span>${(order.order_info && order.order_info.total && order.order_info.total.toFixed(2)) || "N/A"}</span>
        </div>
      </div>
      
      {/* Map (placeholder) */}
      <div className="map-container">
        {/* In a real app, you would render an actual map here */}
        <div className="text-center py-5">Map would go here</div>
      </div>
      
      {/* Action Button */}
      {actionButton}
      
      {/* Pickup UI */}
      {showPickupUi && (
        <OrderPickup 
          order={order} 
          onPickupComplete={handlePickupComplete} 
        />
      )}
      
      {/* Delivery UI */}
      {showDeliveryUi && (
        <OrderDelivery 
          order={order} 
          onDeliveryComplete={handleCompleteDelivery} 
        />
      )}
    </div>
  );
};
