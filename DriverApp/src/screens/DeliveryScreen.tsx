import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { getOrderDetails, updateOrderStatus } from '../services/orderService';
import Ionicons from 'react-native-vector-icons/Ionicons';

const DeliveryScreen = ({ route, navigation }) => {
  const { orderId } = route.params;
  const { endDelivery } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);

  const deliverySteps = [
    { id: 0, title: 'Pickup Order', description: 'Go to restaurant and pickup order' },
    { id: 1, title: 'Heading to Customer', description: 'Delivering to customer address' },
    { id: 2, title: 'Delivered', description: 'Order has been delivered' },
  ];

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const orderData = await getOrderDetails(orderId);
      setOrder(orderData);
    } catch (error) {
      console.error('Failed to fetch order details', error);
      Alert.alert('Error', 'Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const moveToNextStep = async () => {
    try {
      const nextStep = currentStep + 1;
      
      // If this is the last step, complete the delivery
      if (nextStep >= deliverySteps.length) {
        await updateOrderStatus(orderId, 'completed');
        Alert.alert(
          'Delivery Completed',
          'Great job! The delivery has been completed successfully.',
          [{ text: 'OK', onPress: completeDelivery }]
        );
        return;
      }
      
      // Update the current step
      setCurrentStep(nextStep);
      
      // Update order status in backend
      const status = nextStep === 0 ? 'picked_up' : 
                    nextStep === 1 ? 'in_transit' : 'delivered';
      await updateOrderStatus(orderId, status);
      
    } catch (error) {
      console.error('Failed to update delivery status', error);
      Alert.alert('Error', 'Failed to update delivery status');
    }
  };

  const completeDelivery = () => {
    endDelivery();
    navigation.navigate('Home');
  };

  const cancelDelivery = () => {
    Alert.alert(
      'Cancel Delivery',
      'Are you sure you want to cancel this delivery? This action cannot be undone.',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes', 
          style: 'destructive',
          onPress: () => {
            endDelivery();
            navigation.navigate('Home');
          } 
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <Text>Loading order details...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.centered}>
        <Text>Order not found</Text>
        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={cancelDelivery}>
          <Ionicons name="close" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order #{orderId}</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.orderInfo}>
        <Text style={styles.restaurantName}>{order.restaurant.name}</Text>
        <Text style={styles.orderAddress}>{order.restaurant.address}</Text>
        
        <View style={styles.divider} />
        
        <Text style={styles.customerName}>{order.customer.name}</Text>
        <Text style={styles.orderAddress}>{order.customer.address}</Text>
      </View>

      <View style={styles.progressContainer}>
        {deliverySteps.map((step, index) => (
          <View key={step.id} style={styles.stepContainer}>
            <View style={styles.stepIconContainer}>
              <View style={[
                styles.stepIcon, 
                currentStep >= index ? styles.activeStepIcon : {}
              ]}>
                {currentStep > index ? (
                  <Ionicons name="checkmark" size={20} color="#fff" />
                ) : (
                  <Text style={styles.stepNumber}>{index + 1}</Text>
                )}
              </View>
              {index < deliverySteps.length - 1 && (
                <View style={[
                  styles.stepConnector,
                  currentStep > index ? styles.activeStepConnector : {}
                ]} />
              )}
            </View>
            <View style={styles.stepTextContainer}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepDescription}>{step.description}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actionContainer}>
        <TouchableOpacity 
          style={[styles.actionButton, currentStep >= deliverySteps.length - 1 ? styles.completeButton : {}]}
          onPress={moveToNextStep}
        >
          <Text style={styles.actionButtonText}>
            {currentStep >= deliverySteps.length - 1 ? 'Complete Delivery' : 'Next Step'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  orderInfo: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 15,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  restaurantName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  customerName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    marginTop: 10,
  },
  orderAddress: {
    fontSize: 14,
    color: '#555',
    marginBottom: 5,
  },
  divider: {
    height: 1,
    backgroundColor: '#eee',
    marginVertical: 15,
  },
  progressContainer: {
    marginHorizontal: 15,
  },
  stepContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  stepIconContainer: {
    alignItems: 'center',
    marginRight: 15,
  },
  stepIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeStepIcon: {
    backgroundColor: '#3498db',
  },
  stepNumber: {
    color: '#fff',
    fontWeight: 'bold',
  },
  stepConnector: {
    width: 2,
    height: 30,
    backgroundColor: '#ddd',
    marginVertical: 5,
  },
  activeStepConnector: {
    backgroundColor: '#3498db',
  },
  stepTextContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  stepDescription: {
    fontSize: 14,
    color: '#777',
  },
  actionContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  actionButton: {
    backgroundColor: '#3498db',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  completeButton: {
    backgroundColor: '#27ae60',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  button: {
    backgroundColor: '#3498db',
    padding: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default DeliveryScreen;
