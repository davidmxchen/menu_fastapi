
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import func
import models
import schemas
from datetime import datetime

def create_order(
    db: Session, 
    order_id: str,
    restaurant_id: str,
    customer_info: Dict[str, Any],
    items: List[Dict[str, Any]],
    delivery_info: Optional[Dict[str, Any]] = None,
    payment_info: Dict[str, Any] = None,
    is_delivery: bool = True,
    source: str = "online"
) -> models.Order:
    """Create a new order in the database"""
    
    # Determine delivery region if this is a delivery order
    region_id = None
    if is_delivery and delivery_info:
        region_id = get_delivery_region_id(
            db, 
            delivery_info.get("latitude"), 
            delivery_info.get("longitude")
        )
    
    # Create order object
    order = models.Order(
        id=order_id,
        restaurant_id=restaurant_id,
        customer_info=customer_info,
        items=items,
        delivery_info=delivery_info,
        payment_info=payment_info,
        is_delivery=is_delivery,
        source=source,
        status="CREATED",
        region_id=region_id,
        created_at=datetime.now(),
        last_updated=datetime.now()
    )
    
    db.add(order)
    db.commit()
    db.refresh(order)
    return order

def get_order(db: Session, order_id: str) -> Optional[models.Order]:
    """Get order by ID"""
    return db.query(models.Order).filter(models.Order.id == order_id).first()

def update_order_status(
    db: Session, 
    order_id: str, 
    status: str, 
    details: Optional[Dict[str, Any]] = None
) -> models.Order:
    """Update order status"""
    order = get_order(db, order_id)
    if not order:
        raise ValueError(f"Order {order_id} not found")
    
    order.status = status
    order.last_updated = datetime.now()
    
    if details:
        # Update order with additional details
        if "driver_id" in details:
            order.driver_id = details["driver_id"]
        
        # Store status history
        if not order.status_history:
            order.status_history = []
        
        order.status_history.append({
            "status": status,
            "timestamp": str(datetime.now()),
            "details": details
        })
    
    db.commit()
    db.refresh(order)
    return order

def get_delivery_region_id(db: Session, latitude: Optional[float], longitude: Optional[float]) -> Optional[str]:
    """Determine which delivery region a location belongs to"""
    if latitude is None or longitude is None:
        return None
    
    # This is a simplified implementation - in a real system you might use
    # geospatial queries to find regions that contain the point
    # For now, we'll just find the nearest region center
    
    regions = db.query(models.DeliveryRegion).all()
    
    nearest_region = None
    min_distance = float('inf')
    
    for region in regions:
        # Simple Euclidean distance (in a real system, use proper geospatial calculations)
        distance = ((region.center_latitude - latitude) ** 2 + 
                    (region.center_longitude - longitude) ** 2) ** 0.5
        
        if distance < min_distance:
            min_distance = distance
            nearest_region = region
    
    return nearest_region.id if nearest_region else None

def get_restaurant_orders(db: Session, restaurant_id: str, limit: int = 100) -> List[models.Order]:
    """Get recent orders for a restaurant"""
    return db.query(models.Order).filter(
        models.Order.restaurant_id == restaurant_id
    ).order_by(models.Order.created_at.desc()).limit(limit).all()

def get_driver_orders(db: Session, driver_id: str, limit: int = 100) -> List[models.Order]:
    """Get recent orders for a driver"""
    return db.query(models.Order).filter(
        models.Order.driver_id == driver_id
    ).order_by(models.Order.created_at.desc()).limit(limit).all()

def get_region_orders(db: Session, region_id: str, limit: int = 100) -> List[models.Order]:
    """Get recent orders for a region"""
    return db.query(models.Order).filter(
        models.Order.region_id == region_id
    ).order_by(models.Order.created_at.desc()).limit(limit).all()
