const Login = ({ onLogin }) => {
  const [driverId, setDriverId] = React.useState('');
  const [regionId, setRegionId] = React.useState('');
  const [name, setName] = React.useState('');
  const [error, setError] = React.useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!driverId || !regionId || !name) {
      setError('Please fill in all fields');
      return;
    }
    
    // Store driver information in localStorage for persistence
    const driverInfo = { driverId, regionId, name };
    localStorage.setItem('driverInfo', JSON.stringify(driverInfo));
    
    onLogin(driverInfo);
  };

  return (
    <div className="login-form">
      <h2>Driver Login</h2>
      {error && <div className="alert alert-danger">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="driverId" className="form-label">Driver ID</label>
          <input 
            type="text" 
            className="form-control" 
            id="driverId"
            value={driverId}
            onChange={(e) => setDriverId(e.target.value)}
            placeholder="Enter your driver ID"
          />
        </div>
        <div className="mb-3">
          <label htmlFor="regionId" className="form-label">Region ID</label>
          <input 
            type="text" 
            className="form-control" 
            id="regionId"
            value={regionId}
            onChange={(e) => setRegionId(e.target.value)}
            placeholder="Enter your region ID"
          />
        </div>
        <div className="mb-3">
          <label htmlFor="name" className="form-label">Driver Name</label>
          <input 
            type="text" 
            className="form-control" 
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
          />
        </div>
        <button type="submit" className="btn btn-primary w-100">Login</button>
      </form>
    </div>
  );
};
