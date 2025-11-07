import { API_BASE_URL } from '../config/constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../config/constants';
import { DriverInfo, GeoLocation, OrderPackage } from '../types';

class ApiService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  private async getHeaders(): Promise<HeadersInit> {
    const token = await AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  private async request<T>(
    endpoint: string,
    method: string = 'GET',
    data?: any
  ): Promise<T> {
    try {
      const headers = await this.getHeaders();
      const url = `${this.baseUrl}${endpoint}`;
      
      const config: RequestInit = {
        method,
        headers,
        ...(data ? { body: JSON.stringify(data) } : {}),
      };

      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `API Error: ${response.status}`);
      }
      
      // For DELETE requests that return no content
      if (response.status === 204) {
        return {} as T;
      }
      
      return await response.json() as T;
    } catch (error) {
      console.error(`API Request Error: ${endpoint}`, error);
      throw error;
    }
  }

  // Authentication
  async login(phone: string, password: string): Promise<{ token: string; driver: DriverInfo }> {
    return this.request('/auth/login', 'POST', { phone, password });
  }

  async logout(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    await AsyncStorage.removeItem(STORAGE_KEYS.DRIVER_ID);
    await AsyncStorage.removeItem(STORAGE_KEYS.DRIVER_INFO);
  }

  // Driver status
  async updateDriverStatus(driverId: string, status: string): Promise<void> {
    return this.request(`/driver/${driverId}/status`, 'PUT', { status });
  }

  // Driver location
  async updateDriverLocation(driverId: string, location: GeoLocation): Promise<void> {
    return this.request(`/driver/${driverId}/location`, 'PUT', { location });
  }

  // Order management
  async getCurrentOrder(driverId: string): Promise<OrderPackage | null> {
    return this.request(`/driver/current_order/${driverId}`);
  }

  async acceptOrder(orderData: {
    order_package_id: string;
    driver_id: string;
    region_id: string;
    business_id?: string;
    driver_info: any;
  }): Promise<void> {
    return this.request('/order/accept', 'POST', orderData);
  }

  async rejectOrder(orderData: {
    order_package_id: string;
    driver_id: string;
    region_id: string;
    driver_info: any;
  }): Promise<void> {
    return this.request('/order/reject', 'POST', orderData);
  }

  async updateOrderStatus(orderData: {
    order_package_id: string;
    driver_id: string;
    package_status: string;
    region_id: string;
    business_id?: string;
    current_location: GeoLocation;
    driver_info: any;
  }): Promise<void> {
    return this.request('/order/update', 'POST', orderData);
  }

  async reportEmergency(emergencyData: {
    order_package_id: string;
    driver_id: string;
    region_id: string;
    business_id?: string;
    emergency_type: string;
    emergency_reason: string;
    driver_status: string;
    package_status: string;
    driver_location: GeoLocation;
    driver_info: any;
  }): Promise<void> {
    return this.request('/driver/emergency', 'POST', emergencyData);
  }

  // Order history
  async getOrderHistory(driverId: string, page: number = 1, limit: number = 20): Promise<OrderPackage[]> {
    return this.request(`/driver/${driverId}/orders?page=${page}&limit=${limit}`);
  }

  // Earnings
  async getEarnings(driverId: string, startDate: string, endDate: string): Promise<any> {
    return this.request(`/driver/${driverId}/earnings?start_date=${startDate}&end_date=${endDate}`);
  }

  // Delete current order (when delivered or cancelled)
  async deleteCurrentOrder(driverId: string): Promise<void> {
    return this.request(`/driver/current_order/${driverId}`, 'DELETE');
  }
}

export const apiService = new ApiService(API_BASE_URL);
export default apiService;
