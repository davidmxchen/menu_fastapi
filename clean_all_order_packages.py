from pymongo import MongoClient
from datetime import datetime
import json
from bson import ObjectId

def connect_to_mongodb():
    """Connect to MongoDB"""
    client = MongoClient('mongodb://localhost:27017/')
    db = client['menu_fastapi']
    return db

def list_all_collections():
    """List all collections in the database"""
    db = connect_to_mongodb()
    collections = db.list_collection_names()
    print("All collections in database:")
    for collection in collections:
        count = db[collection].count_documents({})
        print(f"  - {collection}: {count} documents")
    return collections

def clean_order_packages_collection():
    """Completely clean the order_packages collection"""
    db = connect_to_mongodb()
    packages_collection = db['order_packages']
    
    # Get count before deletion
    count_before = packages_collection.count_documents({})
    print(f"Found {count_before} documents in order_packages collection")
    
    # Delete all documents
    result = packages_collection.delete_many({})
    print(f"Deleted {result.deleted_count} documents from order_packages collection")
    
    # Drop all indexes except _id
    try:
        indexes = packages_collection.list_indexes()
        for index in indexes:
            if index['name'] != '_id_':
                packages_collection.drop_index(index['name'])
                print(f"Dropped index: {index['name']}")
    except Exception as e:
        print(f"Error dropping indexes: {e}")
    
    return result.deleted_count

def clean_orders_collection():
    """Completely clean the orders collection"""
    db = connect_to_mongodb()
    orders_collection = db['orders']
    
    # Get count before deletion
    count_before = orders_collection.count_documents({})
    print(f"Found {count_before} documents in orders collection")
    
    # Delete all documents
    result = orders_collection.delete_many({})
    print(f"Deleted {result.deleted_count} documents from orders collection")
    
    # Drop all indexes except _id
    try:
        indexes = orders_collection.list_indexes()
        for index in indexes:
            if index['name'] != '_id_':
                orders_collection.drop_index(index['name'])
                print(f"Dropped index: {index['name']}")
    except Exception as e:
        print(f"Error dropping indexes: {e}")
    
    return result.deleted_count

def clean_driver_assignments():
    """Clean any driver assignment related data"""
    db = connect_to_mongodb()
    
    # Check if there are any collections that might contain driver assignments
    collections_to_check = ['drivers', 'driver_assignments', 'deliveries', 'driver_locations']
    
    for collection_name in collections_to_check:
        if collection_name in db.list_collection_names():
            collection = db[collection_name]
            count = collection.count_documents({})
            if count > 0:
                print(f"Found {count} documents in {collection_name} collection")
                result = collection.delete_many({})
                print(f"Deleted {result.deleted_count} documents from {collection_name} collection")

def clean_redis_data():
    """Clean Redis data related to orders and packages"""
    import redis
    
    try:
        r = redis.Redis(host='localhost', port=6379, db=0)
        
        # Get all keys
        all_keys = r.keys('*')
        order_related_keys = []
        
        # Find keys related to orders and packages
        for key in all_keys:
            key_str = key.decode('utf-8') if isinstance(key, bytes) else str(key)
            if any(term in key_str.lower() for term in ['order', 'package', 'delivery', 'driver']):
                order_related_keys.append(key)
        
        print(f"Found {len(order_related_keys)} Redis keys related to orders/packages")
        
        # Delete the keys
        if order_related_keys:
            deleted_count = r.delete(*order_related_keys)
            print(f"Deleted {deleted_count} Redis keys")
        
    except Exception as e:
        print(f"Error cleaning Redis data: {e}")

def clean_all_order_data():
    """Clean all order and package related data"""
    print("=" * 50)
    print("STARTING COMPREHENSIVE ORDER PACKAGE CLEANUP")
    print("=" * 50)
    
    # List all collections first
    print("\n1. Current database state:")
    collections = list_all_collections()
    
    # Clean order packages
    print("\n2. Cleaning order_packages collection:")
    packages_deleted = clean_order_packages_collection()
    
    # Clean orders
    print("\n3. Cleaning orders collection:")
    orders_deleted = clean_orders_collection()
    
    # Clean driver assignments
    print("\n4. Cleaning driver assignment data:")
    clean_driver_assignments()
    
    # Clean Redis data
    print("\n5. Cleaning Redis data:")
    clean_redis_data()
    
    # Final state
    print("\n6. Final database state:")
    list_all_collections()
    
    print("\n" + "=" * 50)
    print("CLEANUP COMPLETED")
    print(f"Total documents deleted:")
    print(f"  - Order packages: {packages_deleted}")
    print(f"  - Orders: {orders_deleted}")
    print("=" * 50)

if __name__ == "__main__":
    clean_all_order_data() 