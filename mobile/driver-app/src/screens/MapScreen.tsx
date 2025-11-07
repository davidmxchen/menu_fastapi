import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { useAppContext } from '../contexts/AppContext';
import { DEFAULT_REGION, DRIVER_STATES } from '../config/constants';
import { GeoLocation, OrderPackage, MapRegion, DriverStatus } from '../types';

const { width, height } = Dimensions.get('window');

const MapScreen = () => {
  const navigation = useNavigation();
  const mapRef = useRef<MapView>(null);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [routes, setRoutes] = useState<{ [key: string]: GeoLocation[] }>({});
  const { 
    state, 
    connectWebSocket, 
    startLocationTracking,
    updateDriverStatus,
  } = useAppContext();
  
  const { 
    driverId, 
    driverInfo, 
    driverStatus, 
    currentLocation, 
    activeOrders, 
    isConnected 
  } = state;

  // Connect to WebSocket and start location tracking on mount
  useEffect(() => {
    const setupServices = async () => {
      if (driverId) {
        try {
          // Request location permissions
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert(
              'Permission Denied',
              'Location permission is required for this app to work properly.'
            );
            return;
          }
          
          // Connect to WebSocket
          if (!isConnected) {
            await connectWebSocket();
          }
          
          // Start location tracking
          await startLocationTracking();
        } catch (error) {
          console.error('Error setting up services:', error);
          Alert.alert('Error', 'Failed to initialize app services');
        }
      }
    };

    setupServices();
  }, [driverId, isConnected, connectWebSocket, startLocationTracking]);

  // Update map region when current location changes
  useEffect(() => {
    if (currentLocation) {
      const newRegion = {
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      
      setRegion(newRegion);
      
      // Animate map to new location
      mapRef.current?.animateToRegion(newRegion, 1000);
    }
  }, [currentLocation]);

  // Calculate routes when active orders change
  useEffect(() => {
    const calculateRoutes = async () => {
      if (!currentLocation || activeOrders.length === 0) {
        setRoutes({});
        return;
      }
      
      // In a real app, you would use a routing service like Google Directions API
      // For this example, we'll just create straight lines
      const newRoutes: { [key: string]: GeoLocation[] } = {};
      
      activeOrders.forEach(order => {
        const orderRoute: GeoLocation[] = [
          currentLocation,
          // If we're still going to pickup, route to pickup location
          // Otherwise route to delivery location
          order.package_status === 'accepted' || order.package_status === 'assigned'
            ? order.pickup_location
            : order.delivery_location
        ];
        
        newRoutes[order.order_package_id] = orderRoute;
      });
      
      setRoutes(newRoutes);
    };
    
    calculateRoutes();
  }, [currentLocation, activeOrders]);

  // Toggle driver status
  const toggleDriverStatus = async () => {
    try {
      const newStatus = driverStatus === DRIVER_STATES.AVAILABLE 
        ? DRIVER_STATES.OFFLINE 
        : DRIVER_STATES.AVAILABLE;
      
      await updateDriverStatus(newStatus as DriverStatus);
    } catch (error) {
      console.error('Error updating driver status:', error);
      Alert.alert('Error', 'Failed to update status');
    }
  };

  // Center map on current location
  const centerOnLocation = () => {
    if (currentLocation && mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: currentLocation.lat,
        longitude: currentLocation.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 500);
    }
  };

  // Navigate to order details
  const viewOrderDetails = (order: OrderPackage) => {
    navigation.navigate('OrderDetails' as never, { orderId: order.order_package_id } as never);
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'available':
        return '#4CD964';
      case 'on_pickup':
      case 'on_delivery':
        return '#007AFF';
      case 'busy':
        return '#FF9500';
      case 'offline':
        return '#8E8E93';
      case 'emergency':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={region}
        showsUserLocation={true}
        showsMyLocationButton={false}
        followsUserLocation={true}
        showsCompass={true}
        showsScale={true}
        showsTraffic={false}
      >
        {/* Driver marker */}
        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.lat,
              longitude: currentLocation.lng,
            }}
            title={driverInfo?.name || 'You'}
            description={`Status: ${driverStatus}`}
            pinColor="#007AFF"
          >
            <View style={[
              styles.driverMarker,
              { backgroundColor: getStatusColor(driverStatus) }
            ]}>
              <Ionicons name="car" size={16} color="#fff" />
            </View>
          </Marker>
        )}
        
        {/* Order markers */}
        {activeOrders.map(order => (
          <React.Fragment key={order.order_package_id}>
            {/* Pickup location marker */}
            {(order.package_status === 'accepted' || order.package_status === 'assigned') && (
              <Marker
                coordinate={{
                  latitude: order.pickup_location.lat,
                  longitude: order.pickup_location.lng,
                }}
                title="Pickup"
                description={order.pickup_address}
                pinColor="#FF9500"
                onPress={() => viewOrderDetails(order)}
              >
                <View style={styles.pickupMarker}>
                  <Ionicons name="restaurant" size={16} color="#fff" />
                </View>
              </Marker>
            )}
            
            {/* Delivery location marker */}
            <Marker
              coordinate={{
                latitude: order.delivery_location.lat,
                longitude: order.delivery_location.lng,
              }}
              title="Delivery"
              description={order.delivery_address}
              pinColor="#FF3B30"
              onPress={() => viewOrderDetails(order)}
            >
              <View style={styles.deliveryMarker}>
                <Ionicons name="location" size={16} color="#fff" />
              </View>
            </Marker>
            
            {/* Route polyline */}
            {routes[order.order_package_id] && (
              <Polyline
                coordinates={routes[order.order_package_id].map(loc => ({
                  latitude: loc.lat,
                  longitude: loc.lng,
                }))}
                strokeWidth={4}
                strokeColor="#007AFF"
                lineDashPattern={[1, 2]}
              />
            )}
          </React.Fragment>
        ))}
      </MapView>
      
      {/* Status bar */}
      <View style={styles.statusBar}>
        <View style={styles.statusInfo}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: getStatusColor(driverStatus) }
          ]} />
          <Text style={styles.statusText}>
            {driverStatus.charAt(0).toUpperCase() + driverStatus.slice(1).replace('_', ' ')}
          </Text>
        </View>
        
        <TouchableOpacity
          style={[
            styles.statusToggle,
            { backgroundColor: driverStatus === DRIVER_STATES.AVAILABLE ? '#FF3B30' : '#4CD964' }
          ]}
          onPress={toggleDriverStatus}
        >
          <Text style={styles.statusToggleText}>
            {driverStatus === DRIVER_STATES.AVAILABLE ? 'Go Offline' : 'Go Online'}
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Map controls */}
      <View style={styles.mapControls}>
        <TouchableOpacity style={styles.mapButton} onPress={centerOnLocation}>
          <Ionicons name="locate" size={24} color="#007AFF" />
        </TouchableOpacity>
      </View>
      
      {/* Active order card */}
      {activeOrders.length > 0 && (
        <View style={styles.orderCard}>
          <View style={styles.orderHeader}>
            <Text style={styles.orderTitle}>
              {activeOrders.length === 1 ? 'Current Order' : `${activeOrders.length} Active Orders`}
            </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Orders' as never)}
            >
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.orderInfo}>
            <View style={styles.orderAddressContainer}>
              <Ionicons name="location" size={20} color="#FF3B30" />
              <Text style={styles.orderAddress} numberOfLines={1}>
                {activeOrders[0].delivery_address}
              </Text>
            </View>
            
            <View style={styles.orderDetailsRow}>
              <View style={styles.orderDetail}>
                <Text style={styles.orderDetailLabel}>Status</Text>
                <Text style={styles.orderDetailValue}>
                  {activeOrders[0].package_status.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
              
              <View style={styles.orderDetail}>
                <Text style={styles.orderDetailLabel}>Order Total</Text>
                <Text style={styles.orderDetailValue}>
                  ${activeOrders[0].order_total.toFixed(2)}
                </Text>
              </View>
              
              <TouchableOpacity
                style={styles.viewButton}
                onPress={() => viewOrderDetails(activeOrders[0])}
              >
                <Text style={styles.viewButtonText}>View</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  map: {
    width,
    height,
  },
  statusBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  statusToggle: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statusToggleText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  mapControls: {
    position: 'absolute',
    right: 16,
    bottom: 200,
  },
  mapButton: {
    backgroundColor: '#fff',
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  driverMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  pickupMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF9500',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  deliveryMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  orderCard: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  viewAllText: {
    fontSize: 14,
    color: '#007AFF',
  },
  orderInfo: {
    
  },
  orderAddressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderAddress: {
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
    flex: 1,
  },
  orderDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderDetail: {
    
  },
  orderDetailLabel: {
    fontSize: 12,
    color: '#8E8E93',
    marginBottom: 4,
  },
  orderDetailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  viewButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  viewButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
});

export default MapScreen;
