#!/usr/bin/env python3
"""
Script to remove all customer records from MongoDB.
This helps resolve duplicate key errors by starting with a clean slate.
"""

import sys
import pymongo
import argparse
from pymongo.errors import ConnectionFailure

def main():
    parser = argparse.ArgumentParser(description='Remove all customer records from MongoDB.')
    parser.add_argument('--uri', default='mongodb://localhost:27017/', 
                        help='MongoDB connection URI (default: mongodb://localhost:27017/)')
    parser.add_argument('--db', default='menu_db', 
                        help='Database name (default: menu_db)')
    parser.add_argument('--collection', default='customers', 
                        help='Collection name (default: customers)')
    parser.add_argument('--backup', action='store_true',
                        help='Create a backup of customer records before deletion')
    parser.add_argument('--dry-run', action='store_true',
                        help='Show what would be deleted without actually deleting')
    
    args = parser.parse_args()
    
    try:
        # Connect to MongoDB
        client = pymongo.MongoClient(args.uri)
        
        # Test connection
        client.admin.command('ping')
        print(f"Successfully connected to MongoDB at {args.uri}")
        
        # Access the database and collection
        db = client[args.db]
        customers = db[args.collection]
        
        # Count records before deletion
        record_count = customers.count_documents({})
        print(f"Found {record_count} customer records in {args.db}.{args.collection}")
        
        if record_count == 0:
            print("No records to delete.")
            return
        
        if args.backup:
            # Create a backup collection
            backup_collection = f"{args.collection}_backup_{int(time.time())}"
            print(f"Creating backup in {args.db}.{backup_collection}...")
            
            # Copy all documents to backup collection
            pipeline = [{"$match": {}}, {"$out": backup_collection}]
            customers.aggregate(pipeline)
            print(f"Backup created with {db[backup_collection].count_documents({})} records")
        
        if args.dry_run:
            print("DRY RUN: Would delete all customer records (use without --dry-run to actually delete)")
        else:
            # Confirm deletion
            confirm = input(f"Are you sure you want to delete all {record_count} customer records? (y/n): ")
            if confirm.lower() != 'y':
                print("Operation cancelled.")
                return
            
            # Delete all records
            result = customers.delete_many({})
            print(f"Deleted {result.deleted_count} customer records")
            
            # Verify deletion
            remaining = customers.count_documents({})
            print(f"Remaining records: {remaining}")
            
            # Optional: Reset indexes if needed
            # customers.drop_indexes()
            # print("Dropped all indexes on customers collection")
        
    except ConnectionFailure as e:
        print(f"Error connecting to MongoDB: {e}")
        return 1
    except Exception as e:
        print(f"An error occurred: {e}")
        return 1
    finally:
        if 'client' in locals():
            client.close()
            print("MongoDB connection closed")
    
    return 0

if __name__ == "__main__":
    import time
    sys.exit(main())
