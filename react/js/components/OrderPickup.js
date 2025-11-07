const OrderPickup = ({ order, onPickupComplete }) => {
  const [isOrderReady, setIsOrderReady] = React.useState(false);
  const [isVerified, setIsVerified] = React.useState(false);
  
  const handleVerifyOrder = () => {
    setIsVerified(true);
  };
  
  const handleReadyForPickup = () => {
    setIsOrderReady(true);
  };
  
  return (
    <div className="card mt-3">
      <div className="card-body">
        <h5 className="card-title">Pickup Checklist</h5>
        
        <div className="form-check my-3">
          <input 
            className="form-check-input" 
            type="checkbox" 
            id="orderVerified" 
            checked={isVerified}
            onChange={handleVerifyOrder}
          />
          <label className="form-check-label" htmlFor="orderVerified">
            I've verified the order contents with restaurant staff
          </label>
        </div>
        
        <div className="form-check my-3">
          <input 
            className="form-check-input" 
            type="checkbox" 
            id="orderReady" 
            checked={isOrderReady}
            onChange={handleReadyForPickup}
          />
          <label className="form-check-label" htmlFor="orderReady">
            I've received the order and it's ready for delivery
          </label>
        </div>
        
        {/* Order Items (for verification) */}
        <div className="card my-3">
          <div className="card-header">
            Order Items
          </div>
          <ul className="list-group list-group-flush">
            {(order.order_info && order.order_info.order_items && 
              order.order_info.order_items.map((item, index) => (
                <li key={index} className="list-group-item">
                  {(item.quantity || 1)}x {item.name || `Item ${index + 1}`}
                </li>
              ))) || (
                <li className="list-group-item">No items available</li>
              )}
          </ul>
        </div>
        
        <button 
          className="btn btn-success w-100" 
          disabled={!isVerified || !isOrderReady}
          onClick={onPickupComplete}
        >
          Complete Pickup
        </button>
      </div>
    </div>
  );
};
