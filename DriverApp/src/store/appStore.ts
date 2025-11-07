import { create } from 'zustand';
import { AppState, Order, DriverStatus, Location, Notification, Emergency } from '../types';
import apiService from '../services/api';
import websocketService from '../services/websocket';
import locationService from '../services/location';

interface AppStore extends AppState {
  // Actions
  setDriverStatus: (status: DriverStatus) => Promise<void>;
  updateLocation: (location: Location) => Promise<void>;
  acceptOrder: (orderId: string) => Promise<boolean>;
  rejectOrder: (orderId: string, reason?: string) => Promise<boolean>;
  updateOrderStatus: (orderId: string, status: string) => Promise<boolean>;
  loadAvailableOrders: () => Promise<void>;
  loadOrderHistory: () => Promise<void>;
  reportEmergency: (emergency: Omit<Emergency, 'id' | 'timestamp' | 'status'>) => Promise<boolean>;
  resolveEmergency: () => Promise<void>;
  addNotification: (notification: Notification) => void;
  markNotificationAsRead: (notificationId: string) => void;
  clearNotifications: () => void;
  toggleOnlineStatus: () => Promise<void>;
  initializeWebSocket: (driverId: string) => void;
  startLocationTracking: () => Promise<void>;
  stopLocationTracking: () => void;
  reset: () => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  // Initial state
  currentOrder: null,
  availableOrders: [],
  orderHistory: [],
  driverStatus: 'offline',
  location: null,
  isOnline: false,
  notifications: [],
  emergencyMode: false,

  // Actions
  setDriverStatus: async (status: DriverStatus) => {
    const { location } = get();
    
    try {
      const response = await apiService.updateDriverStatus({
        status,
        location: location || undefined,
      });
      
      if (response.success) {
        set({ driverStatus: status });
        
        // Send WebSocket update
        websocketService.sendStatusUpdate(status);
        
        return;
      }
    } catch (error) {
      console.error('Error updating driver status:', error);
    }
  },

  updateLocation: async (location: Location) => {
    set({ location });
    
    try {
      await apiService.updateLocation({
        latitude: location.latitude,
        longitude: location.longitude,
        timestamp: location.timestamp || new Date().toISOString(),
      });
      
      // Send WebSocket location update
      websocketService.sendLocationUpdate(location.latitude, location.longitude);
    } catch (error) {
      console.error('Error updating location:', error);
    }
  },

  acceptOrder: async (orderId: string) => {
    try {
      const response = await apiService.acceptOrder(orderId);
      
      if (response.success) {
        // Move order from available to current
        const { availableOrders } = get();
        const order = availableOrders.find(o => o.id === orderId);
        
        if (order) {
          set({
            currentOrder: { ...order, status: 'accepted' },
            availableOrders: availableOrders.filter(o => o.id !== orderId),
            driverStatus: 'on_pickup',
          });
          
          // Send WebSocket update
          websocketService.sendOrderUpdate(orderId, 'accepted', get().location);
        }
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error accepting order:', error);
      return false;
    }
  },

  rejectOrder: async (orderId: string, reason?: string) => {
    try {
      const response = await apiService.rejectOrder(orderId, reason);
      
      if (response.success) {
        // Remove order from available orders
        const { availableOrders } = get();
        set({
          availableOrders: availableOrders.filter(o => o.id !== orderId),
        });
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error rejecting order:', error);
      return false;
    }
  },

  updateOrderStatus: async (orderId: string, status: string) => {
    try {
      const response = await apiService.updateOrderStatus({
        order_id: orderId,
        action: status as any,
        location: get().location,
      });
      
      if (response.success) {
        const { currentOrder } = get();
        
        if (currentOrder && currentOrder.id === orderId) {
          const updatedOrder = { ...currentOrder, status: status as any };
          set({ currentOrder: updatedOrder });
          
          // Update driver status based on order status
          if (status === 'picked_up') {
            set({ driverStatus: 'on_delivery' });
          } else if (status === 'delivered') {
            set({ 
              currentOrder: null, 
              driverStatus: 'available',
              orderHistory: [updatedOrder, ...get().orderHistory],
            });
          }
          
          // Send WebSocket update
          websocketService.sendOrderUpdate(orderId, status, get().location);
        }
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error updating order status:', error);
      return false;
    }
  },

  loadAvailableOrders: async () => {
    try {
      const response = await apiService.getAvailableOrders();
      
      if (response.success && response.data) {
        set({ availableOrders: response.data });
      }
    } catch (error) {
      console.error('Error loading available orders:', error);
    }
  },

  loadOrderHistory: async () => {
    try {
      const response = await apiService.getOrderHistory();
      
      if (response.success && response.data) {
        set({ orderHistory: response.data });
      }
    } catch (error) {
      console.error('Error loading order history:', error);
    }
  },

  reportEmergency: async (emergency: Omit<Emergency, 'id' | 'timestamp' | 'status'>) => {
    try {
      const response = await apiService.reportEmergency({
        type: emergency.type,
        description: emergency.description,
        location: emergency.location,
        order_id: emergency.order_id,
      });
      
      if (response.success) {
        set({ 
          emergencyMode: true,
          driverStatus: 'emergency',
        });
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error reporting emergency:', error);
      return false;
    }
  },

  resolveEmergency: async () => {
    set({ 
      emergencyMode: false,
      driverStatus: 'available',
    });
  },

  addNotification: (notification: Notification) => {
    const { notifications } = get();
    set({
      notifications: [notification, ...notifications].slice(0, 50), // Keep last 50 notifications
    });
  },

  markNotificationAsRead: (notificationId: string) => {
    const { notifications } = get();
    set({
      notifications: notifications.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ),
    });
    
    // Update on server
    apiService.markNotificationAsRead(notificationId);
  },

  clearNotifications: () => {
    set({ notifications: [] });
  },

  toggleOnlineStatus: async () => {
    const { isOnline, driverStatus } = get();
    const newStatus = isOnline ? 'offline' : 'available';
    
    await get().setDriverStatus(newStatus);
    set({ isOnline: !isOnline });
    
    if (!isOnline) {
      // Going online - start location tracking
      await get().startLocationTracking();
    } else {
      // Going offline - stop location tracking
      get().stopLocationTracking();
    }
  },

  initializeWebSocket: (driverId: string) => {
    try {
      websocketService.connect(driverId);
      console.log('WebSocket initialized for driver:', driverId);
    } catch (error) {
      console.error('Failed to initialize WebSocket:', error);
    }
  },

  startLocationTracking: async () => {
    try {
      await locationService.startTracking();
      
      // Add location callback to update store
      locationService.addLocationCallback((location) => {
        get().updateLocation(location);
      });
      
      console.log('Location tracking started');
    } catch (error) {
      console.error('Failed to start location tracking:', error);
    }
  },

  stopLocationTracking: () => {
    try {
      locationService.stopTracking();
      console.log('Location tracking stopped');
    } catch (error) {
      console.error('Failed to stop location tracking:', error);
    }
  },

  reset: () => {
    // Disconnect WebSocket and stop location tracking
    try {
      websocketService.disconnect();
      locationService.stopTracking();
    } catch (error) {
      console.error('Error during reset:', error);
    }
    
    set({
      currentOrder: null,
      availableOrders: [],
      orderHistory: [],
      driverStatus: 'offline',
      location: null,
      isOnline: false,
      notifications: [],
      emergencyMode: false,
    });
  },
}));
