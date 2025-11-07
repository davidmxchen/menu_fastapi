import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
} from 'react-native';
import { useAppStore } from '../store/appStore';
import { Order } from '../types';

interface OrderDetailsScreenProps {
  navigation: any;
  route: any;
}

const OrderDetailsScreen: React.FC<OrderDetailsScreenProps> = ({ navigation, route }) => {
  const { orderId } = route.params;
  const { currentOrder, updateOrderStatus, location } = useAppStore();

  const order = currentOrder?.id === orderId ? currentOrder : null;

  if (!order) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Order not found</Text>
      </View>
    );
  }

  const handleStatusUpdate = async (status: string) => {
    const success = await updateOrderStatus(order.id, status);
    if (success) {
      Alert.alert('Success', `Order status updated to ${status.replace('_', ' ')}`);
      if (status === 'delivered') {
        navigation.goBack();
      }
    } else {
      Alert.alert('Error', 'Failed to update order status');
    }
  };

  const handleCall = (phoneNumber: string) => {
    Linking.openURL(`tel:${phoneNumber}`);
  };

  const handleNavigate = (address: string) => {
    const encodedAddress = encodeURIComponent(address);
    const url = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
    Linking.openURL(url);
  };

  const getNextAction = () => {
    switch (order.status) {
      case 'accepted':
        return { text: 'Mark as Picked Up', action: 'picked_up' };
      case 'picked_up':
        return { text: 'Mark as Delivered', action: 'delivered' };
      default:
        return null;
    }
  };

  const nextAction = getNextAction();

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.orderId}>Order #{order.id.slice(-8)}</Text>
        <Text style={[styles.status, { color: getStatusColor(order.status) }]}>
          {order.status.replace('_', ' ').toUpperCase()}
        </Text>
      </View>

      {/* Restaurant Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Restaurant</Text>
        <View style={styles.infoCard}>
          <Text style={styles.name}>{order.restaurant_name}</Text>
          <Text style={styles.address}>{order.restaurant_address}</Text>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleNavigate(order.restaurant_address)}
          >
            <Text style={styles.actionButtonText}>Navigate to Restaurant</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Customer Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Customer</Text>
        <View style={styles.infoCard}>
          <Text style={styles.name}>{order.customer_name}</Text>
          <Text style={styles.address}>{order.delivery_address}</Text>
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.actionButton, styles.callButton]}
              onPress={() => handleCall(order.customer_phone)}
            >
              <Text style={styles.actionButtonText}>📞 Call</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.navigateButton]}
              onPress={() => handleNavigate(order.delivery_address)}
            >
              <Text style={styles.actionButtonText}>🗺️ Navigate</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Order Items */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Order Items</Text>
        <View style={styles.infoCard}>
          {order.items.map((item, index) => (
            <View key={index} style={styles.itemRow}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemQuantity}>Qty: {item.quantity}</Text>
                {item.special_requests && (
                  <Text style={styles.itemSpecial}>Note: {item.special_requests}</Text>
                )}
              </View>
              <Text style={styles.itemPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
            </View>
          ))}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Amount</Text>
            <Text style={styles.totalAmount}>${order.total_amount.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {/* Special Instructions */}
      {order.special_instructions && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Special Instructions</Text>
          <View style={styles.infoCard}>
            <Text style={styles.instructions}>{order.special_instructions}</Text>
          </View>
        </View>
      )}

      {/* Order Timeline */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Timeline</Text>
        <View style={styles.infoCard}>
          <View style={styles.timelineItem}>
            <Text style={styles.timelineLabel}>Order Created</Text>
            <Text style={styles.timelineTime}>
              {new Date(order.created_at).toLocaleTimeString()}
            </Text>
          </View>
          {order.assigned_at && (
            <View style={styles.timelineItem}>
              <Text style={styles.timelineLabel}>Assigned to You</Text>
              <Text style={styles.timelineTime}>
                {new Date(order.assigned_at).toLocaleTimeString()}
              </Text>
            </View>
          )}
          {order.picked_up_at && (
            <View style={styles.timelineItem}>
              <Text style={styles.timelineLabel}>Picked Up</Text>
              <Text style={styles.timelineTime}>
                {new Date(order.picked_up_at).toLocaleTimeString()}
              </Text>
            </View>
          )}
          {order.delivered_at && (
            <View style={styles.timelineItem}>
              <Text style={styles.timelineLabel}>Delivered</Text>
              <Text style={styles.timelineTime}>
                {new Date(order.delivered_at).toLocaleTimeString()}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Action Button */}
      {nextAction && (
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => handleStatusUpdate(nextAction.action)}
          >
            <Text style={styles.primaryButtonText}>{nextAction.text}</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'accepted': return '#f39c12';
    case 'picked_up': return '#3498db';
    case 'delivered': return '#27ae60';
    default: return '#95a5a6';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: 'white',
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderId: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  status: {
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 12,
  },
  actionButton: {
    backgroundColor: '#3498db',
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 8,
  },
  actionButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  callButton: {
    backgroundColor: '#27ae60',
    flex: 0.48,
  },
  navigateButton: {
    backgroundColor: '#3498db',
    flex: 0.48,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  itemQuantity: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  itemSpecial: {
    fontSize: 12,
    color: '#e67e22',
    fontStyle: 'italic',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginTop: 8,
    borderTopWidth: 2,
    borderTopColor: '#ecf0f1',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  instructions: {
    fontSize: 16,
    color: '#2c3e50',
    lineHeight: 22,
  },
  timelineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  timelineLabel: {
    fontSize: 14,
    color: '#2c3e50',
  },
  timelineTime: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  primaryButton: {
    backgroundColor: '#27ae60',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  errorText: {
    fontSize: 16,
    color: '#e74c3c',
    textAlign: 'center',
    marginTop: 50,
  },
});

export default OrderDetailsScreen;
