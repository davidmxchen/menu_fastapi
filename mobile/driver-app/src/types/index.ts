// Location types
export interface GeoLocation {
  lat: number;
  lng: number;
}

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

// Driver types
export interface DriverInfo {
  driver_id: string;
  name: string;
  phone: string;
  region_id: string;
  car_info?: CarInfo;
  avatar?: string;
}

export interface CarInfo {
  vehicle_make: string;
  vehicle_color: string;
  plate_number: string;
}

export type DriverStatus = 'offline' | 'available' | 'on_pickup' | 'on_delivery' | 'busy' | 'emergency';

// Order types
export interface OrderPackage {
  order_package_id: string;
  unique_id: string;
  order_id: string;
  driver_id?: string;
  region_id: string;
  business_id: string;
  pickup_location: GeoLocation;
  pickup_address: string;
  delivery_location: GeoLocation;
  delivery_address: string;
  package_status: string;
  package_type: string;
  delivery_charge: number;
  order_total: number;
  customer_name: string;
  customer_phone: string;
  order_items: OrderItem[];
  emergency_reassignment?: boolean;
  previous_driver_id?: string;
  emergency_reason?: string;
}

export interface OrderItem {
  item_id: string;
  name: string;
  quantity: number;
  price: number;
  category?: string;
  options?: OrderItemOption[];
}

export interface OrderItemOption {
  name: string;
  value: string;
  price?: number;
}

// WebSocket message types
export interface WebSocketMessage {
  message_type: string;
  data?: any;
}

export interface OrderAssignmentMessage {
  message_type: 'order_assignment';
  data: OrderPackage;
}

export interface OrderUpdateMessage {
  message_type: 'order_update';
  data: {
    order_package_id: string;
    driver_id: string;
    region_id: string;
    business_id: string;
    driver_info?: DriverInfo;
    package_status: string;
    current_location?: GeoLocation;
    driver_status: string;
    source: string;
    event: string;
    timestamp: string;
  };
}

export interface EmergencyReassignmentMessage {
  message_type: 'emergency_reassignment';
  data: OrderPackage & {
    emergency_reassignment: boolean;
    previous_driver_id: string;
    emergency_reason: string;
  };
}

export interface EmergencyOrderRemovedMessage {
  message_type: 'emergency_order_removed';
  data: {
    order_package_id: string;
    message: string;
  };
}

// Navigation types
export type RootStackParamList = {
  Login: undefined;
  Main: undefined;
  OrderDetails: { orderId: string };
  OrderAssignment: { order: OrderPackage };
  Emergency: { orderId: string };
  Settings: undefined;
  Profile: undefined;
};

export type MainTabParamList = {
  Map: undefined;
  Orders: undefined;
  Earnings: undefined;
  Account: undefined;
};

// Notification types
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: Date;
  read: boolean;
}

// Authentication types
export interface AuthState {
  isAuthenticated: boolean;
  token: string | null;
  driver: DriverInfo | null;
  loading: boolean;
  error: string | null;
}

// App state types
export interface AppState {
  driverId: string | null;
  driverInfo: DriverInfo | null;
  driverStatus: DriverStatus;
  regionId: string | null;
  activeOrders: OrderPackage[];
  currentLocation: GeoLocation | null;
  notifications: Notification[];
  isConnected: boolean;
}
