from pymongo import MongoClient

def check_db():
    client = MongoClient('mongodb://localhost:27017/')
    db = client['menu_fastapi']
    collections = db.list_collection_names()
    
    print("Collections found:")
    for coll in collections:
        count = db[coll].count_documents({})
        print(f"  {coll}: {count} documents")

if __name__ == "__main__":
    check_db() 