# Order Data Structure Improvements

## Overview

This document outlines the improvements made to the order submission process in the `submit_order_with_payment` endpoint and the frontend data structure. The changes focus on better separation of concerns between order information and logistics data, enhanced logistics calculations, and improved data organization.

## Key Improvements

### 1. Enhanced Data Structure Separation

#### Before:
- All order data was nested under `order_info` in the `OrderPackage`
- Logistics data was mixed with restaurant/customer data
- Limited logistics-specific information

#### After:
- **Order Information**: Complete restaurant and customer data stored in `order_info`
- **Logistics Information**: Separate logistics-specific fields in `OrderPackage`
- **Enhanced Metadata**: Additional order metadata for better logistics planning

### 2. Improved OrderPackage Structure

The `OrderPackage` model now includes enhanced logistics fields:

```python
class OrderPackage(BaseModel):
    # Core logistics identifiers
    order_package_id: str
    unique_id: str
    order_id: str
    
    # Complete order information for restaurant
    order_info: Dict  # Contains all restaurant/customer data
    
    # Logistics-specific information
    region_id: str
    business_id: str
    customer_id: str
    package_type: str  # "DELIVERY" or "PICKUP"
    
    # Enhanced package details
    package_size: PackageSize  # Calculated from order items
    delivery_charge: float
    order_total: float
    priority: int  # Calculated based on order factors
    
    # Location information
    pickup_location: GeoLocation
    delivery_location: Optional[GeoLocation]
    current_location: Optional[GeoLocation]
    pickup_address: Dict
    delivery_address: Optional[Dict]
    
    # Enhanced timing information
    created_at: datetime
    pickup_time: Optional[datetime]
    delivery_time: Optional[datetime]
    estimated_delivery_time: Optional[datetime]  # Calculated
    
    # Status tracking
    order_status: str  # Restaurant workflow
    package_status: str  # Logistics workflow
    
    # Driver information
    driver_id: Optional[str]
    driver_info: Optional[Dict]
    
    # Enhanced logistics information
    customer_info: Optional[Dict]  # Basic customer info for delivery
    notes: Optional[str]
```

### 3. Enhanced Logistics Calculations

#### Package Size Calculation
- **Dynamic sizing**: Package dimensions calculated based on order items
- **Weight estimation**: Item-specific weight calculations
- **Dimension estimation**: Item-specific dimension calculations

```python
def calculate_package_size_from_order(order_items: List[Dict]) -> PackageSize:
    """Calculate package size based on order items"""
    total_weight = 0.0
    max_width = 10.0
    max_height = 10.0
    max_length = 10.0
    
    for item in order_items:
        quantity = item.get("quantity", 1)
        item_weight = estimate_item_weight(item.get("name", ""), quantity)
        total_weight += item_weight
        
        item_dimensions = estimate_item_dimensions(item.get("name", ""), quantity)
        max_width = max(max_width, item_dimensions["width"])
        max_height = max(max_height, item_dimensions["height"])
        max_length = max(max_length, item_dimensions["length"])
    
    return PackageSize(
        width=max_width,
        height=max_height,
        length=max_length,
        weight=max(total_weight, 1.0)
    )
```

#### Order Priority Calculation
- **Customer tier**: Premium customers get higher priority
- **Order size**: Larger orders get higher priority
- **Urgency**: Urgent orders get highest priority
- **Order type**: Delivery orders get higher priority than pickup

```python
def calculate_order_priority(order_dict: Dict) -> int:
    priority = 0
    
    # Premium customers
    if customer_info.get("is_premium", False):
        priority += 3
    
    # Order size
    total_amount = order_dict.get("total_amount", 0)
    if total_amount > 50:
        priority += 2
    elif total_amount > 25:
        priority += 1
    
    # Urgency
    if order_dict.get("is_urgent", False):
        priority += 5
    
    # Order type
    if order_dict.get("order_type") in ["delivery", "online_delivery"]:
        priority += 1
    
    return min(priority, 10)  # Cap at 10
```

#### Delivery Time Estimation
- **Distance calculation**: Uses geodesic distance between pickup and delivery
- **Preparation time**: Based on number of order items
- **Travel time**: Estimated based on distance and average speed
- **Pickup time**: Based on order complexity

