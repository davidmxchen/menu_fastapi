from pymongo import MongoClient
from datetime import datetime
import json
from bson import ObjectId

def connect_to_mongodb():
    """Connect to MongoDB"""
    client = MongoClient('mongodb://localhost:27017/')
    db = client['menu_fastapi']
    return db

def check_all_collections():
    """Check all collections and their contents"""
    db = connect_to_mongodb()
    collections = db.list_collection_names()
    
    print("=" * 60)
    print("COMPLETE DATABASE INVENTORY")
    print("=" * 60)
    
    total_documents = 0
    
    for collection_name in sorted(collections):
        collection = db[collection_name]
        count = collection.count_documents({})
        total_documents += count
        
        print(f"\nCollection: {collection_name}")
        print(f"  Documents: {count}")
        
        if count > 0:
            # Show a sample document
            sample = collection.find_one()
            if sample:
                print(f"  Sample document keys: {list(sample.keys())}")
                
                # Show specific fields for order-related collections
                if 'order' in collection_name.lower() or 'package' in collection_name.lower():
                    print(f"  Sample document:")
                    # Remove _id for readability
                    sample_doc = {k: v for k, v in sample.items() if k != '_id'}
                    print(f"    {json.dumps(sample_doc, indent=4, default=str)}")
        
        # Show indexes
        try:
            indexes = list(collection.list_indexes())
            if indexes:
                print(f"  Indexes:")
                for index in indexes:
                    print(f"    - {index['name']}: {index.get('key', 'N/A')}")
        except Exception as e:
            print(f"  Error getting indexes: {e}")
    
    print(f"\n" + "=" * 60)
    print(f"SUMMARY: {len(collections)} collections, {total_documents} total documents")
    print("=" * 60)

if __name__ == "__main__":
    check_all_collections() 