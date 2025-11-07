import { PermissionsAndroid, Platform } from 'react-native';
import { Location } from '../types';

type LocationCallback = (location: Location) => void;
type LocationErrorCallback = (error: string) => void;

class LocationService {
  private watchId: number | null = null;
  private isTracking = false;
  private callbacks: LocationCallback[] = [];
  private errorCallbacks: LocationErrorCallback[] = [];

  async requestLocationPermission(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
        ]);

        return (
          granted[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] === 
          PermissionsAndroid.RESULTS.GRANTED ||
          granted[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION] === 
          PermissionsAndroid.RESULTS.GRANTED
        );
      } catch (error) {
        console.error('Error requesting location permission:', error);
        return false;
      }
    }
    return true; // iOS handles permissions differently
  }

  async getCurrentLocation(): Promise<Location> {
    // Mock location for now - replace with actual geolocation when needed
    return Promise.resolve({
      latitude: 37.7749,
      longitude: -122.4194,
      timestamp: new Date().toISOString(),
    });
  }

  async startTracking(): Promise<void> {
    if (this.isTracking) {
      return;
    }

    const hasPermission = await this.requestLocationPermission();
    if (!hasPermission) {
      this.notifyError('Location permission denied');
      return;
    }

    // Mock location tracking - replace with actual geolocation when needed
    this.watchId = setInterval(() => {
      const location: Location = {
        latitude: 37.7749 + (Math.random() - 0.5) * 0.01,
        longitude: -122.4194 + (Math.random() - 0.5) * 0.01,
        timestamp: new Date().toISOString(),
      };
      this.notifyCallbacks(location);
    }, 5000) as any;

    this.isTracking = true;
    console.log('Location tracking started');
  }

  stopTracking(): void {
    if (this.watchId !== null) {
      clearInterval(this.watchId);
      this.watchId = null;
    }
    this.isTracking = false;
    console.log('Location tracking stopped');
  }

  addLocationCallback(callback: LocationCallback): void {
    this.callbacks.push(callback);
  }

  removeLocationCallback(callback: LocationCallback): void {
    const index = this.callbacks.indexOf(callback);
    if (index !== -1) {
      this.callbacks.splice(index, 1);
    }
  }

  addErrorCallback(callback: LocationErrorCallback): void {
    this.errorCallbacks.push(callback);
  }

  removeErrorCallback(callback: LocationErrorCallback): void {
    const index = this.errorCallbacks.indexOf(callback);
    if (index !== -1) {
      this.errorCallbacks.splice(index, 1);
    }
  }

  private notifyCallbacks(location: Location): void {
    this.callbacks.forEach(callback => {
      try {
        callback(location);
      } catch (error) {
        console.error('Error in location callback:', error);
      }
    });
  }

  private notifyError(error: string): void {
    this.errorCallbacks.forEach(callback => {
      try {
        callback(error);
      } catch (err) {
        console.error('Error in location error callback:', err);
      }
    });
  }

  isLocationTracking(): boolean {
    return this.isTracking;
  }

  // Utility method to calculate distance between two points
  calculateDistance(loc1: Location, loc2: Location): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(loc2.latitude - loc1.latitude);
    const dLon = this.toRadians(loc2.longitude - loc1.longitude);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(loc1.latitude)) * 
      Math.cos(this.toRadians(loc2.latitude)) * 
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;
    
    return distance; // Distance in kilometers
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Get address from coordinates (reverse geocoding)
  async reverseGeocode(latitude: number, longitude: number): Promise<string> {
    try {
      // This would typically use a geocoding service like Google Maps or Mapbox
      // For now, return coordinates as string
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }
  }
}

export default new LocationService();
