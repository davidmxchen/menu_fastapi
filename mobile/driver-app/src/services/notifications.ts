import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Notification } from '../types';
import { NOTIFICATION_TYPES } from '../config/constants';

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

class NotificationService {
  private notificationListeners: ((notification: Notification) => void)[] = [];
  
  constructor() {
    // Configure notification settings
    this.configureNotifications();
  }
  
  private async configureNotifications() {
    // Request permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.warn('Failed to get push token for push notification!');
      return;
    }
    
    // Set notification categories/actions
    await Notifications.setNotificationCategoryAsync('ORDER', [
      {
        identifier: 'accept',
        buttonTitle: 'Accept',
        options: {
          isDestructive: false,
          isAuthenticationRequired: false,
        },
      },
      {
        identifier: 'reject',
        buttonTitle: 'Reject',
        options: {
          isDestructive: true,
          isAuthenticationRequired: false,
        },
      },
    ]);
    
    await Notifications.setNotificationCategoryAsync('EMERGENCY', [
      {
        identifier: 'view',
        buttonTitle: 'View Details',
        options: {
          isDestructive: false,
          isAuthenticationRequired: false,
        },
      },
    ]);
  }
  
  async registerForPushNotifications(): Promise<string | null> {
    try {
      // Check if device is a physical device
      // const deviceType = await Device.getDeviceTypeAsync();
      // if (deviceType !== Device.DeviceType.PHONE) {
      //   console.warn('Must use physical device for Push Notifications');
      //   return null;
      // }
      
      // Get push token
      const token = await Notifications.getExpoPushTokenAsync({
        projectId: 'your-project-id', // Replace with your Expo project ID
      });
      
      // Configure for Android
      if (Platform.OS === 'android') {
        Notifications.setNotificationChannelAsync('default', {
          name: 'default',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#FF231F7C',
        });
      }
      
      return token.data;
    } catch (error) {
      console.error('Error getting push token:', error);
      return null;
    }
  }
  
  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: any,
    options?: {
      sound?: boolean;
      badge?: number;
      categoryId?: string;
    }
  ): Promise<string> {
    const notificationContent: Notifications.NotificationContentInput = {
      title,
      body,
      data: data || {},
      sound: options?.sound !== false,
      badge: options?.badge,
      categoryIdentifier: options?.categoryId,
    };
    
    const trigger: Notifications.NotificationTriggerInput = null; // Immediate notification
    
    const notificationId = await Notifications.scheduleNotificationAsync({
      content: notificationContent,
      trigger,
    });
    
    return notificationId;
  }
  
  async cancelNotification(notificationId: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
  
  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
  
  async getBadgeCount(): Promise<number> {
    return await Notifications.getBadgeCountAsync();
  }
  
  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  }
  
  addNotificationListener(listener: (notification: Notification) => void): () => void {
    this.notificationListeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.notificationListeners.indexOf(listener);
      if (index !== -1) {
        this.notificationListeners.splice(index, 1);
      }
    };
  }
  
  // Method to create in-app notification
  createInAppNotification(
    title: string,
    message: string,
    type: keyof typeof NOTIFICATION_TYPES = 'INFO'
  ): Notification {
    const notification: Notification = {
      id: Date.now().toString(),
      title,
      message,
      type: type as 'info' | 'success' | 'warning' | 'error',
      timestamp: new Date(),
      read: false,
    };
    
    // Notify all listeners
    this.notifyListeners(notification);
    
    return notification;
  }
  
  private notifyListeners(notification: Notification): void {
    this.notificationListeners.forEach(listener => {
      try {
        listener(notification);
      } catch (error) {
        console.error('Error in notification listener:', error);
      }
    });
  }
  
  // Setup response handler for push notifications
  setupNotificationResponseHandler(
    callback: (response: Notifications.NotificationResponse) => void
  ): () => void {
    const subscription = Notifications.addNotificationResponseReceivedListener(callback);
    
    // Return unsubscribe function
    return () => subscription.remove();
  }
}

export const notificationService = new NotificationService();
export default notificationService;
