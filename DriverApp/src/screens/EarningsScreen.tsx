import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';
import apiService from '../services/api';
import { EarningsData } from '../types';

const EarningsScreen: React.FC = () => {
  const { orderHistory, loadOrderHistory } = useAppStore();
  const { driver } = useAuthStore();
  const [earnings, setEarnings] = useState<EarningsData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadEarnings();
    loadOrderHistory();
  }, []);

  const loadEarnings = async () => {
    try {
      const response = await apiService.getEarnings();
      if (response.success && response.data) {
        setEarnings(response.data);
      }
    } catch (error) {
      console.error('Error loading earnings:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadEarnings(), loadOrderHistory()]);
    setRefreshing(false);
  };

  const todayOrders = orderHistory.filter(order => {
    const orderDate = new Date(order.created_at);
    const today = new Date();
    return orderDate.toDateString() === today.toDateString();
  });

  const completedOrders = orderHistory.filter(order => order.status === 'delivered');

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Earnings</Text>
        <Text style={styles.subtitle}>Track your delivery performance</Text>
      </View>

      {/* Earnings Summary */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Earnings Summary</Text>
        <View style={styles.earningsGrid}>
          <View style={styles.earningsCard}>
            <Text style={styles.earningsAmount}>
              ${earnings?.today?.toFixed(2) || '0.00'}
            </Text>
            <Text style={styles.earningsLabel}>Today</Text>
          </View>
          <View style={styles.earningsCard}>
            <Text style={styles.earningsAmount}>
              ${earnings?.week?.toFixed(2) || '0.00'}
            </Text>
            <Text style={styles.earningsLabel}>This Week</Text>
          </View>
          <View style={styles.earningsCard}>
            <Text style={styles.earningsAmount}>
              ${earnings?.month?.toFixed(2) || '0.00'}
            </Text>
            <Text style={styles.earningsLabel}>This Month</Text>
          </View>
          <View style={styles.earningsCard}>
            <Text style={styles.earningsAmount}>
              {earnings?.total_orders || 0}
            </Text>
            <Text style={styles.earningsLabel}>Total Orders</Text>
          </View>
        </View>
      </View>

      {/* Performance Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Performance</Text>
        <View style={styles.statsCard}>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Average Rating</Text>
            <Text style={styles.statValue}>
              ⭐ {earnings?.average_rating?.toFixed(1) || 'N/A'}
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Total Distance</Text>
            <Text style={styles.statValue}>
              {earnings?.total_distance?.toFixed(1) || '0'} km
            </Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Completed Orders</Text>
            <Text style={styles.statValue}>{completedOrders.length}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Today's Orders</Text>
            <Text style={styles.statValue}>{todayOrders.length}</Text>
          </View>
        </View>
      </View>

      {/* Recent Orders */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Orders</Text>
        {orderHistory.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No orders yet</Text>
            <Text style={styles.emptySubtext}>Start delivering to see your earnings</Text>
          </View>
        ) : (
          orderHistory.slice(0, 10).map((order) => (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderId}>#{order.id.slice(-8)}</Text>
                <Text style={[styles.orderStatus, { color: getStatusColor(order.status) }]}>
                  {order.status.replace('_', ' ').toUpperCase()}
                </Text>
              </View>
              <Text style={styles.restaurantName}>{order.restaurant_name}</Text>
              <View style={styles.orderFooter}>
                <Text style={styles.orderDate}>
                  {new Date(order.created_at).toLocaleDateString()}
                </Text>
                <Text style={styles.orderAmount}>${order.total_amount.toFixed(2)}</Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
};

const getStatusColor = (status: string) => {
  switch (status) {
    case 'delivered': return '#27ae60';
    case 'cancelled': return '#e74c3c';
    case 'on_delivery': return '#3498db';
    default: return '#f39c12';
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
    paddingTop: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginTop: 4,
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
  earningsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  earningsCard: {
    backgroundColor: 'white',
    width: '48%',
    padding: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  earningsAmount: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  earningsLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginTop: 4,
  },
  statsCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  statLabel: {
    fontSize: 16,
    color: '#2c3e50',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3498db',
  },
  orderCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  orderId: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  orderStatus: {
    fontSize: 12,
    fontWeight: '600',
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderDate: {
    fontSize: 14,
    color: '#7f8c8d',
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#27ae60',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: 'white',
    borderRadius: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#bdc3c7',
  },
});

export default EarningsScreen;
