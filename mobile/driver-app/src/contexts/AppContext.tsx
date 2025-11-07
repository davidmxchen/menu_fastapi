import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, DriverInfo, GeoLocation, Notification, OrderPackage, DriverStatus } from '../types';
import { STORAGE_KEYS, DRIVER_STATES } from '../config/constants';
import websocketService from '../services/websocket';
import locationService from '../services/location';
import apiService from '../services/api';

// Define action types
type AppAction =
  | { type: 'SET_DRIVER_ID'; payload: string }
  | { type: 'SET_DRIVER_INFO'; payload: DriverInfo }
  | { type: 'SET_DRIVER_STATUS'; payload: DriverStatus }
  | { type: 'SET_REGION_ID'; payload: string }
  | { type: 'SET_CURRENT_LOCATION'; payload: GeoLocation }
  | { type: 'ADD_ACTIVE_ORDER'; payload: OrderPackage }
  | { type: 'UPDATE_ACTIVE_ORDER'; payload: { orderId: string; updates: Partial<OrderPackage> } }
  | { type: 'REMOVE_ACTIVE_ORDER'; payload: string }
  | { type: 'SET_ACTIVE_ORDERS'; payload: OrderPackage[] }
  | { type: 'ADD_NOTIFICATION'; payload: Notification }
  | { type: 'MARK_NOTIFICATION_READ'; payload: string }
  | { type: 'REMOVE_NOTIFICATION'; payload: string }
  | { type: 'CLEAR_NOTIFICATIONS'; payload?: undefined }
  | { type: 'SET_CONNECTION_STATUS'; payload: boolean }
  | { type: 'RESET_STATE'; payload?: undefined };

// Define context type
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  connectWebSocket: () => Promise<boolean>;
  disconnectWebSocket: () => void;
  startLocationTracking: () => Promise<boolean>;
  stopLocationTracking: () => void;
  updateDriverStatus: (status: DriverStatus) => Promise<void>;
  acceptOrder: (order: OrderPackage) => Promise<void>;
  rejectOrder: (order: OrderPackage) => Promise<void>;
  updateOrderStatus: (orderId: string, status: string) => Promise<void>;
  reportEmergency: (orderId: string, reason: string) => Promise<void>;
  fetchCurrentOrder: () => Promise<void>;
}

// Initial state
const initialState: AppState = {
  driverId: null,
  driverInfo: null,
  driverStatus: DRIVER_STATES.OFFLINE as DriverStatus,
  regionId: null,
  activeOrders: [],
  currentLocation: null,
  notifications: [],
  isConnected: false,
};

// Create context
const AppContext = createContext<AppContextType | undefined>(undefined);

// Reducer function
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_DRIVER_ID':
      return { ...state, driverId: action.payload };
    
    case 'SET_DRIVER_INFO':
      return { ...state, driverInfo: action.payload };
    
    case 'SET_DRIVER_STATUS':
      return { ...state, driverStatus: action.payload };
    
    case 'SET_REGION_ID':
      return { ...state, regionId: action.payload };
    
    case 'SET_CURRENT_LOCATION':
      return { ...state, currentLocation: action.payload };
    
    case 'ADD_ACTIVE_ORDER':
      return { 
        ...state, 
        activeOrders: [...state.activeOrders, action.payload] 
      };
    
    case 'UPDATE_ACTIVE_ORDER':
      return {
        ...state,
        activeOrders: state.activeOrders.map(order => 
          order.order_package_id === action.payload.orderId 
            ? { ...order, ...action.payload.updates } 
            : order
        )
      };
    
    case 'REMOVE_ACTIVE_ORDER':
      return {
        ...state,
        activeOrders: state.activeOrders.filter(
          order => order.order_package_id !== action.payload
        )
      };
    
    case 'SET_ACTIVE_ORDERS':
      return { ...state, activeOrders: action.payload };
    
    case 'ADD_NOTIFICATION':
      return {
        ...state,
        notifications: [action.payload, ...state.notifications]
      };
    
    case 'MARK_NOTIFICATION_READ':
      return {
        ...state,
        notifications: state.notifications.map(notification =>
          notification.id === action.payload
            ? { ...notification, read: true }
            : notification
        )
      };
    
    case 'REMOVE_NOTIFICATION':
      return {
        ...state,
        notifications: state.notifications.filter(
          notification => notification.id !== action.payload
        )
      };
    
    case 'CLEAR_NOTIFICATIONS':
      return { ...state, notifications: [] };
    
    case 'SET_CONNECTION_STATUS':
      return { ...state, isConnected: action.payload };
    
    case 'RESET_STATE':
      return initialState;
    
    default:
      return state;
  }
}

