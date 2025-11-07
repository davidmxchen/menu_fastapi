import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthState, DriverInfo } from '../types';
import { STORAGE_KEYS } from '../config/constants';
import apiService from '../services/api';
import { useAppContext } from './AppContext';

// Define action types
type AuthAction =
  | { type: 'LOGIN_REQUEST' }
  | { type: 'LOGIN_SUCCESS'; payload: { token: string; driver: DriverInfo } }
  | { type: 'LOGIN_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'RESTORE_TOKEN'; payload: string }
  | { type: 'RESTORE_DRIVER'; payload: DriverInfo };

// Define context type
interface AuthContextType {
  state: AuthState;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

// Initial state
const initialState: AuthState = {
  isAuthenticated: false,
  token: null,
  driver: null,
  loading: true,
  error: null,
};

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Reducer function
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'LOGIN_REQUEST':
      return {
        ...state,
        loading: true,
        error: null,
      };
    
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        isAuthenticated: true,
        token: action.payload.token,
        driver: action.payload.driver,
        loading: false,
        error: null,
      };
    
    case 'LOGIN_FAILURE':
      return {
        ...state,
        isAuthenticated: false,
        token: null,
        driver: null,
        loading: false,
        error: action.payload,
      };
    
    case 'LOGOUT':
      return {
        ...state,
        isAuthenticated: false,
        token: null,
        driver: null,
        loading: false,
        error: null,
      };
    
    case 'RESTORE_TOKEN':
      return {
        ...state,
        token: action.payload,
        loading: false,
      };
    
    case 'RESTORE_DRIVER':
      return {
        ...state,
        isAuthenticated: true,
        driver: action.payload,
        loading: false,
      };
    
    default:
      return state;
  }
}

// Provider component
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const { dispatch: appDispatch } = useAppContext();

  // Check for stored token on mount
  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const token = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
        if (token) {
          dispatch({ type: 'RESTORE_TOKEN', payload: token });
          
          // Restore driver info
          const driverInfoStr = await AsyncStorage.getItem(STORAGE_KEYS.DRIVER_INFO);
          if (driverInfoStr) {
            const driverInfo = JSON.parse(driverInfoStr);
            dispatch({ type: 'RESTORE_DRIVER', payload: driverInfo });
            
            // Set driver info in app context
            appDispatch({ type: 'SET_DRIVER_ID', payload: driverInfo.driver_id });
            appDispatch({ type: 'SET_DRIVER_INFO', payload: driverInfo });
            appDispatch({ type: 'SET_REGION_ID', payload: driverInfo.region_id });
          }
        } else {
          dispatch({ type: 'LOGOUT' });
        }
      } catch (error) {
        console.error('Error restoring authentication state:', error);
        dispatch({ type: 'LOGOUT' });
      }
    };

    bootstrapAsync();
  }, [appDispatch]);

  // Login function
  const login = async (phone: string, password: string): Promise<void> => {
    dispatch({ type: 'LOGIN_REQUEST' });
    
    try {
      const response = await apiService.login(phone, password);
      
      // Store token and driver info
      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, response.token);
      await AsyncStorage.setItem(STORAGE_KEYS.DRIVER_INFO, JSON.stringify(response.driver));
      await AsyncStorage.setItem(STORAGE_KEYS.DRIVER_ID, response.driver.driver_id);
      await AsyncStorage.setItem(STORAGE_KEYS.REGION_ID, response.driver.region_id);
      
      dispatch({ 
        type: 'LOGIN_SUCCESS', 
        payload: { 
          token: response.token, 
          driver: response.driver 
        } 
      });
      
      // Update app context
      appDispatch({ type: 'SET_DRIVER_ID', payload: response.driver.driver_id });
      appDispatch({ type: 'SET_DRIVER_INFO', payload: response.driver });
      appDispatch({ type: 'SET_REGION_ID', payload: response.driver.region_id });
    } catch (error) {
      console.error('Login error:', error);
      dispatch({ 
        type: 'LOGIN_FAILURE', 
        payload: error instanceof Error ? error.message : 'Login failed' 
      });
    }
  };

  // Logout function
  const logout = async (): Promise<void> => {
    try {
      await apiService.logout();
      
      // Clear storage
      await AsyncStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      await AsyncStorage.removeItem(STORAGE_KEYS.DRIVER_INFO);
      await AsyncStorage.removeItem(STORAGE_KEYS.DRIVER_ID);
      
      // Update state
      dispatch({ type: 'LOGOUT' });
      
      // Reset app context
      appDispatch({ type: 'RESET_STATE' });
    } catch (error) {
      console.error('Logout error:', error);
      // Still logout locally even if server request fails
      dispatch({ type: 'LOGOUT' });
      appDispatch({ type: 'RESET_STATE' });
    }
  };

  const contextValue: AuthContextType = {
    state,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for using the context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
