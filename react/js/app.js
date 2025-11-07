// Main App Component
const App = () => {
  const [isLoggedIn, setIsLoggedIn] = React.useState(false);
  const [driverInfo, setDriverInfo] = React.useState(null);

  React.useEffect(() => {
    // Check for existing login info in localStorage
    const storedDriverInfo = localStorage.getItem('driverInfo');
    if (storedDriverInfo) {
      const parsedInfo = JSON.parse(storedDriverInfo);
      setDriverInfo(parsedInfo);
      setIsLoggedIn(true);
    }
  }, []);

  const handleLogin = (driverInfo) => {
    setDriverInfo(driverInfo);
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('driverInfo');
    setDriverInfo(null);
    setIsLoggedIn(false);
  };

  return (
    <div className="driver-app">
      {isLoggedIn ? (
        <Dashboard driverInfo={driverInfo} onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  );
};

// Render the app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
