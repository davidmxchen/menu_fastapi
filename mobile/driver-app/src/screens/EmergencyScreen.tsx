import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '../contexts/AppContext';
import { RootStackParamList } from '../types';
import { EMERGENCY_TYPES } from '../config/constants';

type EmergencyRouteProp = RouteProp<RootStackParamList, 'Emergency'>;

const emergencyOptions = [
  { id: 'vehicle_breakdown', label: 'Vehicle Breakdown', icon: 'car' },
  { id: 'accident', label: 'Accident', icon: 'warning' },
  { id: 'medical', label: 'Medical Emergency', icon: 'medkit' },
  { id: 'safety_concern', label: 'Safety Concern', icon: 'shield' },
  { id: 'order_issue', label: 'Order Issue', icon: 'alert-circle' },
  { id: 'other', label: 'Other', icon: 'help-circle' },
];

const EmergencyScreen = () => {
  const navigation = useNavigation();
  const route = useRoute<EmergencyRouteProp>();
  const { orderId } = route.params;
  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [customReason, setCustomReason] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { state, reportEmergency } = useAppContext();
  const { activeOrders } = state;
  
  const order = activeOrders.find(o => o.order_package_id === orderId);

  const handleEmergencyReport = async () => {
    if (!selectedReason) {
      Alert.alert('Error', 'Please select an emergency reason');
      return;
    }

    if (selectedReason === 'other' && !customReason.trim()) {
      Alert.alert('Error', 'Please provide details about your emergency');
      return;
    }

    const reason = selectedReason === 'other' 
      ? customReason.trim() 
      : emergencyOptions.find(opt => opt.id === selectedReason)?.label || selectedReason;
    
    setLoading(true);
    try {
      await reportEmergency(orderId, reason);
      Alert.alert(
        'Emergency Reported',
        'Your emergency has been reported. Please stay at your current location if possible.',
        [
          { 
            text: 'OK', 
            onPress: () => navigation.navigate('Main' as never) 
          }
        ]
      );
    } catch (error) {
      console.error('Error reporting emergency:', error);
      Alert.alert('Error', 'Failed to report emergency');
    } finally {
      setLoading(false);
    }
  };

  const handleCallEmergencyServices = () => {
    Alert.alert(
      'Call Emergency Services',
      'Do you want to call emergency services (911)?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Call 911', 
          style: 'destructive',
          onPress: () => {
            // In a real app, you would use Linking to open the phone app
            Alert.alert('Calling 911', 'This would call emergency services in a real app');
          }
        }
      ]
    );
  };

  if (!order) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FF3B30" />
          <Text style={styles.loadingText}>Loading order details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Ionicons name="warning" size={48} color="#FF3B30" />
          <Text style={styles.headerTitle}>Report Emergency</Text>
          <Text style={styles.headerSubtitle}>
            Please select the reason for your emergency
          </Text>
        </View>
        
        <View style={styles.orderInfoContainer}>
          <Text style={styles.orderInfoTitle}>Order Information</Text>
          <Text style={styles.orderInfoText}>
            Order #{order.order_id || order.unique_id}
          </Text>
          <Text style={styles.orderInfoText}>
            {order.pickup_address} → {order.delivery_address}
          </Text>
        </View>
        
        <View style={styles.reasonsContainer}>
          <Text style={styles.sectionTitle}>Select Emergency Reason</Text>
          
          {emergencyOptions.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={[
                styles.reasonOption,
                selectedReason === option.id && styles.selectedReason
              ]}
              onPress={() => setSelectedReason(option.id)}
            >
              <Ionicons 
                name={option.icon as any} 
                size={24} 
                color={selectedReason === option.id ? '#fff' : '#FF3B30'} 
              />
              <Text style={[
                styles.reasonText,
                selectedReason === option.id && styles.selectedReasonText
              ]}>
                {option.label}
              </Text>
              {selectedReason === option.id && (
                <Ionicons name="checkmark-circle" size={24} color="#fff" />
              )}
            </TouchableOpacity>
          ))}
        </View>
        
        {selectedReason === 'other' && (
          <View style={styles.customReasonContainer}>
            <Text style={styles.sectionTitle}>Please Provide Details</Text>
            <TextInput
              style={styles.customReasonInput}
              value={customReason}
              onChangeText={setCustomReason}
              placeholder="Describe your emergency..."
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        )}
        
        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>What happens next?</Text>
          <Text style={styles.infoText}>
            1. Your emergency will be reported to our support team
          </Text>
          <Text style={styles.infoText}>
            2. The order may be reassigned to another driver
          </Text>
          <Text style={styles.infoText}>
            3. Support may contact you for more information
          </Text>
          <Text style={styles.infoText}>
            4. Please stay at your current location if possible
          </Text>
        </View>
      </ScrollView>
      
      <View style={styles.actionBar}>
        <TouchableOpacity 
          style={styles.emergencyServicesButton}
          onPress={handleCallEmergencyServices}
        >
          <Ionicons name="call" size={20} color="#fff" />
          <Text style={styles.emergencyServicesText}>Call 911</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[
            styles.reportButton,
            (loading || !selectedReason) && styles.reportButtonDisabled
          ]}
          onPress={handleEmergencyReport}
          disabled={loading || !selectedReason}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="alert-circle" size={20} color="#fff" />
              <Text style={styles.reportButtonText}>Report Emergency</Text>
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
  header: {
    backgroundColor: '#FFF5F5',
    padding: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#FFCCCC',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF3B30',
    marginTop: 16,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  orderInfoContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
  },
  orderInfoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  orderInfoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  reasonsContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  reasonOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFCCCC',
    borderRadius: 8,
    marginBottom: 12,
    backgroundColor: '#fff',
  },
  selectedReason: {
    backgroundColor: '#FF3B30',
    borderColor: '#FF3B30',
  },
  reasonText: {
    fontSize: 16,
    color: '#333',
    flex: 1,
    marginLeft: 12,
  },
  selectedReasonText: {
    color: '#fff',
    fontWeight: '500',
  },
  customReasonContainer: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 16,
  },
  customReasonInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    minHeight: 100,
  },
  infoContainer: {
    backgroundColor: '#FFF5F5',
    padding: 16,
    marginBottom: 24,
    borderRadius: 8,
    marginHorizontal: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  actionBar: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  emergencyServicesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF9500',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginRight: 12,
  },
  emergencyServicesText: {
    color: '#fff',
    fontWeight: '600',
    marginLeft: 8,
  },
  reportButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF3B30',
    paddingVertical: 12,
    borderRadius: 8,
  },
  reportButtonDisabled: {
    backgroundColor: '#FFCCCC',
  },
  reportButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
    marginLeft: 8,
  },
});

export default EmergencyScreen;
