# Emergency System Implementation

## Overview

The emergency system has been implemented to handle two main scenarios:

1. **Manual Emergency**: When a driver encounters an emergency (accident, medical issue, etc.) and cannot continue delivery
2. **Automatic Location Stuck Detection**: When a driver has been in the same location for an extended period (high traffic, breakdown, etc.)

## Implementation Details

### 1. Driver Dashboard Emergency Features

#### Emergency Button
- **Location**: Added to the app bar in `static/driver-dashboard.html`
- **Functionality**: 
  - Red emergency button with pulsing animation when active
  - Confirmation modal before sending emergency
  - Sends emergency message through existing `order_update` system

#### Location Monitoring
- **Automatic Detection**: Monitors driver location every minute
- **Stuck Threshold**: 15 minutes in same location (100-meter radius)
- **Visual Indicator**: Location monitor widget shows stuck status
- **Emergency Trigger**: Automatically sends emergency message when threshold exceeded

#### Emergency Message Format
```javascript
{
    message_type: 'order_update',
    data: {
        order_package_id: 'order_123',
        package_status: 'EMERGENCY',
        emergency_type: 'manual_emergency' | 'location_stuck',
        emergency_reason: 'Driver initiated emergency' | 'Driver stuck for X minutes',
        driver_id: 'driver_123',
        driver_info: {
            name: 'Driver Name',
            phone: '+1234567890',
            vehicle: 'Vehicle Info'
        },
        location: {
            lat: 40.7128,
            lng: -74.0060
        }
    }
}
```

### 2. Control Panel Emergency Handling

#### Emergency Detection
- **Message Processing**: Enhanced `handleOrderUpdate()` function to detect emergency messages
- **Emergency Types**: Supports `manual_emergency`, `location_stuck`, and other emergency types
- **Driver Status**: Updates driver status to 'emergency' with pulsing animation

#### Emergency Notifications
- **Visual Alerts**: Emergency notifications appear in top-right corner
- **Information Display**: Shows order ID, driver name, emergency type, and location
- **Action Buttons**: Options to reassign order or contact driver
- **Auto-removal**: Notifications disappear after 30 seconds

#### Emergency Response Actions
- **Reassign Order**: Automatically assigns order to backup driver
- **Contact Driver**: Provides driver contact information
- **Logging**: All emergency events are logged with timestamps

### 3. Backend Emergency Detection Service

#### Enhanced Emergency Detection
- **Message Analysis**: `analyze_update_for_emergency()` function detects emergency indicators
- **Emergency Types**: Supports new emergency types from driver dashboard
- **Response Protocols**: 
  - `immediate_reassign`: For manual emergencies, accidents, medical issues
  - `wait`: For location stuck situations
  - `escalate`: For unknown emergency types

#### Emergency Event Creation
- **Event Tracking**: Creates `EmergencyEvent` objects for all emergencies
- **Location Tracking**: Records emergency location from driver GPS
- **Logging**: Adds emergency entries to order package logs

## Emergency Types Supported

### 1. Manual Emergency (`manual_emergency`)
- **Trigger**: Driver presses emergency button
- **Response**: Immediate order reassignment
- **Use Case**: Accidents, medical emergencies, vehicle breakdown

### 2. Location Stuck (`location_stuck`)
- **Trigger**: Driver in same location for >15 minutes
- **Response**: Wait and monitor, then reassign if needed
- **Use Case**: High traffic, vehicle breakdown, driver incapacitated

### 3. Other Emergency Types
- **Accident**: Vehicle accident
- **Medical**: Medical emergency
- **Vehicle**: Vehicle breakdown
- **Communication**: Communication issues
- **Weather**: Weather-related issues

## Configuration

### Location Monitoring Settings
```javascript
const STUCK_THRESHOLD_MINUTES = 15; // 15 minutes stuck threshold
const STUCK_DISTANCE_METERS = 100; // 100 meters radius for stuck detection
```

### Emergency Response Protocols
- **immediate_reassign**: For critical emergencies
- **contact_driver**: For communication issues
- **wait**: For monitoring situations
- **escalate**: For unknown situations

## Integration Points

### 1. Existing Systems
- **WebSocket Communication**: Uses existing `order_update` message type
- **Order Management**: Integrates with existing order assignment system
- **Driver Management**: Updates driver status and location tracking
- **Logging System**: Uses existing package log system

### 2. Control Panel Integration
- **Real-time Updates**: Emergency notifications appear immediately
- **Order Reassignment**: Uses existing auto-assignment functionality
- **Driver Status**: Updates driver status with emergency indicators

## Testing

### Test Page
- **File**: `test_emergency_system.html`
- **Purpose**: Demonstrates emergency functionality
- **Features**: 
  - Manual emergency simulation
  - Location stuck simulation
  - Message format display

### Manual Testing
1. Open driver dashboard
2. Accept an order
3. Press emergency button or wait for location stuck detection
4. Check control panel for emergency notifications
5. Test reassignment functionality

## Security Considerations

### Emergency Message Validation
- **Driver Authentication**: Emergency messages include driver authentication
- **Location Verification**: Emergency location is verified against driver's last known location
- **Rate Limiting**: Emergency messages are rate-limited to prevent abuse

### Data Privacy
- **Location Data**: Emergency locations are only shared with authorized controllers
- **Driver Information**: Driver contact info is only shared during emergencies
- **Log Retention**: Emergency logs are retained for audit purposes

## Future Enhancements

### 1. Advanced Emergency Types
- **Weather Alerts**: Integration with weather services
- **Traffic Monitoring**: Real-time traffic data integration
- **Health Monitoring**: Driver health status tracking

### 2. Automated Response
- **AI-Powered Analysis**: Machine learning for emergency classification
- **Predictive Alerts**: Early warning systems for potential emergencies
- **Automated Reassignment**: Smart driver selection for reassignment

### 3. Communication Integration
- **SMS Alerts**: Direct SMS notifications to controllers
- **Voice Calls**: Automated voice calls for critical emergencies
- **Push Notifications**: Mobile app notifications for controllers

## Troubleshooting

### Common Issues

1. **Emergency Button Not Working**
   - Check WebSocket connection
   - Verify current order exists
   - Check browser console for errors

2. **Location Stuck Not Detecting**
   - Verify GPS permissions
   - Check stuck threshold settings
   - Monitor location update frequency

3. **Control Panel Not Receiving Emergencies**
   - Check WebSocket connection
   - Verify message format
   - Check emergency detection service logs

### Debug Information
- **Console Logs**: All emergency events are logged to browser console
- **Network Tab**: Check WebSocket messages in browser dev tools
- **Server Logs**: Emergency detection service logs all events

## Conclusion

The emergency system provides comprehensive coverage for delivery emergencies through both manual and automatic detection mechanisms. The system integrates seamlessly with existing infrastructure while providing immediate response capabilities for critical situations. 