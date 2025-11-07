import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useAppContext } from '../contexts/AppContext';
import { RootStackParamList } from '../types';

type OrderAssignmentRouteProp = RouteProp<RootStackParamList, 'OrderAssignment'>;

const OrderAssignmentScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<OrderAssignmentRouteProp>();
  const { order } = route.params;
  const [loading, setLoading] = useState(false);
  
  const { state, acceptOrder, rejectOrder } = useAppContext();
  const { currentLocation } = state;

  const handleAccept = async () => {
    setLoading(true);
    try {
      await acceptOrder(order);
      navigation.goBack();
    } catch (error) {
      console.error('Error accepting order:', error);
      Alert.alert('Error', 'Failed to accept order');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    setLoading(true);
    try {
      await rejectOrder(order);
      navigation.goBack();
    } catch (error) {
      console.error('Error rejecting order:', error);
      Alert.alert('Error', 'Failed to reject order');
    } finally {
      setLoading(false);
    }
  };

  // Calculate distance and estimated time (simplified)
  const calculateDistance = () => {
    if (!currentLocation) return 'Unknown';
    
    // Simple distance calculation (not accurate for real-world use)
    const lat1 = currentLocation.lat;
    const lon1 = currentLocation.lng;
    const lat2 = order.pickup_location.lat;
    const lon2 = order.pickup_location.lng;
    
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in km
    
    return distance.toFixed(1) + ' km';
  };
  
  const deg2rad = (deg: number) => {
    return deg * (Math.PI / 180);
  };
  
  const estimateTime = () => {
    if (!currentLocation) return 'Unknown';
    
    // Simple time estimation (average speed 30 km/h)
    const lat1 = currentLocation.lat;
    const lon1 = currentLocation.lng;
    const lat2 = order.pickup_location.lat;
    const lon2 = order.pickup_location.lng;
    
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in km
    
    const timeInMinutes = Math.ceil(distance / 30 * 60); // 30 km/h average speed
    
    if (timeInMinutes < 1) return 'Less than 1 min';
    return `${timeInMinutes} min`;
  };

  // Check if this is an emergency reassignment
  const isEmergencyReassignment = order.emergency_reassignment === true;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={[
          styles.header, 
          isEmergencyReassignment && styles.emergencyHeader
        ]}>
          <Text style={styles.headerTitle}>
            {isEmergencyReassignment ? 'Emergency Order' : 'New Order'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {isEmergencyReassignment 
              ? 'This order needs immediate attention'
              : 'You have a new order request'}
          </Text>
        </View>
        
        {/* Map preview */}
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={{
              latitude: order.pickup_location.lat,
              longitude: order.pickup_location.lng,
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
            {currentLocation && (
              <>
                <Polyline
                  coordinates={[
                    { latitude: currentLocation.lat, longitude: currentLocation.lng },
                    { latitude: order.pickup_location.lat, longitude: order.pickup_location.lng }
                  ]}
                  strokeWidth={4}
                  strokeColor="#007AFF"
                  lineDashPattern={[1, 2]}
                />
                <Polyline
                  coordinates={[
                    { latitude: order.pickup_location.lat, longitude: order.pickup_location.lng },
                    { latitude: order.delivery_location.lat, longitude: order.delivery_location.lng }
                  ]}
                  strokeWidth={4}
                  strokeColor="#FF9500"
                  lineDashPattern={[1, 2]}
                />
              </>
            )}
          </MapView>
        </View>
        
        {/* Trip info */}
        <View style={styles.tripInfoContainer}>
          <View style={styles.tripInfoItem}>
            <Text style={styles.tripInfoLabel}>Distance to Pickup</Text>
            <Text style={styles.tripInfoValue}>{calculateDistance()}</Text>
          </View>
          
          <View style={styles.tripInfoDivider} />
          
          <View style={styles.tripInfoItem}>
            <Text style={styles.tripInfoLabel}>Estimated Time</Text>
            <Text style={styles.tripInfoValue}>{estimateTime()}</Text>
          </View>
          
          <View style={styles.tripInfoDivider} />
          
          <View style={styles.tripInfoItem}>
            <Text style={styles.tripInfoLabel}>Earning</Text>
            <Text style={styles.tripInfoValue}>${order.delivery_charge.toFixed(2)}</Text>
          </View>
        </View>
        
        {/* Locations */}
        <View style={styles.section}>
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
        
        {/* Emergency reason if applicable */}
        {isEmergencyReassignment && order.emergency_reason && (
          <View style={styles.emergencySection}>
            <Text style={styles.emergencySectionTitle}>Emergency Information</Text>
            <Text style={styles.emergencyReason}>{order.emergency_reason}</Text>
            <Text style={styles.emergencyNote}>
              This order was reassigned from another driver due to an emergency situation.
              The pickup location has been updated to the emergency location.
            </Text>
          </View>
        )}
      </ScrollView>
      
      {/* Action buttons */}
      <View style={styles.actionBar}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.rejectButton]}
          onPress={handleReject}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="close" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Reject</Text>
            </>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.acceptButton]}
          onPress={handleAccept}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Accept</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: '#007AFF',
    padding: 16,
    alignItems: 'center',
  },
  emergencyHeader: {
    backgroundColor: '#FF3B30',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  mapContainer: {
    height: 200,
    width: '100%',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  tripInfoContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
  },
  tripInfoItem: {
    flex: 1,
    alignItems: 'center',
  },
  tripInfoLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  tripInfoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  tripInfoDivider: {
    width: 1,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 8,
  },
  section: {
    backgroundColor: '#fff',
    marginBottom: 16,
    padding: 16,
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
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    marginHorizontal: 8,
  },
  rejectButton: {
    backgroundColor: '#FF3B30',
  },
  acceptButton: {
    backgroundColor: '#4CD964',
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
  emergencySection: {
    backgroundColor: '#FFF5F5',
    marginBottom: 16,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
  },
  emergencySectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF3B30',
    marginBottom: 8,
  },
  emergencyReason: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  emergencyNote: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
});

export default OrderAssignmentScreen;