// Provider component
interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load persisted data on mount
  useEffect(() => {
    const loadPersistedData = async () => {
      try {
        const [driverId, driverInfo, driverStatus, regionId, activeOrders] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.DRIVER_ID),
          AsyncStorage.getItem(STORAGE_KEYS.DRIVER_INFO),
          AsyncStorage.getItem(STORAGE_KEYS.DRIVER_STATUS),
          AsyncStorage.getItem(STORAGE_KEYS.REGION_ID),
          AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_ORDERS),
        ]);

        if (driverId) dispatch({ type: 'SET_DRIVER_ID', payload: driverId });
        if (driverInfo) dispatch({ type: 'SET_DRIVER_INFO', payload: JSON.parse(driverInfo) });
        if (driverStatus) dispatch({ type: 'SET_DRIVER_STATUS', payload: driverStatus as DriverStatus });
        if (regionId) dispatch({ type: 'SET_REGION_ID', payload: regionId });
        if (activeOrders) dispatch({ type: 'SET_ACTIVE_ORDERS', payload: JSON.parse(activeOrders) });
      } catch (error) {
        console.error('Error loading persisted data:', error);
      }
    };

    loadPersistedData();
  }, []);

  // Persist state changes
  useEffect(() => {
    const persistData = async () => {
      try {
        if (state.driverId) {
          await AsyncStorage.setItem(STORAGE_KEYS.DRIVER_ID, state.driverId);
        }
        
        if (state.driverInfo) {
          await AsyncStorage.setItem(STORAGE_KEYS.DRIVER_INFO, JSON.stringify(state.driverInfo));
        }
        
        if (state.driverStatus) {
          await AsyncStorage.setItem(STORAGE_KEYS.DRIVER_STATUS, state.driverStatus);
        }
        
        if (state.regionId) {
          await AsyncStorage.setItem(STORAGE_KEYS.REGION_ID, state.regionId);
        }
        
        await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_ORDERS, JSON.stringify(state.activeOrders));
      } catch (error) {
        console.error('Error persisting data:', error);
      }
    };

    persistData();
  }, [state.driverId, state.driverInfo, state.driverStatus, state.regionId, state.activeOrders]);

  // WebSocket connection management
  const connectWebSocket = async (): Promise<boolean> => {
    if (!state.driverId) {
      console.error('Cannot connect WebSocket: No driver ID');
      return false;
    }

    try {
      const connected = await websocketService.connect(state.driverId);
      dispatch({ type: 'SET_CONNECTION_STATUS', payload: connected });
      
      if (connected) {
        setupWebSocketListeners();
      }
      
      return connected;
    } catch (error) {
      console.error('Error connecting to WebSocket:', error);
      dispatch({ type: 'SET_CONNECTION_STATUS', payload: false });
      return false;
    }
  };

  const disconnectWebSocket = () => {
    websocketService.disconnect();
    dispatch({ type: 'SET_CONNECTION_STATUS', payload: false });
  };

  const setupWebSocketListeners = () => {
    // Order assignment handler
    websocketService.subscribe('order_assignment', (message) => {
      const order = message.data;
      dispatch({ type: 'ADD_ACTIVE_ORDER', payload: order });
      
      // Add notification
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: `order_assignment_${order.order_package_id}`,
          title: 'New Order Assignment',
          message: `You have a new order to ${order.delivery_address}`,
          type: 'info',
          timestamp: new Date(),
          read: false,
        },
      });
    });

    // Order update handler
    websocketService.subscribe('order_update', (message) => {
      const update = message.data;
      
      if (update && update.order_package_id) {
        dispatch({
          type: 'UPDATE_ACTIVE_ORDER',
          payload: {
            orderId: update.order_package_id,
            updates: {
              package_status: update.package_status,
            },
          },
        });
      }
    });

    // Emergency reassignment handler
    websocketService.subscribe('emergency_reassignment', (message) => {
      const order = message.data;
      dispatch({ type: 'ADD_ACTIVE_ORDER', payload: order });
      
      // Add notification
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: `emergency_${order.order_package_id}`,
          title: 'Emergency Reassignment',
          message: `Emergency order reassigned to you: ${order.emergency_reason}`,
          type: 'warning',
          timestamp: new Date(),
          read: false,
        },
      });
    });

    // Emergency order removed handler
    websocketService.subscribe('emergency_order_removed', (message) => {
      const { order_package_id } = message.data;
      dispatch({ type: 'REMOVE_ACTIVE_ORDER', payload: order_package_id });
      
      // Add notification
      dispatch({
        type: 'ADD_NOTIFICATION',
        payload: {
          id: `emergency_removed_${order_package_id}`,
          title: 'Order Reassigned',
          message: 'Your order has been reassigned due to emergency',
          type: 'info',
          timestamp: new Date(),
          read: false,
        },
      });
    });
  };

  // Location tracking
  const startLocationTracking = async (): Promise<boolean> => {
    if (!state.driverId) {
      console.error('Cannot start location tracking: No driver ID');
      return false;
    }

    try {
      const success = await locationService.startTracking(state.driverId);
      
      if (success) {
        locationService.addLocationUpdateListener((location) => {
          dispatch({ type: 'SET_CURRENT_LOCATION', payload: location });
        });
      }
      
      return success;
    } catch (error) {
      console.error('Error starting location tracking:', error);
      return false;
    }
  };

  const stopLocationTracking = () => {
    locationService.stopTracking();
  };

  // Driver status management
  const updateDriverStatus = async (status: DriverStatus): Promise<void> => {
    if (!state.driverId) {
      throw new Error('Cannot update status: No driver ID');
    }

    try {
      await apiService.updateDriverStatus(state.driverId, status);
      dispatch({ type: 'SET_DRIVER_STATUS', payload: status });
      
      // Send status update via WebSocket
      if (websocketService.isConnected()) {
        websocketService.send({
          message_type: 'driver_status_update',
          driver_status: status,
          order_package_id: null,
          region_id: state.regionId,
          driver_id: state.driverId,
          driver_location: state.currentLocation,
          driver_info: state.driverInfo,
        });
      }
    } catch (error) {
      console.error('Error updating driver status:', error);
      throw error;
    }
  };

  // Order management
  const acceptOrder = async (order: OrderPackage): Promise<void> => {
    if (!state.driverId || !state.driverInfo || !state.regionId) {
      throw new Error('Missing required driver information');
    }

    try {
      const acceptanceData = {
        order_package_id: order.order_package_id,
        decision: 'accept',
        region_id: state.regionId,
        driver_id: state.driverId,
        business_id: order.business_id,
        driver_info: state.driverInfo,
      };

      // Send via WebSocket
      if (websocketService.isConnected()) {
        websocketService.send({
          message_type: 'new_order',
          data: acceptanceData,
        });
      }

      // Update local state
      dispatch({
        type: 'UPDATE_ACTIVE_ORDER',
        payload: {
          orderId: order.order_package_id,
          updates: { package_status: 'accepted' },
        },
      });

      // Update driver status if this is the first active order
      if (state.activeOrders.length === 0) {
        await updateDriverStatus(DRIVER_STATES.ON_PICKUP as DriverStatus);
      }
    } catch (error) {
      console.error('Error accepting order:', error);
      throw error;
    }
  };

  const rejectOrder = async (order: OrderPackage): Promise<void> => {
    if (!state.driverId || !state.driverInfo || !state.regionId) {
      throw new Error('Missing required driver information');
    }

    try {
      const rejectData = {
        order_package_id: order.order_package_id,
        decision: 'reject',
        region_id: state.regionId,
        driver_id: state.driverId,
        driver_info: state.driverInfo,
      };

      // Send via WebSocket
      if (websocketService.isConnected()) {
        websocketService.send({
          message_type: 'new_order',
          data: rejectData,
        });
      }

      // Remove from active orders
      dispatch({
        type: 'REMOVE_ACTIVE_ORDER',
        payload: order.order_package_id,
      });
    } catch (error) {
      console.error('Error rejecting order:', error);
      throw error;
    }
  };

  const updateOrderStatus = async (orderId: string, status: string): Promise<void> => {
    if (!state.driverId || !state.driverInfo || !state.regionId || !state.currentLocation) {
      throw new Error('Missing required driver information');
    }

    const order = state.activeOrders.find(o => o.order_package_id === orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found in active orders`);
    }

    try {
      const updateData = {
        order_package_id: orderId,
        driver_id: state.driverId,
        package_status: status,
        region_id: state.regionId,
        business_id: order.business_id,
        current_location: state.currentLocation,
        driver_info: state.driverInfo,
      };

      // Send via WebSocket
      if (websocketService.isConnected()) {
        websocketService.send({
          message_type: 'order_update',
          data: updateData,
        });
      }

      // Update local state
      dispatch({
        type: 'UPDATE_ACTIVE_ORDER',
        payload: {
          orderId,
          updates: { package_status: status },
        },
      });

      // Update driver status based on order status
      let driverStatus: DriverStatus = state.driverStatus;
      switch (status.toLowerCase()) {
        case 'picked_up':
          driverStatus = DRIVER_STATES.ON_DELIVERY as DriverStatus;
          break;
        case 'delivered':
          // If this was the only order, go back to available
          if (state.activeOrders.length === 1) {
            driverStatus = DRIVER_STATES.AVAILABLE as DriverStatus;
          }
          // Remove the order from active orders
          dispatch({
            type: 'REMOVE_ACTIVE_ORDER',
            payload: orderId,
          });
          // Delete from server
          await apiService.deleteCurrentOrder(state.driverId);
          break;
      }

      // Update driver status if changed
      if (driverStatus !== state.driverStatus) {
        await updateDriverStatus(driverStatus);
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  };

  const reportEmergency = async (orderId: string, reason: string): Promise<void> => {
    if (!state.driverId || !state.driverInfo || !state.regionId || !state.currentLocation) {
      throw new Error('Missing required driver information');
    }

    const order = state.activeOrders.find(o => o.order_package_id === orderId);
    if (!order) {
      throw new Error(`Order ${orderId} not found in active orders`);
    }

    try {
      const emergencyData = {
        order_package_id: orderId,
        driver_id: state.driverId,
        region_id: state.regionId,
        business_id: order.business_id,
        emergency_type: 'driver_reported',
        emergency_reason: reason,
        driver_status: DRIVER_STATES.EMERGENCY,
        package_status: 'emergency',
        driver_location: state.currentLocation,
        driver_info: state.driverInfo,
      };

      // Send via WebSocket
      if (websocketService.isConnected()) {
        websocketService.send({
          message_type: 'driver_emergency',
          data: emergencyData,
        });
      }

      // Update local state
      dispatch({
        type: 'UPDATE_ACTIVE_ORDER',
        payload: {
          orderId,
          updates: { package_status: 'emergency' },
        },
      });

      // Update driver status
      await updateDriverStatus(DRIVER_STATES.EMERGENCY as DriverStatus);
    } catch (error) {
      console.error('Error reporting emergency:', error);
      throw error;
    }
  };

  const fetchCurrentOrder = async (): Promise<void> => {
    if (!state.driverId) {
      throw new Error('Cannot fetch current order: No driver ID');
    }

    try {
      const order = await apiService.getCurrentOrder(state.driverId);
      if (order) {
        dispatch({ type: 'SET_ACTIVE_ORDERS', payload: [order] });
      }
    } catch (error) {
      console.error('Error fetching current order:', error);
      throw error;
    }
  };

  const contextValue: AppContextType = {
    state,
    dispatch,
    connectWebSocket,
    disconnectWebSocket,
    startLocationTracking,
    stopLocationTracking,
    updateDriverStatus,
    acceptOrder,
    rejectOrder,
    updateOrderStatus,
    reportEmergency,
    fetchCurrentOrder,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

// Custom hook for using the context
export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

export default AppContext;
