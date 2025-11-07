import * as Location from 'expo-location';
import { GeoLocation } from '../types';
import { LOCATION_TRACKING } from '../config/constants';
import apiService from './api';

type LocationUpdateCallback = (location: GeoLocation) => void;

class LocationService {
  private watchId: Location.LocationSubscription | null = null;
  private lastLocation: GeoLocation | null = null;
  private callbacks: Set<LocationUpdateCallback> = new Set();
  private isTracking = false;
  private driverId: string | null = null;

  async requestPermissions(): Promise<boolean> {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        console.error('Location permission denied');
        return false;
      }
      
      // Also request background permissions for continuous tracking
      const backgroundStatus = await Location.requestBackgroundPermissionsAsync();
      if (backgroundStatus.status !== 'granted') {
        console.warn('Background location permission denied');
        // Continue anyway, as we can still track in foreground
      }
      
      return true;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  }

  async getCurrentLocation(): Promise<GeoLocation | null> {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      this.lastLocation = {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };
      
      return this.lastLocation;
    } catch (error) {
      console.error('Error getting current location:', error);
      return null;
    }
  }

  async startTracking(driverId: string): Promise<boolean> {
    if (this.isTracking) {
      return true;
    }

    this.driverId = driverId;
    const hasPermission = await this.requestPermissions();
    if (!hasPermission) {
      return false;
    }

    try {
      this.watchId = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: LOCATION_TRACKING.DISTANCE_INTERVAL,
          timeInterval: LOCATION_TRACKING.TIME_INTERVAL,
        },
        this.handleLocationUpdate
      );
      
      this.isTracking = true;
      return true;
    } catch (error) {
      console.error('Error starting location tracking:', error);
      return false;
    }
  }

  stopTracking(): void {
    if (this.watchId) {
      this.watchId.remove();
      this.watchId = null;
    }
    this.isTracking = false;
    this.driverId = null;
  }

  addLocationUpdateListener(callback: LocationUpdateCallback): () => void {
    this.callbacks.add(callback);
    
    // If we already have a location, call the callback immediately
    if (this.lastLocation) {
      try {
        callback(this.lastLocation);
      } catch (error) {
        console.error('Error in location update callback:', error);
      }
    }
    
    // Return unsubscribe function
    return () => {
      this.callbacks.delete(callback);
    };
  }

  private handleLocationUpdate = async (location: Location.LocationObject) => {
    const newLocation: GeoLocation = {
      lat: location.coords.latitude,
      lng: location.coords.longitude,
    };
    
    this.lastLocation = newLocation;
    
    // Notify all registered callbacks
    this.callbacks.forEach(callback => {
      try {
        callback(newLocation);
      } catch (error) {
        console.error('Error in location update callback:', error);
      }
    });
    
    // Send location update to server if we have a driver ID
    if (this.driverId) {
      try {
        await apiService.updateDriverLocation(this.driverId, newLocation);
      } catch (error) {
        console.error('Error sending location update to server:', error);
      }
    }
  };

  getLastLocation(): GeoLocation | null {
    return this.lastLocation;
  }

  isLocationTracking(): boolean {
    return this.isTracking;
  }
}

export const locationService = new LocationService();
export default locationService;
