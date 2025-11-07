from pymongo import MongoClient
from datetime import datetime
import json
from bson import ObjectId

def connect_to_mongodb():
    """Connect to MongoDB"""
    client = MongoClient('mongodb://localhost:27017/')
    db = client['menu_fastapi']
    return db

def update_order_packages():
    """Update existing order packages to match new schema"""
    db = connect_to_mongodb()
    packages_collection = db['order_packages']
    
    # Delete all documents where order_package_id is null or missing
    delete_result_null = packages_collection.delete_many({'order_package_id': None})
    print(f"Deleted {delete_result_null.deleted_count} documents with order_package_id: null")
    delete_result_missing = packages_collection.delete_many({'order_package_id': {'$exists': False}})
    print(f"Deleted {delete_result_missing.deleted_count} documents with missing order_package_id")
    
    # Get all packages
    all_packages = list(packages_collection.find())
    print(f"Total packages found: {len(all_packages)}")
    
    updated_count = 0
    deleted_count = 0
    
    for package in all_packages:
        try:
            # Ensure order_package_id exists and is unique
            if not package.get('order_package_id'):
                new_id = str(ObjectId())
                packages_collection.update_one(
                    {'_id': package['_id']},
                    {'$set': {'order_package_id': new_id}}
                )
                print(f"Set new order_package_id for package {package['_id']}: {new_id}")

            # Determine package type based on existing fields
            if 'delivery_location' in package and 'delivery_address' in package:
                package_type = 'DELIVERY'
            else:
                package_type = 'PICKUP'
            
            # Update the package with required fields
            update_result = packages_collection.update_one(
                {'_id': package['_id']},
                {
                    '$set': {
                        'package_type': package_type,
                        'package_size': package.get('package_size', None),
                        'current_location': package.get('current_location', package.get('pickup_location'))
                    }
                }
            )
            
            if update_result.modified_count > 0:
                updated_count += 1
                print(f"Updated package {package['_id']} with type {package_type}")
            else:
                # If update fails, delete the invalid package
                delete_result = packages_collection.delete_one({'_id': package['_id']})
                if delete_result.deleted_count > 0:
                    deleted_count += 1
                    print(f"Deleted invalid package {package['_id']}")
                
        except Exception as e:
            print(f"Error processing package {package['_id']}: {str(e)}")
            # Delete the problematic package
            packages_collection.delete_one({'_id': package['_id']})
            deleted_count += 1
    
    print(f"Updated {updated_count} packages")
    print(f"Deleted {deleted_count} invalid packages")
    return updated_count, deleted_count

def clean_orders_collection():
    """Clean up invalid orders from the orders collection"""
    db = connect_to_mongodb()
    orders_collection = db['orders']
    
    # Get all orders
    all_orders = list(orders_collection.find())
    print(f"Total orders found: {len(all_orders)}")
    
    # Delete all orders
    result = orders_collection.delete_many({})
    print(f"Deleted {result.deleted_count} orders")
    
    return result.deleted_count

def cleanup_package_id_index():
    """Remove old package_id index and clean up documents with package_id: null"""
    db = connect_to_mongodb()
    packages_collection = db['order_packages']
    
    try:
        # Drop the old package_id index if it exists
        packages_collection.drop_index("order_package_id")
        print("Dropped old order_package_id index")
    except Exception as e:
        print(f"Could not drop order_package_id index (may not exist): {e}")
    
    try:
        # Drop any other package_id indexes
        packages_collection.drop_index("order_package_id")
        print("Dropped old order_package_id index")
    except Exception as e:
        print(f"Could not drop order_package_id index (may not exist): {e}")
    
    # Delete all documents where package_id is null or missing
    delete_result_null = packages_collection.delete_many({'order_package_id': None})
    print(f"Deleted {delete_result_null.deleted_count} documents with order_package_id: null")
    
    delete_result_missing = packages_collection.delete_many({'order_package_id': {'$exists': False}})
    print(f"Deleted {delete_result_missing.deleted_count} documents with missing package_id")
    
    # Also delete documents where order_package_id is null or missing
    delete_result_order_package_null = packages_collection.delete_many({'order_package_id': None})
    print(f"Deleted {delete_result_order_package_null.deleted_count} documents with order_package_id: null")
    
    delete_result_order_package_missing = packages_collection.delete_many({'order_package_id': {'$exists': False}})
    print(f"Deleted {delete_result_order_package_missing.deleted_count} documents with missing order_package_id")
    
    print("Database cleanup completed")

def main():
    """Main function to clean up and update collections"""
    print("Starting cleanup process...")
    
    # Update order packages
    print("\nUpdating order packages...")
    updated, deleted = update_order_packages()
    
    # Clean orders
    print("\nCleaning orders collection...")
    orders_deleted = clean_orders_collection()
    
    print("\nCleanup Summary:")
    print(f"- Updated {updated} order packages")
    print(f"- Deleted {deleted} invalid order packages")
    print(f"- Deleted {orders_deleted} orders")
    print("\nCleanup completed!")

if __name__ == "__main__":
    print("Starting database cleanup...")
    cleanup_package_id_index()
    update_order_packages()
    print("Cleanup completed!") 