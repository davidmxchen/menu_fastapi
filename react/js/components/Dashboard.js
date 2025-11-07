const Dashboard = ({ driverInfo, onLogout }) => {
  const [status, setStatus] = React.useState('offline');
  const [orders, setOrders] = React.useState([]);
  const [currentOrder, setCurrentOrder] = React.useState(null);
  const [socket, setSocket] = React.useState(null);
  const [earnings, setEarnings] = React.useState(0);
  const [deliveries, setDeliveries] = React.useState(0);
  const [location, setLocation] = React.useState(null);
  const [notification, setNotification] = React.useState(null);

  React.useEffect(() => {
    // Get current location
    if (navigator.geolocation) {
      navigator.geolocation.watchPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          console.error("Error getting location:", error);
        }
      );
    }

    // Connect to WebSocket for driver notifications
    const connectWebSocket = () => {
      const ws = new WebSocket(`ws://${window.location.host}/ws/driver_connection/${driverInfo.driverId}`);
      
      ws.onopen = () => {
        console.log('WebSocket connected');
        // Send initial status update when connected
        updateDriverStatus(status);
      };
      
      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data);
        
        if (data.type === 'order_assignment') {
          // Show notification for new order
          setNotification(data);
        } else if (data.type === 'status_update') {
          // Handle status update confirmation
          console.log('Status updated:', data.status);
        }
      };
      
      ws.onclose = () => {
        console.log('WebSocket disconnected');
        // Try to reconnect after a delay
        setTimeout(connectWebSocket, 3000);
      };
      
      setSocket(ws);
    };
    
    connectWebSocket();
    
    // Cleanup
    return () => {
      if (socket) {
        socket.close();
      }
    };
  }, [driverInfo.driverId]);

  // Update driver status
  const updateDriverStatus = (newStatus) => {
    if (!location) return;
    
    setStatus(newStatus);
    
    const statusData = {
      type: 'driver_status_update',
      region_id: driverInfo.regionId,
      driver_id: driverInfo.driverId,
      name: driverInfo.name,
      driver_location: {
        lat: location.lat,
        lng: location.lng
      },
      status: newStatus
    };
    
    // Send via WebSocket if connected
    if (socket && socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(statusData));
    }
    
    // Also send via REST API as a backup
    fetch('/driver_update', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(statusData)
    })
    .then(response => response.json())
    .then(data => console.log('Status updated:', data))
    .catch(error => console.error('Error updating status:', error));
  };

  // Handle accepting an order
  const handleAcceptOrder = () => {
    if (!notification) return;
    
    const response = {
      type: 'order_assignment',
      region_id: driverInfo.regionId,
      driver_id: driverInfo.driverId,
      order_package_id: notification.order_package_id,
      decision: 'accept'
    };
    
    socket.send(JSON.stringify(response));
    setCurrentOrder(notification);
    setNotification(null);
    setStatus('busy');
  };

  // Handle rejecting an order
  const handleRejectOrder = () => {
    if (!notification) return;
    
    const response = {
      type: 'order_assignment',
      region_id: driverInfo.regionId,
      driver_id: driverInfo.driverId,
      order_package_id: notification.order_package_id,
      decision: 'reject'
    };
    
    socket.send(JSON.stringify(response));
    setNotification(null);
  };

  return (
    <div className="dashboard">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Driver Dashboard</h2>
        <button className="btn btn-outline-secondary" onClick={onLogout}>Logout</button>
      </div>
      
      <div className="status-selector">
        <div className="mb-2">
          <strong>Driver Status:</strong> 
          <span className={`status ${status} ms-2`}>{status}</span>
        </div>
        <div className="btn-group w-100">
          <button 
            className={`btn ${status === 'available' ? 'btn-success' : 'btn-outline-success'}`}
            onClick={() => updateDriverStatus('available')}
          >
            Available
          </button>
          <button 
            className={`btn ${status === 'busy' ? 'btn-danger' : 'btn-outline-danger'}`}
            onClick={() => updateDriverStatus('busy')}
          >
            Busy
          </button>
          <button 
            className={`btn ${status === 'offline' ? 'btn-secondary' : 'btn-outline-secondary'}`}
            onClick={() => updateDriverStatus('offline')}
          >
            Offline
          </button>
        </div>
      </div>
      
      <div className="driver-stats">
        <div className="stat-card">
          <h3>${earnings.toFixed(2)}</h3>
          <p>Today's Earnings</p>
        </div>
        <div className="stat-card">
          <h3>{deliveries}</h3>
          <p>Deliveries</p>
        </div>
      </div>
      
      {notification && (
        <OrderNotification 
          order={notification} 
          onAccept={handleAcceptOrder} 
          onReject={handleRejectOrder} 
        />
      )}
      
      {currentOrder && <OrderDetails order={currentOrder} socket={socket} driverInfo={driverInfo} />}
      
      {!currentOrder && !notification && (
        <div className="text-center py-5">
          <h4>No active orders</h4>
          <p className="text-muted">New orders will appear here</p>
        </div>
      )}
    </div>
  );
};
