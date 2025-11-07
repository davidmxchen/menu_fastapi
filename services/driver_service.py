
from typing import List, Optional, Dict
from sqlalchemy.orm import Session
from sqlalchemy import func
import models
import schemas
from datetime import datetime

def get_available_drivers(db: Session, region_id: str) -> List[models.Driver]:
    """Get all available drivers in a region"""
    return db.query(models.Driver).filter(
        models.Driver.region_id == region_id,
        models.Driver.status == "AVAILABLE"
    ).all()

def get_driver(db: Session, driver_id: str) -> Optional[models.Driver]:
    """Get driver by ID"""
    return db.query(models.Driver).filter(models.Driver.id == driver_id).first()

def update_driver_status(db: Session, driver_id: str, status: str) -> models.Driver:
    """Update driver status"""
    driver = get_driver(db, driver_id)
    if not driver:
        raise ValueError(f"Driver {driver_id} not found")
    
    driver.status = status
    driver.last_updated = datetime.now()
    db.commit()
    db.refresh(driver)
    return driver

def assign_driver_to_order(db: Session, driver_id: str, order_id: str) -> models.Order:
    """Assign a driver to an order"""
    driver = get_driver(db, driver_id)
    if not driver:
        raise ValueError(f"Driver {driver_id} not found")
    
    order = db.query(models.Order).filter(models.Order.id == order_id).first()
    if not order:
        raise ValueError(f"Order {order_id} not found")
    
    order.driver_id = driver_id
    order.status = "ASSIGNED_TO_DRIVER"
    order.last_updated = datetime.now()
    
    driver.status = "BUSY"
    driver.current_order_id = order_id
    
    db.commit()
    db.refresh(order)
    return order

def update_driver_location(db: Session, driver_id: str, latitude: float, longitude: float) -> models.Driver:
    """Update driver location in database"""
    driver = get_driver(db, driver_id)
    if not driver:
        raise ValueError(f"Driver {driver_id} not found")
    
    driver.latitude = latitude
    driver.longitude = longitude
    driver.last_location_update = datetime.now()
    
    db.commit()
    db.refresh(driver)
    return driver

def get_drivers_by_region(db: Session, region_id: str) -> List[models.Driver]:
    """Get all drivers in a specific region"""
    return db.query(models.Driver).filter(models.Driver.region_id == region_id).all()

def create_driver(db: Session, driver_data: Dict) -> models.Driver:
    """Create a new driver"""
    driver = models.Driver(
        id=driver_data.get("id"),
        name=driver_data.get("name"),
        phone=driver_data.get("phone"),
        email=driver_data.get("email"),
        vehicle_info=driver_data.get("vehicle_info"),
        region_id=driver_data.get("region_id"),
        status="AVAILABLE"
    )
    
    db.add(driver)
    db.commit()
    db.refresh(driver)
    return driver
