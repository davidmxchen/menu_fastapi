import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebSocketMessage, WebSocketMessageType } from '../types';

type WebSocketListener = (message: WebSocketMessage) => void;

class WebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 3000;
  private listeners: Map<WebSocketMessageType, WebSocketListener[]> = new Map();
  private isConnecting = false;
  private driverId: string | null = null;

  async connect(driverId: string): Promise<void> {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
      return;
    }

    this.isConnecting = true;
    this.driverId = driverId;

    try {
      const token = await AsyncStorage.getItem('auth_token');
      const wsUrl = `ws://10.0.2.2:8000/ws/driver_connection/${driverId}?token=${token}`;
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        this.notifyListeners('system_notification', {
          type: 'connection',
          message: 'Connected to server',
          timestamp: new Date().toISOString(),
        });
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        this.isConnecting = false;
        this.ws = null;
        
        if (event.code !== 1000) { // Not a normal closure
          this.attemptReconnect();
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.isConnecting = false;
      };

    } catch (error) {
      console.error('Error connecting to WebSocket:', error);
      this.isConnecting = false;
      this.attemptReconnect();
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      this.notifyListeners('system_notification', {
        type: 'connection_failed',
        message: 'Connection failed. Please check your internet connection.',
        timestamp: new Date().toISOString(),
      });
      return;
    }

    this.reconnectAttempts++;
    console.log(`Attempting to reconnect... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

    setTimeout(() => {
      if (this.driverId) {
        this.connect(this.driverId);
      }
    }, this.reconnectInterval * this.reconnectAttempts);
  }

  private handleMessage(message: WebSocketMessage): void {
    console.log('WebSocket message received:', message);
    this.notifyListeners(message.type, message.data);
  }

  private notifyListeners(type: WebSocketMessageType, data: any): void {
    const listeners = this.listeners.get(type) || [];
    listeners.forEach(listener => {
      try {
        listener({ type, data, timestamp: new Date().toISOString() });
      } catch (error) {
        console.error('Error in WebSocket listener:', error);
      }
    });
  }

  addListener(type: WebSocketMessageType, listener: WebSocketListener): void {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, []);
    }
    this.listeners.get(type)!.push(listener);
  }

  removeListener(type: WebSocketMessageType, listener: WebSocketListener): void {
    const listeners = this.listeners.get(type);
    if (listeners) {
      const index = listeners.indexOf(listener);
      if (index !== -1) {
        listeners.splice(index, 1);
      }
    }
  }

  send(message: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    } else {
      console.warn('WebSocket is not connected. Message not sent:', message);
    }
  }

  disconnect(): void {
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevent reconnection
    if (this.ws) {
      this.ws.close(1000, 'Manual disconnect');
      this.ws = null;
    }
    this.listeners.clear();
    this.driverId = null;
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  // Convenience methods for common message types
  sendLocationUpdate(latitude: number, longitude: number): void {
    this.send({
      type: 'location_update',
      data: {
        latitude,
        longitude,
        timestamp: new Date().toISOString(),
      },
    });
  }

  sendStatusUpdate(status: string): void {
    this.send({
      type: 'status_update',
      data: { status, timestamp: new Date().toISOString() },
    });
  }

  sendOrderUpdate(orderId: string, status: string, location?: any): void {
    this.send({
      type: 'order_update',
      data: {
        order_id: orderId,
        status,
        location,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

export default new WebSocketService();