```python
def calculate_estimated_delivery_time(pickup_location: Dict, delivery_location: Dict, order_dict: Dict) -> Optional[datetime]:
    # Calculate distance
    pickup_coords = (pickup_location["lat"], pickup_location["lng"])
    delivery_coords = (delivery_location["lat"], delivery_location["lng"])
    distance_km = geodesic(pickup_coords, delivery_coords).kilometers
    
    # Base time + travel time + preparation time
    base_time = 30  # minutes
    travel_time = (distance_km / 20) * 60  # 20 km/h average
    preparation_time = len(order_dict.get("order_items", [])) * 2  # 2 min per item
    
    total_minutes = base_time + travel_time + preparation_time
    return datetime.now() + timedelta(minutes=total_minutes)
```

### 4. Enhanced Frontend Data Structure

#### Improved Order Submission Data
```javascript
const orderSubmissionData = {
    order: {
        // Core order information
        order_items: orderData.order_items || [],
        business_info: orderData.business_info || {},
        customer_info: updatedCustomerInfo,
        order_type: document.getElementById('order_type').value,
        customer_id: customerId,
        
        // Payment information
        payment_method: selectedPaymentMethod,
        payment_intent_id: paymentIntentId || 'direct_payment',
        payment_status: "paid",
        delivery_charge: deliveryCharge,
        total_amount: totalAmount,
        
        // Enhanced order metadata
        order_metadata: {
            is_urgent: false,
            special_instructions: document.getElementById('special_instructions')?.value || "",
            estimated_preparation_time: orderData.order_items?.length * 2 || 20,
            dietary_restrictions: document.getElementById('dietary_restrictions')?.value || "",
            packaging_preferences: document.getElementById('packaging_preferences')?.value || "standard"
        }
    },
    
    // Location information
    pickup_address: pickupAddress,
    delivery_address: deliveryAddress,
    pickup_location: orderData.pickup_location || null,
    delivery_location: orderData.delivery_location || null,
    
    // Enhanced logistics information
    logistics_info: {
        estimated_distance: orderData.estimated_distance || 0,
        delivery_zone: orderData.delivery_zone || "standard",
        vehicle_requirements: orderData.vehicle_requirements || "standard",
        temperature_requirements: orderData.temperature_requirements || "ambient"
    }
};
```

### 5. Benefits of the New Structure

#### For Restaurants:
- **Complete order information**: All restaurant-relevant data in `order_info`
- **Clear preparation instructions**: Enhanced metadata for special requirements
- **Better timing estimates**: More accurate preparation time calculations

#### For Drivers:
- **Logistics-focused data**: Separate logistics information from order details
- **Enhanced package information**: Accurate size and weight calculations
- **Priority system**: Better order prioritization for efficient delivery
- **Location tracking**: Improved pickup and delivery location handling

#### For Controllers:
- **Better order management**: Enhanced logistics data for decision making
- **Priority-based assignment**: Orders can be prioritized based on multiple factors
- **Improved tracking**: Better location and timing information

#### For Customers:
- **More accurate estimates**: Better delivery time calculations
- **Enhanced tracking**: More detailed order status information
- **Special requirements**: Support for dietary restrictions and packaging preferences

### 6. Data Flow Improvements

#### Backend Processing:
1. **Order data extraction**: Separates order info from logistics data
2. **Package size calculation**: Dynamic sizing based on order items
3. **Priority calculation**: Multi-factor priority system
4. **Time estimation**: Accurate delivery/pickup time calculations
5. **Enhanced logging**: Better tracking of order lifecycle

#### Frontend Enhancements:
1. **Structured data submission**: Organized data structure
2. **Enhanced metadata**: Additional order requirements
3. **Logistics information**: Separate logistics data
4. **Real-time calculations**: Client-side priority and time calculations

### 7. Migration Considerations

#### Backward Compatibility:
- Existing order data structure is preserved in `order_info`
- New logistics fields are optional
- Default values ensure compatibility

#### Database Updates:
- No breaking changes to existing data
- New fields are added incrementally
- Existing queries continue to work

#### API Compatibility:
- Existing endpoints continue to work
- New fields are optional in requests
- Enhanced responses include additional logistics data

## Conclusion

These improvements provide a more robust and scalable order management system with better separation of concerns between order information and logistics data. The enhanced calculations and data structures support more efficient delivery operations while maintaining backward compatibility with existing systems. 