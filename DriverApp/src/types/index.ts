// Driver App Type Definitions

export interface Driver {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: DriverStatus;
  location?: Location;
  vehicle_info?: VehicleInfo;
  earnings_today?: number;
  total_deliveries?: number;
}

export type DriverStatus = 
  | 'offline' 
  | 'available' 
  | 'on_pickup' 
  | 'on_delivery' 
  | 'emergency';

export interface Location {
  latitude: number;
  longitude: number;
  address?: string;
  timestamp?: string;
}

export interface VehicleInfo {
  type: 'car' | 'motorcycle' | 'bicycle' | 'scooter';
  license_plate?: string;
  model?: string;
  color?: string;
}

export interface Order {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  restaurant_id: string;
  restaurant_name: string;
  restaurant_address: string;
  delivery_address: string;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  pickup_location: Location;
  delivery_location: Location;
  estimated_pickup_time?: string;
  estimated_delivery_time?: string;
  special_instructions?: string;
  created_at: string;
  assigned_at?: string;
  picked_up_at?: string;
  delivered_at?: string;
}

export type OrderStatus = 
  | 'pending' 
  | 'assigned' 
  | 'accepted' 
  | 'rejected'
  | 'pickup_ready' 
  | 'picked_up' 
  | 'on_delivery' 
  | 'delivered' 
  | 'cancelled'
  | 'emergency';

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  special_requests?: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  driver: Driver | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
}

export interface AppState {
  currentOrder: Order | null;
  availableOrders: Order[];
  orderHistory: Order[];
  driverStatus: DriverStatus;
  location: Location | null;
  isOnline: boolean;
  notifications: Notification[];
  emergencyMode: boolean;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  actionable?: boolean;
  action?: NotificationAction;
}

export type NotificationType = 
  | 'order_assignment' 
  | 'order_update' 
  | 'emergency' 
  | 'system' 
  | 'earning';

export interface NotificationAction {
  type: 'accept_order' | 'view_order' | 'call_support' | 'navigate';
  payload?: any;
}

export interface Emergency {
  id: string;
  type: EmergencyType;
  description: string;
  location: Location;
  timestamp: string;
  status: 'reported' | 'acknowledged' | 'resolved';
  order_id?: string;
}

export type EmergencyType = 
  | 'accident' 
  | 'vehicle_breakdown' 
  | 'medical' 
  | 'safety_threat' 
  | 'other';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface WebSocketMessage {
  type: WebSocketMessageType;
  data: any;
  timestamp: string;
}

export type WebSocketMessageType = 
  | 'order_assigned' 
  | 'order_updated' 
  | 'order_cancelled'
  | 'status_update' 
  | 'location_request'
  | 'emergency_alert'
  | 'driver_status_changed'
  | 'system_notification';

export interface NavigationProps {
  navigation: any;
  route: any;
}

export interface MapRoute {
  coordinates: Location[];
  distance: number;
  duration: number;
  polyline: string;
}

export interface EarningsData {
  today: number;
  week: number;
  month: number;
  total_orders: number;
  total_distance: number;
  average_rating: number;
}

// API Request/Response types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  driver: Driver;
  expires_in: number;
}

export interface LocationUpdateRequest {
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface OrderActionRequest {
  order_id: string;
  action: 'accept' | 'reject' | 'pickup' | 'deliver';
  location?: Location;
  notes?: string;
}

export interface EmergencyReportRequest {
  type: EmergencyType;
  description: string;
  location: Location;
  order_id?: string;
}

export interface StatusUpdateRequest {
  status: DriverStatus;
  location?: Location;
}
