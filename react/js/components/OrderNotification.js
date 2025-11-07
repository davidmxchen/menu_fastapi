const OrderNotification = ({ order, onAccept, onReject }) => {
  const [timeLeft, setTimeLeft] = React.useState(30);
  
  React.useEffect(() => {
    // Countdown timer for accepting/rejecting order
    const timer = setInterval(() => {
      setTimeLeft(prevTime => {
        if (prevTime <= 1) {
          clearInterval(timer);
          onReject(); // Auto-reject if timer expires
          return 0;
        }
        return prevTime - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  // Calculate estimated payout
  const estimatedPayout = order.delivery_fee || 8.50; // Default if not provided
  
  // Calculate estimated distance
  const estimatedDistance = order.distance_miles || 2.3; // Default if not provided
  
  return (
    <div className="notification">
      <div className="notification-header">
        <h3>New Delivery Request</h3>
        <span className="badge bg-warning">{timeLeft}s</span>
      </div>
      
      <div className="mb-3">
        <strong>Pickup:</strong> {(order.pickup_address && order.pickup_address.street) || "Restaurant Address"}
      </div>
      
      <div className="mb-3">
        <strong>Dropoff:</strong> {(order.delivery_address && order.delivery_address.street) || "Customer Address"}
      </div>
      
      <div className="d-flex justify-content-between mb-3">
        <div>
          <strong>${estimatedPayout.toFixed(2)}</strong>
          <div className="text-muted">Estimated payout</div>
        </div>
        <div>
          <strong>{estimatedDistance.toFixed(1)} mi</strong>
          <div className="text-muted">Total distance</div>
        </div>
      </div>
      
      <div className="notification-actions">
        <button className="btn btn-success w-50" onClick={onAccept}>Accept</button>
        <button className="btn btn-outline-danger w-50" onClick={onReject}>Decline</button>
      </div>
    </div>
  );
};
