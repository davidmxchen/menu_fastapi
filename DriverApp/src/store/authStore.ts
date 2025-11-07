import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthState, Driver, LoginRequest } from '../types';
import apiService from '../services/api';

interface AuthStore extends AuthState {
  login: (credentials: LoginRequest) => Promise<boolean>;
  logout: () => Promise<void>;
  loadStoredAuth: () => Promise<void>;
  updateDriver: (driver: Partial<Driver>) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  isAuthenticated: false,
  driver: null,
  token: null,
  isLoading: false,
  error: null,

  login: async (credentials: LoginRequest) => {
    set({ isLoading: true, error: null });
    
    try {
      // Mock login - replace with actual API call later
      const mockDriver: Driver = {
        id: '123',
        name: 'John Driver',
        email: credentials.email,
        phone: '+1234567890',
        status: 'offline',
        earnings_today: 125.50,
        total_deliveries: 42,
      };
      
      const token = 'mock_token_123';
      
      // Store token and driver data
      await AsyncStorage.multiSet([
        ['auth_token', token],
        ['driver_data', JSON.stringify(mockDriver)],
      ]);
      
      set({
        isAuthenticated: true,
        driver: mockDriver,
        token,
        isLoading: false,
        error: null,
      });
      
      return true;
    } catch (error: any) {
      set({
        isLoading: false,
        error: error.message || 'Login failed',
      });
      return false;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear local state regardless of API response
      await AsyncStorage.multiRemove(['auth_token', 'driver_data']);
      set({
        isAuthenticated: false,
        driver: null,
        token: null,
        isLoading: false,
        error: null,
      });
    }
  },

  loadStoredAuth: async () => {
    set({ isLoading: true });
    
    try {
      const [token, driverData] = await AsyncStorage.multiGet([
        'auth_token',
        'driver_data',
      ]);
      
      if (token[1] && driverData[1]) {
        const driver = JSON.parse(driverData[1]);
        set({
          isAuthenticated: true,
          driver,
          token: token[1],
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Error loading stored auth:', error);
      set({ isLoading: false });
    }
  },

  updateDriver: (driverUpdate: Partial<Driver>) => {
    const { driver } = get();
    if (driver) {
      const updatedDriver = { ...driver, ...driverUpdate };
      set({ driver: updatedDriver });
      
      // Update stored data
      AsyncStorage.setItem('driver_data', JSON.stringify(updatedDriver));
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
