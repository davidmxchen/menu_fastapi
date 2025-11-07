// API configuration
export const API_BASE_URL = 'http://localhost:8000'; // Change this to your server URL
export const WS_BASE_URL = 'ws://localhost:8000'; // Change this to your WebSocket URL

// Map configuration
export const DEFAULT_REGION = {
  latitude: 40.7536,
  longitude: -73.9832,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

// App configuration
export const APP_NAME = 'Driver App';
export const APP_VERSION = '1.0.0';

// Order status constants
export const ORDER_STATES = {
  PENDING: 'pending',
  ASSIGNED: 'assigned',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  PICKED_UP: 'picked_up',
  ON_DELIVERY: 'on_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  EMERGENCY: 'emergency',
};

// Driver status constants
export const DRIVER_STATES = {
  OFFLINE: 'offline',
  AVAILABLE: 'available',
  ON_PICKUP: 'on_pickup',
  ON_DELIVERY: 'on_delivery',
  BUSY: 'busy',
  EMERGENCY: 'emergency',
};

// Local storage keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  DRIVER_ID: 'driver_id',
  DRIVER_INFO: 'driver_info',
  ACTIVE_ORDERS: 'active_orders',
  DRIVER_STATUS: 'driver_status',
  REGION_ID: 'region_id',
};

// Notification types
export const NOTIFICATION_TYPES = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ERROR: 'error',
};

// Location tracking settings
export const LOCATION_TRACKING = {
  ACCURACY: 'high',
  DISTANCE_INTERVAL: 10, // meters
  TIME_INTERVAL: 5000, // milliseconds
};

// Emergency types
export const EMERGENCY_TYPES = {
  DRIVER_REPORTED: 'driver_reported',
  SYSTEM_DETECTED: 'system_detected',
  CUSTOMER_REPORTED: 'customer_reported',
};
