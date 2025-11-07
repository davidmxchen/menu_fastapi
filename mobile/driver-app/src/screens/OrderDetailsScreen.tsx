import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useAppContext } from '../contexts/AppContext';
import { RootStackParamList, OrderPackage, GeoLocation } from '../types';
import { ORDER_STATES } from '../config/constants';

type OrderDetailsRouteProp = RouteProp<RootStackParamList, 'OrderDetails'>;

const OrderDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<OrderDetailsRouteProp>();
  const { orderId } = route.params;
  const [loading, setLoading] = useState(false);
  const [route1, setRoute] = useState<GeoLocation[]>([]);
  
  const { state, updateOrderStatus, reportEmergency } = useAppContext();
  const { activeOrders, currentLocation } = state;
  
  const order = activeOrders.find(o => o.order_package_id === orderId);

  useEffect(() => {
    if (!order || !currentLocation) return;
    
    // In a real app, you would fetch a route from a routing service
    // For this example, we'll just create a straight line
    const destination = order.package_status === 'picked_up' 
      ? order.delivery_location 
      : order.pickup_location;
    
    setRoute([currentLocation, destination]);
  }, [order, currentLocation]);

  if (!order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Loading order details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleStatusUpdate = async (newStatus: string) => {
    setLoading(true);
    try {
      await updateOrderStatus(order.order_package_id, newStatus);
      
      if (newStatus === 'delivered') {
        // Navigate back to map after delivery
        navigation.goBack();
      }
    } catch (error) {
      console.error('Error updating order status:', error);
      Alert.alert('Error', 'Failed to update order status');
    } finally {
      setLoading(false);
    }
  };

  const handleEmergency = () => {
    Alert.alert(
      'Report Emergency',
      'Are you having an emergency with this order?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Report Emergency', 
          style: 'destructive',
          onPress: () => navigation.navigate('Emergency' as never, { orderId: order.order_package_id } as never)
        }
      ]
    );
  };

  const openNavigation = (destination: GeoLocation) => {
    const url = Platform.select({
      ios: `maps:0,0?q=${destination.lat},${destination.lng}`,
      android: `geo:0,0?q=${destination.lat},${destination.lng}`,
    });
    
    if (url) {
      Linking.openURL(url).catch(err => {
        console.error('Error opening maps:', err);
        Alert.alert('Error', 'Could not open maps application');
      });
    }
  };

  const callCustomer = () => {
    if (order.customer_phone) {
      Linking.openURL(`tel:${order.customer_phone}`).catch(err => {
        console.error('Error opening phone:', err);
        Alert.alert('Error', 'Could not open phone application');
      });
    } else {
      Alert.alert('Error', 'Customer phone number not available');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'accepted':
      case 'assigned':
        return '#FF9500';
      case 'picked_up':
      case 'on_delivery':
        return '#007AFF';
      case 'delivered':
        return '#4CD964';
      case 'cancelled':
        return '#FF3B30';
      case 'emergency':
        return '#FF3B30';
      default:
        return '#8E8E93';
    }
  };

  const renderActionButton = () => {
    const status = order.package_status.toLowerCase();
    
    if (loading) {
      return (
        <TouchableOpacity style={[styles.actionButton, styles.loadingButton]} disabled>
          <ActivityIndicator color="#fff" />
          <Text style={styles.actionButtonText}>Processing...</Text>
        </TouchableOpacity>
      );
    }
    
    if (status === 'accepted' || status === 'assigned') {
      return (
        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: '#007AFF' }]}
          onPress={() => handleStatusUpdate('picked_up')}
        >
          <Text style={styles.actionButtonText}>Confirm Pickup</Text>
        </TouchableOpacity>
      );
    }
    
    if (status === 'picked_up') {
      return (
        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: '#4CD964' }]}
          onPress={() => handleStatusUpdate('delivered')}
        >
          <Text style={styles.actionButtonText}>Confirm Delivery</Text>
        </TouchableOpacity>
      );
    }
    
    return null;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Map preview */}
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={{
              latitude: currentLocation?.lat || order.pickup_location.lat,
              longitude: currentLocation?.lng || order.pickup_location.lng,
              latitudeDelta: 0.05,
              longitudeDelta: 0.05,
            }}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
          >
            {/* Current location marker */}
            {currentLocation && (
              <Marker
                coordinate={{
                  latitude: currentLocation.lat,
                  longitude: currentLocation.lng,
                }}
                title="Your Location"
              >
                <View style={styles.currentLocationMarker}>
                  <Ionicons name="car" size={16} color="#fff" />
                </View>
              </Marker>
            )}
            
            {/* Pickup location marker */}
            <Marker
              coordinate={{
                latitude: order.pickup_location.lat,
                longitude: order.pickup_location.lng,
              }}
              title="Pickup"
              description={order.pickup_address}
            >
              <View style={styles.pickupMarker}>
                <Ionicons name="restaurant" size={16} color="#fff" />
              </View>
            </Marker>
            
            {/* Delivery location marker */}
            <Marker
              coordinate={{
                latitude: order.delivery_location.lat,
                longitude: order.delivery_location.lng,
              }}
              title="Delivery"
              description={order.delivery_address}
            >
              <View style={styles.deliveryMarker}>
                <Ionicons name="location" size={16} color="#fff" />
              </View>
            </Marker>
            
            {/* Route polyline */}
            {route1.length > 0 && (
              <Polyline
                coordinates={route1.map(loc => ({
                  latitude: loc.lat,
                  longitude: loc.lng,
                }))}
                strokeWidth={4}
                strokeColor="#007AFF"
                lineDashPattern={[1, 2]}
              />
            )}
          </MapView>
          
          <View style={styles.mapOverlay}>
            <TouchableOpacity 
              style={styles.navigationButton}
              onPress={() => openNavigation(
                order.package_status === 'picked_up' 
                  ? order.delivery_location 
                  : order.pickup_location
              )}
            >
              <Ionicons name="navigate" size={20} color="#fff" />
              <Text style={styles.navigationButtonText}>Navigate</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Order status */}
        <View style={styles.section}>
          <View style={styles.statusContainer}>
            <View style={[
              styles.statusIndicator,
              { backgroundColor: getStatusColor(order.package_status) }
            ]} />
            <Text style={styles.statusText}>
              {order.package_status.replace('_', ' ').toUpperCase()}
            </Text>
          </View>
          
          <Text style={styles.orderId}>
            Order #{order.order_id || order.unique_id}
          </Text>
        </View>
        
        {/* Locations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Locations</Text>
          
          <View style={styles.locationItem}>
            <View style={styles.locationIconContainer}>
              <Ionicons name="restaurant" size={20} color="#FF9500" />
            </View>
            <View style={styles.locationDetails}>
              <Text style={styles.locationLabel}>Pickup</Text>
              <Text style={styles.locationAddress}>{order.pickup_address}</Text>
            </View>
          </View>
          
          <View style={styles.locationDivider} />
          
          <View style={styles.locationItem}>
            <View style={styles.locationIconContainer}>
              <Ionicons name="location" size={20} color="#FF3B30" />
            </View>
            <View style={styles.locationDetails}>
              <Text style={styles.locationLabel}>Delivery</Text>
              <Text style={styles.locationAddress}>{order.delivery_address}</Text>
            </View>
          </View>
        </View>
        
        {/* Customer info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customer</Text>
          
          <View style={styles.customerInfo}>
            <View style={styles.customerDetails}>
              <Text style={styles.customerName}>{order.customer_name || 'Customer'}</Text>
              {order.customer_phone && (
                <Text style={styles.customerPhone}>{order.customer_phone}</Text>
              )}
            </View>
            
            <TouchableOpacity 
              style={styles.callButton}
              onPress={callCustomer}
            >
              <Ionicons name="call" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Order items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Order Items</Text>
          
          {order.order_items && order.order_items.map((item, index) => (
            <View key={item.item_id || index} style={styles.orderItem}>
              <View style={styles.orderItemDetails}>
                <Text style={styles.orderItemName}>
                  {item.quantity > 1 && <Text style={styles.itemQuantity}>{item.quantity}x </Text>}
                  {item.name}
                </Text>
                
                {item.options && item.options.length > 0 && (
                  <Text style={styles.orderItemOptions}>
                    {item.options.map(opt => opt.name + ': ' + opt.value).join(', ')}
                  </Text>
                )}
              </View>
              
              <Text style={styles.orderItemPrice}>
                ${(item.price * item.quantity).toFixed(2)}
              </Text>
            </View>
          ))}
          
          <View style={styles.orderSummary}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>
                ${(order.order_total - order.delivery_charge).toFixed(2)}
              </Text>
            </View>
            
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Fee</Text>
              <Text style={styles.summaryValue}>
                ${order.delivery_charge.toFixed(2)}
              </Text>
            </View>
            
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                ${order.order_total.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
      
      {/* Action buttons */}
      <View style={styles.actionBar}>
        <TouchableOpacity 
          style={styles.emergencyButton}
          onPress={handleEmergency}
        >
          <Ionicons name="warning" size={20} color="#fff" />
          <Text style={styles.emergencyButtonText}>Emergency</Text>
        </TouchableOpacity>
        
        {renderActionButton()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  scrollView: {
    flex: 1,
  },
  mapContainer: {
    height: 200,
    width: '100%',
    position: 'relative',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapOverlay: {
    position: 'absolute',
    bottom: 16,
    right: 16,
  },
  navigationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  navigationButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 4,
  },
  section: {
    backgroundColor: '#fff',
    marginBottom: 16,
    padding: 16,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  orderId: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  locationIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  locationDetails: {
    flex: 1,
  },
  locationLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666',
    marginBottom: 4,
  },
  locationAddress: {
    fontSize: 16,
    color: '#333',
  },
  locationDivider: {
    height: 20,
    width: 1,
    backgroundColor: '#e0e0e0',
    marginLeft: 16,
    marginBottom: 12,
  },
  customerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customerDetails: {
    flex: 1,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  customerPhone: {
    fontSize: 14,
    color: '#666',
  },
  callButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#4CD964',
    justifyContent: 'center',
    alignItems: 'center',
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  orderItemDetails: {
    flex: 1,
    marginRight: 16,
  },
  orderItemName: {
    fontSize: 16,
    color: '#333',
    marginBottom: 4,
  },
  itemQuantity: {
    fontWeight: 'bold',
  },
  orderItemOptions: {
    fontSize: 14,
    color: '#666',
  },
  orderItemPrice: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  orderSummary: {
    marginTop: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
  },
  totalRow: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  actionBar: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  emergencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF3B30',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 12,
  },
  emergencyButtonText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  loadingButton: {
    backgroundColor: '#999',
  },
  actionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
  currentLocationMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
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
});

export default OrderDetailsScreen;
