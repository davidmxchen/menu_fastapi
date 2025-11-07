const OrderDelivery = ({ order, onDeliveryComplete }) => {
  const [deliveryMethod, setDeliveryMethod] = React.useState('handToCustomer');
  const [isPhotoTaken, setIsPhotoTaken] = React.useState(false);
  const [additionalInstructions, setAdditionalInstructions] = React.useState('');
  
  React.useEffect(() => {
    // Get delivery instructions from order if available
    if (order.customer_info && order.customer_info.delivery_instructions) {
      setAdditionalInstructions(order.customer_info.delivery_instructions);
    }
  }, [order]);
  
  const handleTakePhoto = () => {
    // In a real app, this would open the camera
    setIsPhotoTaken(true);
  };
  
  return (
    <div className="card mt-3">
      <div className="card-body">
        <h5 className="card-title">Delivery Options</h5>
        
        <div className="form-check my-3">
          <input 
            className="form-check-input" 
            type="radio" 
            name="deliveryMethod" 
            id="handToCustomer" 
            value="handToCustomer"
            checked={deliveryMethod === 'handToCustomer'}
            onChange={() => setDeliveryMethod('handToCustomer')}
          />
          <label className="form-check-label" htmlFor="handToCustomer">
            Hand to customer
          </label>
        </div>
        
        <div className="form-check my-3">
          <input 
            className="form-check-input" 
            type="radio" 
            name="deliveryMethod" 
            id="leaveAtDoor" 
            value="leaveAtDoor"
            checked={deliveryMethod === 'leaveAtDoor'}
            onChange={() => setDeliveryMethod('leaveAtDoor')}
          />
          <label className="form-check-label" htmlFor="leaveAtDoor">
            Leave at door
          </label>
        </div>
        
        {/* Additional Instructions */}
        {additionalInstructions && (
          <div className="alert alert-info my-3">
            <strong>Delivery Instructions:</strong><br />
            {additionalInstructions}
          </div>
        )}
        
        {/* Photo proof for leave at door */}
        {deliveryMethod === 'leaveAtDoor' && (
          <div className="my-3">
            <button 
              className={`btn ${isPhotoTaken ? 'btn-success' : 'btn-outline-primary'} w-100`}
              onClick={handleTakePhoto}
            >
              {isPhotoTaken ? '✓ Photo Taken' : 'Take Photo of Delivery'}
            </button>
            {isPhotoTaken && (
              <div className="text-center mt-2">
                <small className="text-muted">Photo saved as proof of delivery</small>
              </div>
            )}
          </div>
        )}
        
        <button 
          className="btn btn-success w-100 mt-3"
          disabled={(deliveryMethod === 'leaveAtDoor' && !isPhotoTaken)}
          onClick={onDeliveryComplete}
        >
          Complete Delivery
        </button>
      </div>
    </div>
  );
};
