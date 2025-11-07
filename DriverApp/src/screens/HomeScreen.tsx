import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useAuth } from '../context/AuthContext';

// You'll need to create this service
import { getAvailableOrders } from '../services/orderService';

const HomeScreen = ({ navigation }) => {
  const { user, startDelivery } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      // Replace with actual API call
      const availableOrders = await getAvailableOrders();
      setOrders(availableOrders);
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  const acceptOrder = (orderId) => {
    // Logic to accept an order
    startDelivery();
    navigation.navigate('Delivery', { orderId });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.greeting}>Hello, {user?.name}</Text>
      <Text style={styles.title}>Available Orders</Text>
      
      {loading ? (
        <Text>Loading orders...</Text>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.orderCard}
              onPress={() => acceptOrder(item.id)}
            >
              <Text style={styles.orderTitle}>Order #{item.id}</Text>
              <Text>Restaurant: {item.restaurant.name}</Text>
              <Text>Distance: {item.distance} km</Text>
              <Text style={styles.orderPay}>Pay: ${item.pay}</Text>
              <TouchableOpacity style={styles.acceptButton}>
                <Text style={styles.acceptText}>Accept Order</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No available orders at the moment</Text>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f5f5f5',
  },
  greeting: {
    fontSize: 18,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  orderCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  orderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  orderPay: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'green',
    marginTop: 8,
  },
  acceptButton: {
    backgroundColor: '#3498db',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 10,
  },
  acceptText: {
    color: 'white',
    fontWeight: 'bold',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: 'gray',
  },
});

export default HomeScreen;
