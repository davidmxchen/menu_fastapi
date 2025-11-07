import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ApiResponse,
  LoginRequest,
  LoginResponse,
  Driver,
  Order,
  LocationUpdateRequest,
  OrderActionRequest,
  EmergencyReportRequest,
  StatusUpdateRequest,
  EarningsData
} from '../types';

// Base API configuration
const API_BASE_URL = 'http://10.0.2.2:8000'; // Android emulator localhost
const API_TIMEOUT = 10000;

class ApiService {
  private baseURL: string;
  private timeout: number;

  constructor() {
    this.baseURL = API_BASE_URL;
    this.timeout = API_TIMEOUT;
  }

  private async getAuthToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('auth_token');
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }

  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const token = await this.getAuthToken();
    
    const config: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...config,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.message || `HTTP ${response.status}`,
        };
      }

      return {
        success: true,
        data,
      };
    } catch (error: any) {
      console.error('API Request failed:', error);
      return {
        success: false,
        error: error.message || 'Network request failed',
      };
    }
  }

  // Authentication
  async login(credentials: LoginRequest): Promise<ApiResponse<LoginResponse>> {
    return this.makeRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async logout(): Promise<ApiResponse> {
    const result = await this.makeRequest('/auth/logout', {
      method: 'POST',
    });
    
    // Clear local storage
    await AsyncStorage.multiRemove(['auth_token', 'driver_data']);
    
    return result;
  }

  async refreshToken(): Promise<ApiResponse<{ token: string }>> {
    return this.makeRequest<{ token: string }>('/auth/refresh', {
      method: 'POST',
    });
  }

  // Driver Profile
  async getDriverProfile(): Promise<ApiResponse<Driver>> {
    return this.makeRequest<Driver>('/driver/profile');
  }

  async updateDriverStatus(request: StatusUpdateRequest): Promise<ApiResponse> {
    return this.makeRequest('/driver/status', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  async updateLocation(request: LocationUpdateRequest): Promise<ApiResponse> {
    return this.makeRequest('/driver/location', {
      method: 'PUT',
      body: JSON.stringify(request),
    });
  }

  // Orders
  async getAvailableOrders(): Promise<ApiResponse<Order[]>> {
    return this.makeRequest<Order[]>('/orders/available');
  }

  async getCurrentOrder(): Promise<ApiResponse<Order>> {
    return this.makeRequest<Order>('/orders/current');
  }

  async getOrderHistory(page: number = 1, limit: number = 20): Promise<ApiResponse<Order[]>> {
    return this.makeRequest<Order[]>(`/orders/history?page=${page}&limit=${limit}`);
  }

  async acceptOrder(orderId: string): Promise<ApiResponse> {
    return this.makeRequest(`/orders/${orderId}/accept`, {
      method: 'POST',
    });
  }

  async rejectOrder(orderId: string, reason?: string): Promise<ApiResponse> {
    return this.makeRequest(`/orders/${orderId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async updateOrderStatus(request: OrderActionRequest): Promise<ApiResponse> {
    const { order_id, action, ...payload } = request;
    return this.makeRequest(`/orders/${order_id}/${action}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // Emergency
  async reportEmergency(request: EmergencyReportRequest): Promise<ApiResponse> {
    return this.makeRequest('/driver/emergency', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async resolveEmergency(emergencyId: string): Promise<ApiResponse> {
    return this.makeRequest(`/driver/emergency/${emergencyId}/resolve`, {
      method: 'POST',
    });
  }

  // Earnings
  async getEarnings(): Promise<ApiResponse<EarningsData>> {
    return this.makeRequest<EarningsData>('/driver/earnings');
  }

  // Notifications
  async getNotifications(): Promise<ApiResponse<Notification[]>> {
    return this.makeRequest<Notification[]>('/driver/notifications');
  }

  async markNotificationAsRead(notificationId: string): Promise<ApiResponse> {
    return this.makeRequest(`/driver/notifications/${notificationId}/read`, {
      method: 'POST',
    });
  }
}

export default new ApiService();
