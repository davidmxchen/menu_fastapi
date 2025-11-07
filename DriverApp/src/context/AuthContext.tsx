import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

type AuthContextType = {
  isAuthenticated: boolean;
  isInDelivery: boolean;
  user: any | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  startDelivery: () => void;
  endDelivery: () => void;
};

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  isInDelivery: false,
  user: null,
  login: async () => false,
  logout: () => {},
  startDelivery: () => {},
  endDelivery: () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isInDelivery, setIsInDelivery] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Check if the user is already logged in
  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const userToken = await AsyncStorage.getItem('userToken');
        const userData = await AsyncStorage.getItem('userData');
        
        if (userToken && userData) {
          setUser(JSON.parse(userData));
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error('Failed to get auth status', error);
      } finally {
        setLoading(false);
      }
    };

    checkLoginStatus();
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // Replace with actual API call
      // const response = await api.login(email, password);
      
      // Mock successful login
      const mockUser = { id: '1', name: 'Driver Name', email };
      const mockToken = 'mock-jwt-token';
      
      await AsyncStorage.setItem('userToken', mockToken);
      await AsyncStorage.setItem('userData', JSON.stringify(mockUser));
      
      setUser(mockUser);
      setIsAuthenticated(true);
      return true;
    } catch (error) {
      console.error('Login failed', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('userData');
      setUser(null);
      setIsAuthenticated(false);
      setIsInDelivery(false);
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  const startDelivery = () => {
    setIsInDelivery(true);
  };

  const endDelivery = () => {
    setIsInDelivery(false);
  };

  return (
    <AuthContext.Provider 
      value={{ 
        isAuthenticated, 
        isInDelivery,
        user, 
        login, 
        logout,
        startDelivery,
        endDelivery
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};
