import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Order } from '../types';

interface OrderCardProps {
  order: Order;
  onAccept?: (orderId: string) => void;
  onReject?: (orderId: string) => void;
  onPress?: (orderId: string) => void;
  showActions?: boolean;
}

const OrderCard: React.FC<OrderCardProps> = ({
  order,
  onAccept,
  onReject,
  onPress,
  showActions = false,
}) => {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return '#27ae60';
      case 'cancelled': return '#e74c3c';
      case 'on_delivery': return '#3498db';
      case 'picked_up': return '#3498db';
      case 'accepted': return '#f39c12';
      default: return '#95a5a6';
    }
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress?.(order.id)}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <Text style={styles.orderId}>#{order.id.slice(-8)}</Text>
        <Text style={[styles.status, { color: getStatusColor(order.status) }]}>
          {order.status.replace('_', ' ').toUpperCase()}
        </Text>
      </View>

      <Text style={styles.restaurantName}>{order.restaurant_name}</Text>
      <Text style={styles.customerName}>Customer: {order.customer_name}</Text>
      <Text style={styles.address}>{order.delivery_address}</Text>

      <View style={styles.footer}>
        <Text style={styles.amount}>${order.total_amount.toFixed(2)}</Text>
        <Text style={styles.time}>
          {new Date(order.created_at).toLocaleTimeString()}
        </Text>
      </View>

      {showActions && onAccept && onReject && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.rejectButton]}
            onPress={() => onReject(order.id)}
          >
            <Text style={styles.rejectButtonText}>Reject</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.acceptButton]}
            onPress={() => onAccept(order.id)}
          >
            <Text style={styles.acceptButtonText}>Accept</Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderId: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  status: {
    fontSize: 12,
    fontWeight: '600',
  },
  restaurantName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  time: {
    fontSize: 12,
    color: '#95a5a6',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 6,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  acceptButton: {
    backgroundColor: '#27ae60',
  },
  rejectButton: {
    backgroundColor: '#e74c3c',
  },
  acceptButtonText: {
    color: 'white',
    fontWeight: '600',
  },
  rejectButtonText: {
    color: 'white',
    fontWeight: '600',
  },
});

export default OrderCard;
