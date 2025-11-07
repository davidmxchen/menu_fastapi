import json
import uuid
from bs4 import BeautifulSoup
import pymongo
from pymongo import MongoClient, GEOSPHERE
from pymongo.errors import DuplicateKeyError
from datetime import datetime, timedelta
import time
from pymongo import ReturnDocument
import motor.motor_asyncio
from decouple import config
import pickle
from passlib.context import CryptContext

# Initialize password context for hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

from bson import ObjectId
from typing import List, Optional, Dict, Any, Union

from pydantic import BaseModel, Field
from datetime import datetime
from pymongo import MongoClient

from pydantic import BaseModel, Field

class GeoPosition(BaseModel):
    lat: float
    lng: float

class Address(BaseModel):
    zip: str
    city: str
    street: str
    state: str

class BusinessHours(BaseModel):
    Monday: Optional[List[Dict[str, str]]] = None
    Tuesday: Optional[Dict[str, str]] = None
    Wednesday: Optional[Dict[str, str]] = None
    Thursday: Optional[Dict[str, str]] = None
    Friday: Optional[Dict[str, str]] = None
    Saturday: Optional[Dict[str, str]] = None
    Sunday: Optional[Dict[str, str]] = None
    Holiday: Optional[Dict[str, str]] = None

class TogoType(BaseModel):
    delivery: bool
    pickup: bool
    dine_in: bool

class BusinessInfo(BaseModel):
    address: Address
    description: str
    logo_icon_url: str
    food_type: str
    delivery_distance: str
    delivery_area: List[str]
    business_uuid: str
    geo_position: GeoPosition
    is_open_now: bool
    togo_type: TogoType
    name: str
    phone_number: List[str]
    logo_info: Dict = {}
    slogan: str
    business_id: str
    delivery_minimum_amount: str
    business_hour: BusinessHours


class Menu(BaseModel):
    """
    Menu model:
      - business_id and business_info are required when a new business is created.
      - category is optional and defaults to an empty list.
      - system_settings is for the language the menu use, fixed once set, rarely changed.
      - coupon is optional.
      - last_update_time is set automatically.
    """
    business_id: str
    business_info: Dict = Field(default_factory=dict)
    category: List[Dict] = Field(default_factory=list)
    system_settings: Dict = Field(default_factory=dict)
    languages: Dict = Field(default_factory=dict)  # Language settings for the menu
    coupon: Optional[Dict] = None
    last_update_time: datetime = Field(default_factory=datetime.now)

class MenuModel:
    def __init__(self, uri):
        self.client = MongoClient(uri)
        self.db = self.client['menu_db']
        self.menu_collection = self.db['menus']
        # Check if there are any documents in the collection
        if self.menu_collection.count_documents({}) > 0:
            # Remove duplicates before creating the unique index
            self.remove_duplicates()
            
        # Now it's safe to create the unique index
        self.menu_collection.create_index("business_id", unique=True)
        # Create a 2dsphere index on geo_position field for geospatial queries
        self.menu_collection.create_index([("business_info.geo_position", GEOSPHERE)])


    def remove_duplicates(self):
        """Remove duplicate business records, keeping only the latest one for each business_id"""
        pipeline = [
            {"$sort": {"last_update_time": -1}},  # Sort by last_update_time in descending order
            {"$group": {
                "_id": "$business_id",
                "doc": {"$first": "$$ROOT"}  # Keep the first (latest) document for each business_id
            }},
            {"$replaceRoot": {"newRoot": "$doc"}}  # Replace the root with the kept document
        ]
        
        # Get all unique documents
        unique_docs = list(self.menu_collection.aggregate(pipeline))
        
        # Drop the collection and recreate it with the unique documents
        self.menu_collection.drop()
        if unique_docs:
            self.menu_collection.insert_many(unique_docs)
        
        # Recreate the indices
        self.menu_collection.create_index("business_id", unique=True)
        self.menu_collection.create_index([("business_info.geo_position", GEOSPHERE)])

    def create_business(self, menu_data: Dict) -> str:
        """
        Create a menu document for a new business.
        The menu_data must contain at least 'business_id' and 'business_info'.
        The rest of the fields (category, coupon) are set to their default values.
        :param menu_data: Dictionary with keys 'business_id' and 'business_info' (others are optional).
        :return: The inserted document ID.
        """
        business_id = menu_data.get("business_id")
        if not business_id:
            # create new business_id
            business_id = str(uuid.uuid4())
            menu_data["business_id"] = business_id
        business_info = menu_data.get("business_info")

        if not business_info:
            # the menu_data is taken as as business_info
            business_info = menu_data
            # construct new menu_data
            menu_data = {
                "business_id": business_id,
                "business_info": business_info,
                "category": menu_data.get("category", []),
                "system_settings": menu_data.get("system_settings", {}),
                "coupon": menu_data.get("coupon"),
                "last_update_time": datetime.now()
            }
            # Create a Menu instance (other fields will use their defaults)
            menu = Menu(**menu_data)
            result = self.menu_collection.insert_one(menu.dict())
            print("Created new business doc with changed menu_data format, result: ", result)
            return str(result.inserted_id)
        else:
            # Create a Menu instance (other fields will use their defaults)
            menu = Menu(**menu_data)
            result = self.menu_collection.insert_one(menu.dict())
            print("Created new business doc, normal result: ", result)
            return str(result.inserted_id)
        
    def create_business_info(self, business_id: str, businessInfo: Dict) -> str:
        """
        Create a new business document with the given business_id and businessInfo.
        :param
        business_id: The business identifier.
        :param businessInfo: The business information to be stored.
        :return: The inserted document ID.
        """
        # Check if the business_id already exists
        existing_business = self.menu_collection.find_one({"business_id": business_id})
        if existing_business:
            print(f"Business with ID {business_id} already exists. Skipping creation.")
            return str(existing_business["_id"])

        # Create a new business document
        menu_data = {
            "business_id": business_id,
            "business_info": businessInfo,
            "category": [],
            "system_settings": {},
            "coupon": None,
            "last_update_time": datetime.now()
        }
        
        # Create a Menu instance (other fields will use their defaults)
        menu = Menu(**menu_data)
        result = self.menu_collection.insert_one(menu.dict())
        print("Created new business doc, result: ", result)
        return str(result.inserted_id)
        
    def update_business_info(self, business_id: str, businessInfo: Dict) -> bool:
        """
        Update the menu document (business) for the given business_id with the provided businessInfo.
        :param business_id: The business identifier.
        :param businessInfo: The business information to update.
        :return: True if the document was updated; otherwise, False.
        
        """
        result = self.menu_collection.update_one(
            {"business_id": business_id},
            {"$set": {"business_info": businessInfo, "last_update_time": datetime.now()}}
        )
        if result.modified_count > 0:
            print("Updated business document for business_id:", business_id)
        else:
            print("No document found to update for business_id:", business_id)
        return result.modified_count > 0
    
    def get_business_info_by_business_id(self, business_id: str) -> Optional[Dict]:
        """
        Get the business_info field for the menu document corresponding to the given business_id.
        :param business_id: The business identifier.
        :return: The business information.
        """
        return self.menu_collection.find_one({"business_id": business_id}, {"business_info": 1, "_id": 0})

    
    def update_menu_language(self, business_id: str, languages: Dict) -> int:
        """
        Update the languages field for the menu document corresponding to the given business_id.
        Also updates the last_update_time to the current time.
        :param business_id: Business id to find the menu document.
        :param languages: Dictionary containing language settings (default_language and second_language).
        :return: The number of documents modified.
        """
        result = self.menu_collection.update_one(
            {"business_id": business_id},
            {"$set": {"languages": languages, "last_update_time": datetime.now()}}
        )
        return result.modified_count
    
    def get_menu_by_business_id(self, business_id: str) -> Optional[Dict]:
        data = self.menu_collection.find_one(
            {"business_id": business_id},
            sort=[("last_update_time", pymongo.DESCENDING)]
        )
        #print("get_menu_by_business_id: ", data)
        if data:
            # Convert the raw dict from MongoDB to a Menu object, then call .dict()
            return Menu(**data).dict()
        return None
    
    def delete_business(self, business_id: str) -> bool:
        """
        Delete the menu document for the given business_id.
        :param business_id: The business identifier.
        :return: True if the document was deleted; otherwise, False.
        """
        result = self.menu_collection.delete_one({"business_id": business_id})
        # if result.deleted_count > 0:
        if result.deleted_count:
            print("Deleted business document for business_id:", business_id)
        else:
            print("No document found to delete for business_id:", business_id)
        return result.deleted_count > 0    
    
    def is_business_id_exists(self, business_id: str) -> bool:
        return self.menu_collection.count_documents({"business_id": business_id}) > 0

    def update_menu_category(self, business_id: str, category: List[Dict]) -> int:
        """
        Update the category field for the menu document corresponding to the given business_id.
        Also updates the last_update_time to the current time.
        :param business_id: Business id to find the menu document.
        :param category: List of category dictionaries that will be used to update the menu.
        :return: The number of documents modified.
        """
        result = self.menu_collection.update_one(
            {"business_id": business_id},
            {"$set": {"category": category, "last_update_time": datetime.now()}}
        )
        return result.modified_count
    
    def add_menu_category(self, business_id: str, category: List[Dict]) -> int:
        """
        Add a new category to the menu document corresponding to the given business_id.
        :param business_id: Business id to find the menu document.
        :param category: List of category dictionaries to be added.
        :return: The number of documents modified.
        """
        # Check if the category is already in the document
        existing_menu = self.menu_collection.find_one({"business_id": business_id})
        if existing_menu:
            # Check if the category already exists
            existing_categories = existing_menu.get("category", [])
            for cat in category:
                existing_categories.append(cat)
            result = self.menu_collection.update_one(
                {"business_id": business_id},
                {"$set": {"category": existing_categories, "last_update_time": datetime.now()}}
            )
            return result.modified_count
        else:
            print(f"Business with ID {business_id} not found.")
            return 0
        
    def add_items_to_category(self, business_id: str, category_name: str, item: List[Dict]) -> int:
        """
        Add items to a specific category in the menu document corresponding to the given business_id.
        :param business_id: Business id to find the menu document.
        :param category_name: Name of the category to which items will be added. 
            which is match category_name with category.name.en in existing_category
        :param item: List of item dictionaries to be added (append) the items (also a list) in the category.
        :return: The number of documents modified.
        """
        # Check if the category exists in the document
        existing_menu = self.menu_collection.find_one({"business_id": business_id})
        if existing_menu:
            # Check if the category exists
            existing_categories = existing_menu.get("category", [])
            for cat in existing_categories:
                # Find the category by name then update it
                if (cat.get("name").get("en") if cat.get("name") else '') == category_name:
                    # If the category exists, append the items to it
                    cat["item"].extend(item)
                    break
            # update the menu document even zero items are added
            # This will also update the last_update_time
            result = self.menu_collection.update_one(
                {"business_id": business_id},
                {"$set": {"category": existing_categories, "last_update_time": datetime.now()}}
            )
            return result.modified_count

        # 0 result if the business_id is not found or category_name is not found
        print(f"Business with ID {business_id} not found or category {category_name} not found.")
        return 0
    
    def get_category_name_list(self, business_id: str) -> List[str]:
        """
        Get the list of category names for the menu document corresponding to the given business_id.
        :param business_id: Business id to find the menu document.
        :return: List of category names.
        """
        # Check if the category exists in the document
        existing_menu = self.menu_collection.find_one({"business_id": business_id})
        if existing_menu:
            # Check if the category exists
            existing_categories = existing_menu.get("category", [])
            return [cat.get("name").get("en") for cat in existing_categories]
        
        # 0 result if the business_id is not found or category_name is not found
        print(f"Business with ID {business_id} not found.")
        return []

    def list_menus(self) -> List[Menu]:
        """
        List all menu documents.
        :return: A list of Menu instances.
        """
        menus = self.menu_collection.find()
        return [Menu(**menu) for menu in menus]
    
    def get_all_business_menu(self) -> List[Dict]:
        """
        Retrieves all menu documents from the collection.
        :return: List of all menu documents.
        """
        results = self.menu_collection.find()
        menu_list = []
        
        for result in results:
            try:
                # Ensure category is a list
                if 'category' in result and not isinstance(result['category'], list):
                    result['category'] = []  # Reset to empty list if not a list
                
                menu = Menu(**result).dict()
                menu_list.append(menu)
            except Exception as e:
                print(f"Error processing menu {result.get('business_id', 'unknown')}: {e}")
                # Optionally log the problematic document
                # print(f"Problematic document: {result}")
        
        return menu_list
    
    def get_all_business_info(self) -> List[Dict]:
        """
        Retrieves all business_info from the menu collection.
        :return: List of all non-empty business_info
        """
        results = self.menu_collection.find(
            {"business_info": {"$ne": {}}},  # Only return documents where business_info is not empty
            {"business_info": 1, "_id": 0}
        )
        return [result["business_info"] for result in results]
    
    def get_nearby_businesses(self, latitude: float, longitude: float, max_distance: float = 5000) -> List[Dict]:
        """
        Retrieves the business_info of businesses located within a specified distance of the given coordinates.
        
        :param latitude: Latitude of the center point
        :param longitude: Longitude of the center point
        :param max_distance: Maximum distance in meters (default: 5000 meters ≈ 3.1 miles)
        :return: List of nearby business_info
        """
        query = {
            "business_info.geo_position": {
                "$near": {
                    "$geometry": {
                        "type": "Point",
                        "coordinates": [longitude, latitude]
                    },
                    "$maxDistance": max_distance
                }
            }
        }
        
        results = self.menu_collection.find(query, {"business_info": 1, "_id": 0})
        nearby_businesses = [result["business_info"] for result in results]
        
        return nearby_businesses
    
    def get_businesses_by_food_type(self, food_type: str, latitude: float = None, longitude: float = None, max_distance: float = 5000) -> List[Dict]:
        """
        Retrieves businesses of a specific food type, optionally filtered by location.
        
        :param food_type: Type of food (e.g., "Italian", "Chinese", etc.)
        :param latitude: Optional latitude for location-based filtering
        :param longitude: Optional longitude for location-based filtering
        :param max_distance: Maximum distance in meters if location is provided
        :return: List of matching business information
        """
        if latitude is not None and longitude is not None:
            query = {
                "business_info.food_type": {"$regex": food_type, "$options": "i"},
                "business_info.geo_position": {
                    "$near": {
                        "$geometry": {
                            "type": "Point",
                            "coordinates": [longitude, latitude]
                        },
                        "$maxDistance": max_distance
                    }
                }
            }
        else:
            query = {
                "business_info.food_type": {"$regex": food_type, "$options": "i"}
            }
        
        results = self.menu_collection.find(query, {"business_info": 1, "_id": 0})
        nearby_businesses = [result["business_info"] for result in results]
        
        return nearby_businesses
    
    # Restaurant CRM Methods
    def get_restaurants_by_region(self, region_id: str, limit: int = 100) -> List[Dict]:
        """Get restaurants in a specific region for CRM"""
        try:
            # Find restaurants in the specified region
            # This assumes region_id is stored in business_info or we need to match by location
            # For now, we'll get all restaurants and filter by region logic
            restaurants = list(self.menu_collection.find(
                {"business_info": {"$ne": {}}}
            ).limit(limit))
            
            # Convert ObjectId to string and filter by region if needed
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error getting region restaurants: {e}")
            return []
    
    def get_restaurant_by_id(self, business_id: str) -> Optional[Dict]:
        """Get restaurant by business_id for CRM"""
        try:
            restaurant = self.menu_collection.find_one({"business_id": business_id})
            if restaurant:
                restaurant["_id"] = str(restaurant["_id"])
            return restaurant
        except Exception as e:
            print(f"Error getting restaurant by ID: {e}")
            return None
    
    def get_restaurant_by_name(self, name: str) -> Optional[Dict]:
        """Get restaurant by name for CRM"""
        try:
            restaurant = self.menu_collection.find_one(
                {"business_info.name": {"$regex": name, "$options": "i"}}
            )
            if restaurant:
                restaurant["_id"] = str(restaurant["_id"])
            return restaurant
        except Exception as e:
            print(f"Error getting restaurant by name: {e}")
            return None
    
    def update_restaurant_crm(self, business_id: str, update_data: Dict) -> bool:
        """Update restaurant information for CRM"""
        try:
            update_data["last_update_time"] = datetime.now()
            result = self.menu_collection.update_one(
                {"business_id": business_id},
                {"$set": {"business_info": update_data}}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating restaurant: {e}")
            return False
    
    def get_top_restaurants(self, limit: int = 10, sort_by: str = "total_orders") -> List[Dict]:
        """Get top restaurants by orders or revenue for CRM"""
        try:
            # For now, return all restaurants since order data comes from OrderModule
            restaurants = list(self.menu_collection.find(
                {"business_info": {"$ne": {}}}
            ).limit(limit))
            
            # Convert ObjectId to string
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error getting top restaurants: {e}")
            return []
    
    def get_restaurant_summary_stats(self) -> Dict:
        """Get overall restaurant statistics for CRM"""
        try:
            pipeline = [
                {
                    "$group": {
                        "_id": None,
                        "total_restaurants": {"$sum": 1},
                        "active_restaurants": {"$sum": {"$cond": [{"$eq": ["$business_info.is_open_now", True]}, 1, 0]}},
                        "avg_delivery_distance": {"$avg": "$business_info.delivery_distance"},
                        "total_food_types": {"$addToSet": "$business_info.food_type"}
                    }
                }
            ]
            
            result = list(self.menu_collection.aggregate(pipeline))
            if result:
                stats = result[0]
                stats["unique_food_types"] = len(stats.get("total_food_types", []))
                del stats["total_food_types"]  # Remove the array, keep only count
                return stats
            else:
                return {
                    "total_restaurants": 0,
                    "active_restaurants": 0,
                    "avg_delivery_distance": 0,
                    "unique_food_types": 0
                }
        except Exception as e:
            print(f"Error getting restaurant stats: {e}")
            return {
                "total_restaurants": 0,
                "active_restaurants": 0,
                "avg_delivery_distance": 0,
                "unique_food_types": 0
            }
    
    def get_restaurant_summary_stats_by_region(self, region_id: str) -> Dict:
        """Get restaurant statistics for a specific region for CRM"""
        try:
            pipeline = [
                {
                    "$match": {"business_info.region_id": region_id}
                },
                {
                    "$group": {
                        "_id": None,
                        "total_restaurants": {"$sum": 1},
                        "active_restaurants": {"$sum": {"$cond": [{"$eq": ["$business_info.is_open_now", True]}, 1, 0]}},
                        "avg_delivery_distance": {"$avg": "$business_info.delivery_distance"},
                        "total_food_types": {"$addToSet": "$business_info.food_type"}
                    }
                }
            ]
            
            result = list(self.menu_collection.aggregate(pipeline))
            if result:
                stats = result[0]
                stats["unique_food_types"] = len(stats.get("total_food_types", []))
                del stats["total_food_types"]  # Remove the array, keep only count
                stats["region_id"] = region_id  # Add region_id to the response
                return stats
            else:
                return {
                    "region_id": region_id,
                    "total_restaurants": 0,
                    "active_restaurants": 0,
                    "avg_delivery_distance": 0,
                    "unique_food_types": 0
                }
        except Exception as e:
            print(f"Error getting restaurant stats for region {region_id}: {e}")
            return {
                "region_id": region_id,
                "total_restaurants": 0,
                "active_restaurants": 0,
                "avg_delivery_distance": 0,
                "unique_food_types": 0
            }
    
    def get_restaurants_by_region_with_filter(self, region_id: str, limit: int = 100) -> List[Dict]:
        """Get restaurants in a specific region with optional filtering"""
        try:
            query = {"business_info.region_id": region_id}
            restaurants = list(self.menu_collection.find(query).limit(limit))
            
            # Convert ObjectId to string
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error getting restaurants by region {region_id}: {e}")
            return []
    
    def get_top_restaurants_by_region(self, region_id: str, limit: int = 10, sort_by: str = "total_orders") -> List[Dict]:
        """Get top restaurants in a specific region"""
        try:
            # For now, return all restaurants in the region since we don't have order data
            # In a real implementation, you would join with order data to get top restaurants
            restaurants = self.get_restaurants_by_region_with_filter(region_id, limit)
            
            # Sort by a default field (could be enhanced with order data)
            restaurants.sort(key=lambda x: x.get("business_info", {}).get("name", ""))
            
            return restaurants[:limit]
        except Exception as e:
            print(f"Error getting top restaurants for region {region_id}: {e}")
            return []
    
    def search_restaurants_by_region(self, region_id: str, search_term: str, limit: int = 50) -> List[Dict]:
        """Search restaurants in a specific region"""
        try:
            regex_pattern = {"$regex": search_term, "$options": "i"}
            query = {
                "business_info.region_id": region_id,
                "$or": [
                    {"business_info.name": regex_pattern},
                    {"business_info.food_type": regex_pattern},
                    {"business_info.address.city": regex_pattern},
                    {"business_info.address.street": regex_pattern}
                ]
            }
            
            restaurants = list(self.menu_collection.find(query).limit(limit))
            
            # Convert ObjectId to string
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error searching restaurants in region {region_id}: {e}")
            return []
    
    def update_restaurant_region(self, business_id: str, region_id: str) -> bool:
        """Update restaurant's region assignment"""
        try:
            result = self.menu_collection.update_one(
                {"business_id": business_id},
                {"$set": {"business_info.region_id": region_id, "last_update_time": datetime.now()}}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating restaurant region: {e}")
            return False
    
    def get_restaurants_without_region(self, limit: int = 100) -> List[Dict]:
        """Get restaurants that don't have a region assigned"""
        try:
            query = {
                "$or": [
                    {"business_info.region_id": {"$exists": False}},
                    {"business_info.region_id": None},
                    {"business_info.region_id": ""}
                ]
            }
            restaurants = list(self.menu_collection.find(query).limit(limit))
            
            # Convert ObjectId to string
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error getting restaurants without region: {e}")
            return []
    
    def search_restaurants(self, search_term: str, limit: int = 50) -> List[Dict]:
        """Search restaurants by name, food type, or address for CRM"""
        try:
            regex_pattern = {"$regex": search_term, "$options": "i"}
            query = {
                "$or": [
                    {"business_info.name": regex_pattern},
                    {"business_info.food_type": regex_pattern},
                    {"business_info.address.city": regex_pattern},
                    {"business_info.address.street": regex_pattern}
                ]
            }
            
            restaurants = list(self.menu_collection.find(query).limit(limit))
            
            # Convert ObjectId to string
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error searching restaurants: {e}")
            return []
    
    def get_restaurants_by_food_type(self, food_type: str, limit: int = 100) -> List[Dict]:
        """Get restaurants by food type for CRM"""
        try:
            restaurants = list(self.menu_collection.find(
                {"business_info.food_type": {"$regex": food_type, "$options": "i"}}
            ).limit(limit))
            
            # Convert ObjectId to string
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error getting restaurants by food type: {e}")
            return []
    
    def toggle_restaurant_status(self, business_id: str) -> bool:
        """Toggle restaurant open/closed status for CRM"""
        try:
            restaurant = self.get_restaurant_by_id(business_id)
            if not restaurant:
                return False
            
            current_status = restaurant.get("business_info", {}).get("is_open_now", False)
            new_status = not current_status
            
            result = self.menu_collection.update_one(
                {"business_id": business_id},
                {"$set": {"business_info.is_open_now": new_status, "last_update_time": datetime.now()}}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error toggling restaurant status: {e}")
            return False
    
    def get_restaurants_by_geo_location(self, latitude: float, longitude: float, max_distance: float = 5000) -> List[Dict]:
        """Get restaurants near a specific location for CRM"""
        try:
            query = {
                "business_info.geo_position": {
                    "$near": {
                        "$geometry": {
                            "type": "Point",
                            "coordinates": [longitude, latitude]
                        },
                        "$maxDistance": max_distance
                    }
                }
            }
            
            restaurants = list(self.menu_collection.find(query))
            
            # Convert ObjectId to string
            for restaurant in restaurants:
                restaurant["_id"] = str(restaurant["_id"])
            
            return restaurants
        except Exception as e:
            print(f"Error getting restaurants by location: {e}")
            return []

class ChatMongoClient:
    """MongoDB client for chat application"""
    """post_db has three collections: posts, post_search and responses"""
    """chat_db has collections for each user_id storing each user's chat messages"""
    """Add a new db for user subscription to poster, any poster's future message will be 
    pushed to subscriber, subscriber can sub and unsub any time in chat room."""
    def __init__(self, uri):
        self.client = MongoClient(uri)
        self.post_db = self.client.post_db        
        self.chat_db = self.client.chat_db
        self.user_db = self.client.user_db
        self.base64_db = self.client.base64_db
        self.poster_base64_db = self.client.poster_base64_db
        self.pub_sub_db = self.client.pub_sub_db
        self.city_state_db = self.client.city_state_db
        self.member_plan_db = self.client.member_plan_db
        self.plan_subscriber_db = self.client.plan_subscriber_db

        self.post_collection = self.post_db.posts
        self.post_search_collection = self.post_db.post_search_collection
        self.response_collection = self.post_db.responses
        self.user_collection = self.user_db.users
        self.base64_collection = self.base64_db.base64s
        self.poster_base64_collection = self.poster_base64_db.poster_base64s
        self.pub_sub_collection = self.pub_sub_db.subscription
        self.plan_subscriber_collection = self.plan_subscriber_db.subscribers

        self.pubsub_client = motor.motor_asyncio.AsyncIOMotorClient(config('MONGO_URI'))
        self.geo_db = self.pubsub_client[config('DATABASE_NAME')]
    
        self.message_collection = self.geo_db.get_collection("messages")
        self.subscription_collection = self.geo_db.get_collection("subscriptions")

        self.city_state_db_collection = self.city_state_db.city_state
        self.city_state_db_collection.create_index([("geo_location", GEOSPHERE)], unique=True)

        self.member_plan_collection = self.member_plan_db.plans
        self.plan_subscriber_collection = self.plan_subscriber_db.subscribers

        self.setup_indexes()
        self.create_indexes()

    def setup_indexes(self):
        """Set up database indexes"""
        #self.post_collection.drop_index("message_text")
        # Get list of indexes
        existing_indexes = self.post_collection.index_information()
        print("Existing indexes:", existing_indexes)

        # Check if the index does not exist before creating it
        if 'message_plain_text' not in existing_indexes:
            self.post_collection.create_index([("message_plain", pymongo.TEXT)])
        #self.post_collection.create_index([("message_plain", pymongo.TEXT)])
        self.post_collection.create_index([("location", pymongo.ASCENDING)])
        self.post_collection.create_index([("send_time", pymongo.DESCENDING)])

    def create_indexes(self):
        self.message_collection.create_index([("geo_location", "2dsphere")])
        self.subscription_collection.create_index([("geo_location", "2dsphere")])

    def transform_geo_location(self, city_data):
        if 'geo_location' in city_data:
            city_data['geo_location'] = {
                'type': 'Point',
                'coordinates': [city_data['geo_location']['lng'], city_data['geo_location']['lat']]
            }
        return city_data

    def insert_city(self, city_data):
        city_data = self.transform_geo_location(city_data)
        try:
            self.city_state_db_collection.insert_one(city_data)
        except DuplicateKeyError:
            print(f"Duplicate entry found for {city_data['city']}, {city_data['state']}")

    def insert_cities_from_file(self, file_path):
        with open(file_path, 'r') as file:
            data = json.load(file)
            for city_data in data:
                self.insert_city(city_data)

    def find_nearby_cities_with_geo(self, lat, lng, max_distance):
        # Convert lat and lng to float if they are in string format
        lat = float(lat)
        lng = float(lng)
        max_distance = float(max_distance)
        cursor = self.city_state_db_collection.find({
            'geo_location': {
                '$near': {
                    '$geometry': {
                        'type': 'Point',
                        'coordinates': [lng, lat]
                    },
                    '$maxDistance': max_distance
                }
            }
        })
        cities = list(cursor)
        
        # Convert ObjectId to string for JSON serialization
        for city in cities:
            if '_id' in city:
                city['_id'] = str(city['_id'])
        
        return cities
    
    def find_nearby_cities(self, city_record, max_distance):
        # If geo_location is provided in city_record, use it directly
        if 'geo_location' in city_record:
            lat = city_record['geo_location']['lat']
            lng = city_record['geo_location']['lng']
        else:
            # Retrieve the city record from the database
            city_record_db = self.city_state_db_collection.find_one({
                'city': city_record['city'],
                'state': city_record['state']
            })
            if city_record_db and 'geo_location' in city_record_db:
                lat = city_record_db['geo_location']['lat']
                lng = city_record_db['geo_location']['lng']
            else:
                raise ValueError("Geo location not found for the provided city record.")
        # Convert lat and lng to float if they are in string format
        lat = float(lat)
        lng = float(lng)
        max_distance = float(max_distance)
        # Find nearby cities using the geo_location
        cursor = self.city_state_db_collection.find({
            'geo_location': {
                '$near': {
                    '$geometry': {
                        'type': 'Point',
                        'coordinates': [lng, lat]
                    },
                    '$maxDistance': max_distance
                }
            }
        })
        cities = list(cursor)
        
        # Convert ObjectId to string for JSON serialization
        for city in cities:
            if '_id' in city:
                city['_id'] = str(city['_id'])
        
        return cities


    def get_all_cities(self):
        cities = list(self.city_state_db_collection.find())
        
        # Convert ObjectId to string for JSON serialization
        for city in cities:
            if '_id' in city:
                city['_id'] = str(city['_id'])
        
        return cities
    
    def has_city_records(self):
        return self.city_state_db_collection.count_documents({}) > 0

    async def insert_publish_message(self, message):
        # Ensure geo_location is in GeoJSON format
        if 'geo_location' in message and 'lng' in message['geo_location'] and 'lat' in message['geo_location']:
            message['geo_location'] = {
                'type': 'Point',
                'coordinates': [message['geo_location']['lng'], message['geo_location']['lat']]
            }
        
        result = await self.message_collection.insert_one(message)
        return result.inserted_id


    async def insert_subscription(self, subscription):
        # Ensure geo_location is in GeoJSON format
        if 'geo_location' in subscription and 'lng' in subscription['geo_location'] and 'lat' in subscription['geo_location']:
            subscription['geo_location'] = {
                'type': 'Point',
                'coordinates': [subscription['geo_location']['lng'], subscription['geo_location']['lat']]
            }
        
        result = await self.subscription_collection.insert_one(subscription)
        return result.inserted_id

    
    # delete old messages in message collection
    async def delete_old_messages_by_time(self, timestamp):
        query = {
            "send_time": {"$lt": timestamp}
        }
        result = await self.message_collection.delete_many(query)
        return result.deleted_count
    
    # delete old message by message_id which is the ObjectId of the message
    async def delete_old_message_by_id(self, message_id):
        query = {
            "_id": message_id
        }
        result = await self.message_collection.delete_one(query)
        return result.deleted_count
    
    # delete old messages in message collection by serder_id
    async def delete_old_messages_by_sender_id(self, sender_id):       

        query = {
            "sender_id": sender_id
        }
        result = await self.message_collection.delete_many(query)
        return result.deleted_count
    
    # delete subscription by user_id
    async def delete_subscription_by_user_id(self, sender_id):
        query = {
            "sender_id": sender_id
        }
        result = await self.subscription_collection.delete_many(query)
        return result.deleted_count
    
    # delete subscription by sent_time
    async def delete_subscription_by_time(self, timestamp):
        query = {
            "send_time": {"$lt": timestamp}
        }
        result = await self.subscription_collection.delete_many(query)
        return result.deleted_count

    async def find_nearby_subscribers(self, message, max_subscribers=1000, radius=None):
        #print("Debug: Finding nearby subscribers, message:", message)
        if radius is None:
            radius = 1  # Default radius in kilometers
        lnglat = message['geo_location']
        if 'lng' in lnglat and 'lat' in lnglat:
            query = {
                "geo_location": {
                    "$geoWithin": {
                        "$centerSphere": [
                            [lnglat['lng'], lnglat['lat']],
                            radius / 6378.1  # Convert radius to radians
                        ]
                    }
                },
            }
            subscribers = await self.subscription_collection.find(query).to_list(max_subscribers)
            #print("Debug:with lat/lng Found subscribers:", subscribers)
            return subscribers
        elif 'coordinates' in lnglat:
            query = {
                "geo_location": {
                    "$geoWithin": {
                        "$centerSphere": [
                            lnglat['coordinates'],
                            radius / 6378.1  # Convert radius to radians
                        ]
                    }
                },
            }
            subscribers = await self.subscription_collection.find(query).to_list(max_subscribers)
            #print("Debug:with coordinates Found subscribers:", subscribers)
            return subscribers
        else:
            return []

    # find nearby publishers by subscriber is a little bit different, need time filter
    async def find_nearby_publishers(self, subscriber, max_messages=100, radius=None, start_time=None):
        if radius is None:
            radius = getattr(subscriber, 'radius', 5)  # Default radius in kilometers

        if start_time is None:
            start_time = datetime.now() - timedelta(hours=12)  # Default start_time
        lnglat = subscriber['geo_location']
        if 'lng' in lnglat and 'lat' in lnglat:
            query = {
                "geo_location": {
                    "$geoWithin": {
                        "$centerSphere": [
                            [lnglat['lng'], lnglat['lat']],
                            radius / 6378.1  # Convert radius to radians
                        ]
                    }
                },
                "send_time": {"$gte": start_time},
            }
            messages = await self.message_collection.find(query).to_list(max_messages)
            return messages
        elif 'coordinates' in lnglat:
            query = {
                "geo_location": {
                    "$geoWithin": {
                        "$centerSphere": [
                            lnglat['coordinates'],
                            radius / 6378.1  # Convert radius to radians
                        ]
                    }
                },
                "send_time": {"$gte": start_time},
            }
            messages = await self.message_collection.find(query).to_list(max_messages)
            return messages
        else:
            return []

    async def find_new_messages(self, last_checked_time: datetime):
        query = {
            "send_time": {"$gte": last_checked_time}
        }
        new_messages = await self.message_collection.find(query).to_list(100)
        return new_messages
    
    async def get_publish_message_by_id(self, message_id: str):
        message = await self.message_collection.find_one({"_id": ObjectId(message_id)})
        return message
    
    async def get_publish_messages_by_sender_id(self, sender_id: str):
        query = {
            "sender_id": sender_id
        }
        messages = self.message_collection.find(query).sort('send_time', pymongo.DESCENDING)
        return await messages.to_list(length=None)

    def get_chat_collection(self, user_id):
        """get user_id collection in chat_db"""
        return self.chat_db[user_id]
    
    def get_post_collection(self):
        """get post collection in post_db"""
        return self.post_collection
    
    def get_post_search_collection(self):
        """get post search collection in post_db"""
        return self.post_search_collection
    
    def get_response_collection(self):
        """get response collection in post_db"""
        return self.response_collection
    
    def get_user_collection(self):
        """get user collection in user_db"""
        return self.user_collection
    
    def get_member_plan_collection(self):
        """get membership plan collection in member_plan db"""
        return self.member_plan_collection
    
    def get_all_member_plans(self):
        """get all membership plans in member_plan collection"""
        collection = self.get_member_plan_collection()
        return list(collection.find())
    
    def get_plan_subscriber_collection(self):
        """get plan subscriber collection in plan_subscriber db"""
        return self.plan_subscriber_collection
    
    def get_plan_subscription(self, user_id):
        """get plan subscriber in plan subscriber collection"""
        collection = self.get_plan_subscriber_collection()
        return collection.find_one({"user_id": user_id})
    
    def get_plan_subscribers_collection(self):
        """get plan subscriber collection in plan subscriber db"""
        return self.plan_subscriber_collection
    
    def add_subscription(self, user_id, plan_id, payment_details):
        # Fetch the selected plan details from the plans collection
        plan = self.plan_subscriber_collection.find_one({"_id": plan_id})
        
        # Calculate subscription period (example: 1 month from today)
        start_date = datetime.now()
        end_date = start_date + timedelta(days=30)  # Assuming a monthly plan

        # Create the subscription document
        subscription = {
            "user_id": user_id,
            "plan_id": plan_id,
            "plan_name": plan["name"],
            "status": "active",
            "start_date": start_date,
            "end_date": end_date,
            "payment_status": "paid",
            "payment_history": [
                {
                    "amount": plan["price"],
                    "date": start_date,
                    "payment_method": payment_details["method"],
                    "transaction_id": payment_details["transaction_id"]
                }
            ]
        }
        
        # Insert the subscription into the collection
        self.plan_subscriber_collection.insert_one(subscription)

    def add_puber_suber(self, puber, suber):
        # Check if the publisher already exists
        puber_data = self.pub_sub_collection.find_one({"puber": puber})

        if puber_data:
            # If the publisher exists, add the subscriber to the subscriber list
            self.pub_sub_collection.update_one({"puber": puber}, {"$addToSet": {"suber": suber}})
        else:
            # If the publisher doesn't exist, create a new document with the publisher and subscriber
            self.pub_sub_collection.insert_one({"puber": puber, "suber": [suber]})

    def unsubscribe(self, puber, suber):
        # Remove the subscriber from the subscriber list
        self.pub_sub_collection.update_one({"puber": puber}, {"$pull": {"suber": suber}}) 

    def get_subers(self, puber):
        # Find the document with the given publisher
        puber_data = self.pub_sub_collection.find_one({"puber": puber})

        if puber_data:
            # If the publisher exists, return the list of subscribers
            return puber_data['suber']
        else:
            # If the publisher doesn't exist, return an empty list
            return []

    def store_base64_image_video(self, image_data):
        """store base64 image in base64_db for chat message, data includes image/video/audio"""
        collection = self.base64_collection
        # Wrap the image data in a dictionary
        image_document = {"image_data": image_data, "timestamp": datetime.now()}
        return str(collection.insert_one(image_document).inserted_id)
    
    def get_base64_image_video(self, image_id):
        """get base64 image in base64_db"""
        collection = self.base64_collection
        image_document = collection.find_one({"_id": ObjectId(image_id)})
        # Extract the image data from the document
        return image_document["image_data"] if image_document else None
    
    def get_pub_sub_collection(self):
        """get subscription collection of publishier and subscribers, schema for this db is 
        publisher(poster) user_id as key, a list of subscribers' user_id as value"""
        return self.pub_sub_collection


    def delete_base64_image_video(self, image_id):
        """delete base64 image in base64_db"""
        collection = self.base64_collection
        return collection.delete_one({"_id": ObjectId(image_id)})

    def get_base64_record(self, image_id):
        """get base64 image in base64_db, the whole record"""
        collection = self.base64_collection
        return collection.find_one({"_id": ObjectId(image_id)})
    
    def store_base64_for_poster(self, image_data):
        """store base64 image/video/audio in base64_db"""
        collection = self.poster_base64_collection
        # Wrap the image data in a dictionary and include a timestamp
        image_document = {"image_data": image_data, "timestamp": datetime.now()}
        return str(collection.insert_one(image_document).inserted_id)
    
    def store_base64_for_user_poster(self, image_data, sender_id):
        """store base64 image/video/audio in base64_db"""
        collection = self.poster_base64_collection
        # Wrap the image data in a dictionary and include a timestamp
        image_document = {"image_data": image_data, "sender_id": sender_id, "timestamp": datetime.now()}
        return str(collection.insert_one(image_document).inserted_id)
    
    def get_base64_for_poster(self, image_id):
        """get base64 image/video/audio in base64_db"""
        collection = self.poster_base64_collection
        image_document = collection.find_one({"_id": ObjectId(image_id)})
        # Extract the image data from the document
        return image_document["image_data"] if image_document else None
    
    def get_base64_record_for_poster(self, image_id):
        """get base64 image/video/audio in base64_db with other information"""
        collection = self.poster_base64_collection
        return collection.find_one({"_id": ObjectId(image_id)})
    
    def create_chat_message(self, user_id, message_data):
        """create message in user_id collection in chat_db"""
        collection = self.chat_db[user_id]
        return collection.insert_one(message_data).inserted_id
    
    def html_to_plain_text(self, html_content):
        soup = BeautifulSoup(html_content, 'html.parser')
        return soup.get_text()

    def create_post_message(self, message_data):
        """Create post message in post collection in post_db"""
        html_content = message_data['message']
        plain_content = self.html_to_plain_text(html_content)
        
        #message_data['message_html'] = html_content
        message_data['message_plain'] = plain_content
        
        collection = self.post_collection
        return collection.insert_one(message_data).inserted_id
    
    def create_post_search_message(self, message_data):
        """create post search message in post_search_collection in post_db, the message_data must contain  post_id, sender_id, 
        send_time, analyzed message, geo_location, message_type, etc."""
        collection = self.post_search_collection
        return collection.insert_one(message_data).inserted_id
    
    def create_response_message(self, message_data):
        """create response message in response collection in post_db, the message_data must contain responser_id(responser id),
        send_time(reponder time), poster_id(sender_id of post), message_id(post message id), message
        message_data format: {'responser_id': 'f87a-c6c2-4627-8db7-c7c4-ea41', 'sender_name': None, '
        poster_id': '8f72-1a65-4c3c-9eb2-65b8-b71e', 'message_id': '65b7d7e331c58996880cf4e2', 'message': 'Hi, I am interested in your post. Can we talk about it?',
          'geo_location': '{"lat":40.7651595,"lng":-73.8244951}', 'message_type': 'response', 'message_status': 'unread', 'send_time': '2024-01-29T17:35:38.471Z'}

        """
        collection = self.response_collection

        # Check if a similar message already exists
        existing_message = collection.find_one({
            'responser_id': message_data['responser_id'],
            'poster_id': message_data['poster_id'],
            'message_id': message_data['message_id'],
        })

        # If a similar message does not exist, insert the new message
        if existing_message is None:
            return collection.insert_one(message_data).inserted_id

        # If a similar message exists, do not insert a new message and return the existing message's ID
        else:
            # update the existing message's message_status to read and return the updated one
            return collection.find_one_and_update(
                {"_id": existing_message['_id']},
                {"$set": {"message_status": message_data['message_status'], "send_time": message_data['send_time']}},
                return_document=ReturnDocument.AFTER
            )   
        
    def create_user(self, user_data):
        """create user in user collection in user_db"""
        collection = self.user_collection
        return collection.insert_one(user_data).inserted_id
    
    def get_user_by_id(self, user_id):
        """get user in user collection in user_db by user_id"""
        collection = self.user_collection
        return collection.find_one({"sender_id": user_id})
    
    def get_user_by_email(self, email):
        """get user in user collection in user_db by email"""
        collection = self.user_collection
        return collection.find_one({"email": email})
    
    @staticmethod
    def get_digits_only(phone_str):
        return ''.join([char for char in phone_str if char.isdigit()])

    def get_user_by_phone(self, phone):
        """get user in user collection in user_db by phone"""
        """Phone number store in number format, only digits, no country code, no special characters"""
        nPhone = ChatMongoClient.get_digits_only(phone)
        collection = self.user_collection
        return collection.find_one({"phone": nPhone})
    
    def get_user_by_verified_phone(self, phone):
        """get user in user collection in user_db by phone"""
        """Phone number store in number format, only digits, no country code, no special characters"""
        nPhone = ChatMongoClient.get_digits_only(phone)
        collection = self.user_collection
        return collection.find_one({"phone": nPhone, "phone_verified": True})
    
    def update_user_phone_verification(self, phone, verified=True):
        """update user in user collection in user_db by phone"""
        """Phone number store in number format, only digits, no country code, no special characters"""
        nPhone = ChatMongoClient.get_digits_only(phone)
        collection = self.user_collection
        return collection.update_one({"phone": nPhone}, {"$set": {"phone_verified": verified}})
    
    def get_user_by_username(self, username):
        """get user in user collection in user_db by username"""
        collection = self.user_collection
        return collection.find_one({"username": username})
    
    def get_user_by_name_and_password(self, user_name, password):
        """get user in user collection in user_db by user_id and password"""
        # if user_name or password is empty string, return None
        if not user_name or not password:
            return None
        collection = self.user_collection
        return collection.find_one({"username": user_name, "password": password})
    
    def get_user_by_email_and_password(self, email, password):
        """get user in user collection in user_db by email and password"""
        collection = self.user_collection
        # if email or password is empty string, return None
        if not email or not password:
            return None
        return collection.find_one({"email": email, "password": password})
    
    def get_user_by_phone_and_password(self, phone, password):
        """get user in user collection in user_db by phone and password"""
        """Phone number store in number format, only digits, no country code, no special characters"""
        # if phone or password is empty string, return None
        if not phone or not password:
            return None
        nPhone = ChatMongoClient.get_digits_only(phone)
        collection = self.user_collection
        return collection.find_one({"phone": nPhone, "password": password})
    
    def update_user(self, user_id, new_data):
        collection = self.user_collection
        return collection.update_one({"sender_id": user_id}, {"$set": new_data})
    
    def update_user_by_email(self, user_id, email):
        collection = self.user_collection
        return collection.update_one({"sender_id": user_id}, {"$set": {"email": email}})
    
    def update_user_by_phone(self, user_id, phone, verified=False):
        collection = self.user_collection
        return collection.update_one(
            {"sender_id": user_id},
            {"$set": {"phone": phone, "phone_verified": verified}}
        )
    
    def delete_user_by_id(self, user_id):
        collection = self.user_collection
        return collection.delete_one({"sender_id": user_id})
    
    def delete_user_by_email(self, email):
        collection = self.user_collection
        return collection.delete_one({"email": email})
    
    def delete_user_by_phone(self, phone):
        collection = self.user_collection
        return collection.delete_one({"phone": phone})
    
    def get_response_messages(self, message_id):
        """get response messages in response collection in post_db, by message_id, to get a list of responses to a post message"""
        collection = self.response_collection
        return list(collection.find({"message_id": message_id}))
    
    def get_response_messages_by_responser_id(self, responser_id, message_id):
        """get response messages in response collection in post_db, by responser_id and message_id, 
        to get a response to a post message"""
        collection = self.response_collection
        return collection.find_one({"responser_id": responser_id, "message_id": message_id})
    
    def delete_message_in_response(self, message_id):
        """delete response messages in response collection in post_db, by message_id, to delete all responses 
        to a post message, this happens when the post message is deleted in posts collection in post_db"""
        collection = self.response_collection
        return collection.delete_many({"message_id": message_id})
    
    def delete_response_messages_by_responser_id(self, responser_id, message_id):
        """delete response messages in response collection in post_db, by responser_id and message_id, 
        to delete a response to a post message, this happens when the response message is deleted in chat_db"""
        collection = self.response_collection
        result =  collection.delete_many({"responser_id": responser_id, "message_id": message_id})
        return result.deleted_count
    
    async def cleanup_post_messages_by_sender_id(self, sender_id):
        """delete post messages in post_collection in post_db, by sender_id, to delete all post messages by a user"""
        collection = self.post_collection
        return collection.delete_many({"sender_id": sender_id})
    
    async def cleanup_post_messages_by_time(self, timestamp):
        """delete post messages in post_collection in post_db, by timestamp, to delete all post messages before a timestamp"""
        collection = self.post_collection
        return collection.delete_many({"send_time": {"$lt": timestamp}})
    
    async def cleanup_response_messages_by_time(self, timestamp):
        """delete response messages in response_collection in post_db, by timestamp, to delete all response messages before a timestamp"""
        collection = self.response_collection
        return collection.delete_many({"send_time": {"$lt": timestamp}})
    
    async def cleanup_published_messages_by_time(self, timestamp):
        """delete published messages in message_collection in chat_db, by timestamp, to delete all published messages before a timestamp"""
        collection = self.message_collection
        return collection.delete_many({"send_time": {"$lt": timestamp}})

    def get_post_messages(self, sender_id, _id=None):
        """get post messages in post_collection in post_db, by sender_id or _id"""
        collection = self.post_collection
        query = {}
        if _id:
            try:
                object_id = ObjectId(_id)
                query = {"_id": object_id}
            except Exception as e:
                # Handle invalid ObjectId error
                print(f"Error: {e}")
                return []
        else:
            query = {"sender_id": sender_id}            
        return list(collection.find(query))   

    def get_post_messages_by_id(self, message_id):
        """get post messages in post_collection in post_db,  _id"""
        collection = self.post_collection
        query = {}
        if message_id:
            try:
                object_id = ObjectId(message_id)
                query = {"_id": object_id}
            except Exception as e:
                # Handle invalid ObjectId error
                print(f"Error: {e}")
                return None          
        return collection.find_one(query)

    def update_post_message(self, message_id, new_data):
        collection = self.post_collection
        return collection.update_one({"_id": ObjectId(message_id)}, {"$set": new_data})
    
    def get_post_match_all(self, location, category, type, keyword):
        """get post messages in post_collection in post_db, by location, category, type, keyword"""
        # prepare the query
        #self.post_collection.create_index([("message", pymongo.TEXT)])
        query = {"location": location, "adv_category": category, "type": type, "$text": {"$search": keyword}}
        collection = self.post_collection
        return list(collection.find(query).sort('send_time', pymongo.DESCENDING))
    
    def get_post_by_location_category_keyword(self, location, category, keyword):
        """get post messages in post_collection in post_db, by location, category, keyword"""
        #self.post_collection.create_index([("message", pymongo.TEXT)])
        collection = self.post_collection
        return list(collection.find({"location": location, "adv_category": category, "$text": {"$search": keyword}}).sort('send_time', pymongo.DESCENDING))
    
    def get_post_by_location_keyword(self, location, keyword):
        """get post messages in post_collection in post_db, by location, keyword"""
        #self.post_collection.create_index([("message", pymongo.TEXT)])
        collection = self.post_collection
        return list(collection.find({"location": location, "$text": {"$search": keyword}}).sort('send_time', pymongo.DESCENDING))

    def get_post_by_location_category(self, location, category):
        """get post messages in post_collection in post_db, by category"""
        collection = self.post_collection
        return list(collection.find({"adv_category": category, "location": location}).sort('send_time', pymongo.DESCENDING))

    def get_post_by_location(self, location):
        """get post messages in post_collection in post_db, by category"""
        collection = self.post_collection
        return list(collection.find({"location": location}).sort('send_time', pymongo.DESCENDING))      

    def get_post_by_category(self, category):
        """get post messages in post_collection in post_db, by category"""
        collection = self.post_collection
        return list(collection.find({"adv_category": category}).sort('send_time', pymongo.DESCENDING))
    
    def search_posts(self, keyword):
        """
        Searches for posts containing the keyword in the post message, index the text of message field
        of post message.
        """
        #self.post_collection.create_index([("message", pymongo.TEXT)])
        posts = self.post_collection.find({"$text": {"$search": keyword}}).sort('send_time', pymongo.DESCENDING)
        return list(posts)

    def delete_post_message(self, message_id):
        collection = self.post_collection
        return collection.delete_one({"_id": message_id})    
    
    def delete_responser_messages(self, responser_id):
        """
        Delete response messages from a specified collection that were created by a given responder_id.
        """
        # if timestamp is string date type, convert to y-m-d format
        collection = self.response_collection
        result = collection.delete_many({"responser_id": responser_id})
        return result.deleted_count

    def get_chat_messages(self, user_id, receiver_id=None):
        """get chat messages in user_id collection in chat_db, by receiver_id"""
        collection = self.chat_db[user_id]
        query = {}
        if receiver_id:
            query = {"receiver_id": receiver_id}
        return list(collection.find(query))

    def update_chat_message(self, user_id, message_id, new_data):
        collection = self.chat_db[user_id]
        return collection.update_one({"_id": message_id}, {"$set": new_data})

    def delete_chat_message(self, user_id, message_id):
        """delete chat message in user_id collection in chat_db, by message_id"""
        collection = self.chat_db[user_id]
        return collection.delete_one({"_id": message_id}) 

    def delete_old_chat_messages(self, user_id, timestamp):
        """
        Deletes messages from a specified collection that were created before a given timestamp.
        :param collection_name: Name of the MongoDB collection.
        :param timestamp: Unix timestamp. Messages older than this will be deleted.
        :return: Count of deleted messages.
        """
        # if timestamp is string date type, convert to y-m-d format
        if isinstance(timestamp, str):
            timestamp = time.mktime(time.strptime(timestamp, "%Y-%m-%d"))
        collection = self.chat_db[user_id]
        result = collection.delete_many({"send_time": {"$lt": timestamp}})
        return result.deleted_count  
    
    def delete_old_post_messages(self, timestamp):
        """
        Deletes messages from a specified collection that were created before a given timestamp.
        :param collection_name: Name of the MongoDB collection.
        :param timestamp: Unix timestamp in milliseconds or date type yy-mm-dd. Messages older than this will be deleted.
        :return: Count of deleted messages.
        """
        # if timestamp is string date type, convert to y-m-d format
        if isinstance(timestamp, str):
            timestamp = time.mktime(time.strptime(timestamp, "%Y-%m-%d"))
        collection = self.post_collection
        result = collection.delete_many({"send_time": {"$lt": timestamp}})
        return result.deleted_count
    
    def get_chat_history(self, user_a, user_b):
        """get two users chat history by user_id"""
        collection_a = self.chat_db[user_a]
        collection_b = self.chat_db[user_b]

        # Fetch messages from both collections
        messages_from_a = list(collection_a.find({"receiver_id": user_b}))
        messages_from_b = list(collection_b.find({"receiver_id": user_a}))

        # Merge the messages
        merged_messages = messages_from_a + messages_from_b

        # Convert ObjectId to string for JSON serialization
        for message in merged_messages:
            message['_id'] = str(message['_id'])

        # Sort by send_time
        sorted_messages = sorted(merged_messages, key=lambda x: x['send_time'])

        return sorted_messages
    
    def get_chat_topic_history(self, user_a, user_b, topic_id):
        """get two users chat history on common topic by topic_id"""
        collection_a = self.chat_db[user_a]
        collection_b = self.chat_db[user_b]

        # Fetch messages from both collections with the specified topic
        messages_from_a = list(collection_a.find({"receiver_id": user_b, "topic_id": topic_id}))
        messages_from_b = list(collection_b.find({"receiver_id": user_a, "topic_id": topic_id}))

        # Merge the messages
        merged_messages = messages_from_a + messages_from_b

        # Convert ObjectId to string for JSON serialization
        for message in merged_messages:
            message['_id'] = str(message['_id'])

        # Sort by send_time
        sorted_messages = sorted(merged_messages, key=lambda x: x['send_time'])

        return sorted_messages
     
    def get_user_posts_with_reply_counts(self, user_id):
        """
        Fetches all posts made by the user and counts the number of replies to each post,
        along with information about who replied and how many times.
        """
        user_posts = self.post_db.posts.find({"sender_id": user_id})
        posts_with_reply_counts = []

        for post in user_posts:
            post_id = post["_id"]

            # replies is a list of all replies to the post by message_id
            replies = list(self.response_collection.find({"message_id": post_id}))  

            # Add the post and its reply counts to the results
            posts_with_reply_counts.append({
                "post": post,
                "reply_counts": replies.count(),
            })

        return posts_with_reply_counts

    def get_user_post_replies(self, poster_id, message_id):
        """
        Fetches all replies to a post made by the message poster. This is for the poster to check
        who have replied to his post. Will get a list of replies to a post message. each
        replied message contains responser_id etc.
        """
        replies = self.response_collection.find({
            "poster_id": poster_id, 
            "message_id": message_id,
            "message_status": {"$ne": "deleted"}
        })
        return list(replies)
    
    def get_reply_message_of_post(self, poster_id, message_id):
        """
        Fetches all replies to a post from response collection, for each reply, 
        get the the last chat message from chat of responder to poster with the message, 
        which is the topic_id in chat db, if no chat message, the use the message in response collection.
        """
        replies = self.get_user_post_replies(poster_id, message_id) 
        reply_messages = []
        for reply in replies:
            responser_id = str(reply.get('responser_id'))
            # get the last message in chat_db from responser to poster
            last_message = self.chat_db[responser_id].find({
                'receiver_id': poster_id,
                'topic_id': message_id,
            }).sort('send_time', -1).limit(1)
            # Try to get the next document from the cursor
            try:
                last_message_doc = last_message.next()
                if last_message_doc:
                    reply_messages.append(last_message_doc)
                else:
                    reply_messages.append(reply)
            except StopIteration:
                # If there is no document, do nothing
                pass

        return reply_messages
        
    
    def get_interested_posts_for_user(self, user_id):
        """If the user is interested in a post message, once the user clicked the post message, 
        an interested event message including user_id(as reponder_id), post message_id, poster_id, 
        send_time, etc will be created in response collection in post_db"""
        interested_posts = self.response_collection.find({"responser_id": user_id})
        return list(interested_posts)

    def get_replies_of_all_posts(self, poster_id):
        """Get all replies to poster's messages sent by poster_id, but clicked by anyone"""
        replies = self.response_collection.find({"poster_id": poster_id})
        return list(replies)
    
    def get_replies_of_click(self, responser_id):
        """Get all replies to a post message by responser_id"""
        replies = self.response_collection.find({"responser_id": responser_id})
        return list(replies)

    def get_last_messages_for_interested_posts(self, responserId):
        """The purpose of this method is used for responser to check if there is any advertising Poster has send him 
        any message through chat. The responser must have clicked (to send) poster's message as responser, so the Poster know
        the responser is interested in the message. The user may interested into many message from different Posters, 
        so all possible messages from different db are pulled. To do this, get responser interested posts first, 
        then for each interested post, get the last message in chat_db from poster to user.
        The poster may or may not send chat message to the user, but only poster can send chat with the user."""
        # From the response collection, get all records the responser has clicked
        replies = self.get_replies_of_click(responserId)
        #print("replies:", replies)
        if replies is None:
            return []
        
        last_messages = []
        # for each one in replies, find responser_id, message_id, message_status (user response, then deleted), send_time
        for reply in replies:
            responser_id = str(reply.get('responser_id'))
            message_id = reply.get('message_id')
            message_status = str(reply.get('message_status'))
            poster_id = str(reply.get('poster_id'))
            if message_status == 'deleted':
                print("message_status is deleted")
                continue
            # set time interval, if time is more than two days, then do not show the message, time format: 2024-02-28T21:15:47.374Z
            send_time = reply.get('send_time')
            current_time = datetime.now()
            send_time = datetime.strptime(send_time, "%Y-%m-%dT%H:%M:%S.%fZ")
            time_interval = current_time - send_time
            print("current-time, send-teme, time_interval:", current_time, send_time, time_interval)
            if time_interval.days > 2:
                print("time_interval is more than 1 day")
                continue

            print("poster_id, responser_id, message_id:", poster_id, responser_id, message_id)
            # get the last message in chat_db from poster to user
            last_message = self.chat_db[poster_id].find({
                'receiver_id': responser_id,
                'topic_id': message_id,
            }).sort('send_time', -1).limit(1)
            # Try to get the next document from the cursor
            try:
                last_message_doc = last_message.next()
                if last_message_doc:
                    last_messages.append(last_message_doc)
                else:
                    print("No last message found for the post")
            except StopIteration:
                # If there is no document, do nothing
                pass
        # Return the list of last messages
        return last_messages

    def get_client_messages_for_my_posts(self, poster_id):
        """The purpose of this method is used for poster to check if there is any client has send him 
        any message through chat. The clients must have clicked (to send) poster message, so the poster know
        from the response collection in post_db, the clients are interested in the message. Then for each 
        clients interested post, get the last message in chat_db of client to poster."""
        # Get the posts the user has posted, result from response collection
        replies = self.get_replies_of_all_posts(poster_id) 
        #print("replies:", replies)
        if replies is None:
            return []
        # Initialize an empty list to store the user's messages to clients
        last_messages = []

        for reply in replies:
            responser_id = str(reply.get('responser_id'))
            message_id = reply.get('message_id')
            message_status = str(reply.get('message_status'))
            poster_id = str(reply.get('poster_id'))
            if message_status == 'deleted':
                print("message_status is deleted")
                continue

            # Sort the messages by send_time in descending order and get the first one
            last_message = self.chat_db[responser_id].find({
                'receiver_id': poster_id,
                'topic_id': message_id,
            }).sort('send_time', -1).limit(1)
            # Try to get the next document from the cursor
            try:
                last_message_doc = last_message.next()
                if last_message_doc:
                    last_messages.append(last_message_doc)
                else:
                    print("No last message found for the post")
            except StopIteration:
                # If there is no document, do nothing
                pass

        # Return the list of last messages
        return last_messages
    
    def update_message_status(self, sender_id, message_id, status): 
        collection = self.chat_db[sender_id]   
        result = collection.update_one(
            {"_id": ObjectId(message_id)},
            {"$set": {"status": status}}
        )
        return result.modified_count > 0  
    
    def close(self):
        self.client.close()

from pydantic import BaseModel, Field
from bson import ObjectId
from typing import Dict, Optional, List
from pymongo import MongoClient

class RegionModel(BaseModel):
    name: str
    region_id: str
    controller: str = Field(..., alias="controller_name")
    region_polygon: Dict

    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "name": "Flushing_region_A",
                "region_id": "Flushing-NY-11354-A",
                "controller": "John peterson",
                "region_polygon": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [-73.829, 40.759],
                            [-73.827, 40.759],
                            [-73.827, 40.757],
                            [-73.829, 40.757],
                            [-73.829, 40.759]
                        ]
                    ]
                }
            }
        }

class RegionController(BaseModel):
    id: str = Field(default_factory=lambda: str(ObjectId()))
    name: str
    email: str
    phone: str
    region_id: str
    password: str
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        json_encoders = {
            ObjectId: str,
            datetime: lambda dt: dt.isoformat()
        }

class ControllerAction(BaseModel):
    """
    Model to track controller actions for auditing
    """
    action_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    controller_id: str
    region_id: str
    action_type: str  # assign_order, reassign_order, cancel_order, etc.
    action_details: Dict = Field(default_factory=dict)
    timestamp: datetime = Field(default_factory=datetime.now)
    
    class Config:
        populate_by_name = True

class UpdateRegionModel(BaseModel):
    name: Optional[str] = None
    region_id: Optional[str] = None
    controller: Optional[str] = None
    region_polygon: Optional[Dict] = None

class RegionMongoDB:
    def __init__(self, uri: str):
        self.client = MongoClient(uri)
        self.db = self.client['region_db']
        self.collection = self.db['regions']
        self.controllers_collection = self.db['controllers']
        self.controller_actions_collection = self.db['controller_actions']
        self._create_indexes()

    def _create_indexes(self):
        # Create a 2dsphere index on the region_polygon field for geospatial queries
        self.collection.create_index([("region_polygon", "2dsphere")], name="region_polygon_2dsphere")
        
        # Create indexes for controllers collection
        self.controllers_collection.create_index([("controller_id", pymongo.ASCENDING)], unique=True)
        self.controllers_collection.create_index([("email", pymongo.ASCENDING)], unique=True)
        
        # Create indexes for controller actions collection
        self.controller_actions_collection.create_index([("controller_id", pymongo.ASCENDING)])
        self.controller_actions_collection.create_index([("region_id", pymongo.ASCENDING)])
        self.controller_actions_collection.create_index([("timestamp", pymongo.DESCENDING)])

    def create_region(self, region: RegionModel) -> str:
        result = self.collection.insert_one(region.model_dump(by_alias=True))
        return region.region_id
    
    def get_region(self, region_id: str) -> Optional[RegionModel]:
        region_data = self.collection.find_one({"region_id": region_id})
        if region_data:
            return RegionModel(**region_data)
        return None

    def update_region(self, region_id: str, update_data: RegionModel) -> bool:
        update_dict = update_data.model_dump(exclude_unset=True)
        if update_dict:
            result = self.collection.update_one({"region_id": region_id}, {"$set": update_dict})
            return result.modified_count > 0
        return False
    
    def update_region_polygon(self, region_id: str, region_polygon: Dict) -> bool:
        update_dict = {"region_polygon": region_polygon}
        result = self.collection.update_one({"region_id": region_id}, {"$set": update_dict})
        return result.modified_count > 0

    def delete_region(self, region_id: str) -> bool:
        result = self.collection.delete_one({"region_id": region_id})
        return result.deleted_count > 0

    def list_regions(self) -> List[RegionModel]:
        regions = self.collection.find()
        return [RegionModel(**region) for region in regions]
    
    def find_region_by_geo_location(self, longitude: float, latitude: float) -> Optional[RegionModel]:
        """given a geo location, find the region that contains the location"""
        region = self.collection.find_one({
            "region_polygon": {
                "$geoIntersects": {
                    "$geometry": {
                        "type": "Point",
                        "coordinates": [longitude, latitude]
                    }
                }
            }
        })
        if region:
            return RegionModel(**region)
        return None
    
    def get_region_id_by_geo_location(self, longitude: float, latitude: float) -> Optional[str]:
        """given a geo location, find the region that contains the location"""
        region = self.collection.find_one({
            "region_polygon": {
                "$geoIntersects": {
                    "$geometry": {
                        "type": "Point",
                        "coordinates": [longitude, latitude]
                    }
                }
            }
        })
        if region:
            return region.get("region_id")
        return "unknown"

    def get_regions_nearby(self, longitude: float, latitude: float, max_distance: int) -> List[RegionModel]:
        """
        Find regions that are within a certain distance of a point using MongoDB's $near operator.
        
        Args:
            longitude: The longitude coordinate
            latitude: The latitude coordinate
            max_distance: Maximum distance in meters
            
        Returns:
            List of RegionModel objects representing regions near the specified point
        """
        # Use $near with the specified max_distance as it's the most efficient query for this use case
        # Based on the debug output, this query returns all regions correctly
        regions = list(self.collection.find({
            "region_polygon": {
                "$near": {
                    "$geometry": {
                        "type": "Point",
                        "coordinates": [longitude, latitude]
                    },
                    "$maxDistance": max_distance
                }
            }
        }))
        
        return [RegionModel(**region) for region in regions]
        
    async def update_controller(self, controller_id: str, update_data: dict) -> Optional[dict]:
        """Update a region controller"""
        # Remove None values
        update_data = {k: v for k, v in update_data.items() if v is not None}
        
        if "password" in update_data:
            update_data["password"] = pwd_context.hash(update_data["password"])
            
        update_data["updated_at"] = datetime.utcnow()
        
        result = await self.controller_collection.update_one(
            {"_id": ObjectId(controller_id)},
            {"$set": update_data}
        )
        
        if result.modified_count:
            return await self.get_controller(controller_id)
        return None
        
    async def delete_controller(self, controller_id: str) -> bool:
        """Delete a region controller"""
        result = await self.controller_collection.delete_one({"_id": ObjectId(controller_id)})
        return result.deleted_count > 0
        
    async def list_controllers(self, skip: int = 0, limit: int = 100) -> List[dict]:
        """List all region controllers"""
        controllers = await self.controller_collection.find().skip(skip).limit(limit).to_list(length=limit)
        for controller in controllers:
            controller["_id"] = str(controller["_id"])
        return controllers
        
    async def assign_region(self, controller_id: str, region_id: str) -> Optional[dict]:
        """Assign a region to a controller"""
        # Check if region exists
        region = await self.region_collection.find_one({"_id": ObjectId(region_id)})
        if not region:
            raise ValueError("Region not found")
            
        # Check if controller exists
        controller = await self.get_controller(controller_id)
        if not controller:
            raise ValueError("Controller not found")
            
        # Update controller with region assignment
        update_data = {
            "region_id": region_id,
            "is_active": True,
            "updated_at": datetime.utcnow()
        }
        
        result = await self.controller_collection.update_one(
            {"_id": ObjectId(controller_id)},
            {"$set": update_data}
        )
        
        if result.modified_count:
            return await self.get_controller(controller_id)
        return None
        
    async def unassign_region(self, controller_id: str) -> Optional[dict]:
        """Unassign a region from a controller"""
        update_data = {
            "region_id": None,
            "is_active": False,
            "updated_at": datetime.utcnow()
        }
        
        result = await self.controller_collection.update_one(
            {"_id": ObjectId(controller_id)},
            {"$set": update_data}
        )
        
        if result.modified_count:
            return await self.get_controller(controller_id)
        return None
        
    async def get_controllers_by_region(self, region_id: str) -> List[dict]:
        """Get all controllers assigned to a specific region"""
        controllers = await self.controller_collection.find({"region_id": region_id}).to_list(length=None)
        for controller in controllers:
            controller["_id"] = str(controller["_id"])
        return controllers

    async def create_controller(self, controller_data: dict) -> str:
        """Create a new region controller"""
        try:
            # Hash the password
            controller_data["password"] = self.hash_password(controller_data["password"])
            
            # Create controller document
            controller = RegionController(**controller_data)
            result = self.controller_collection.insert_one(controller.dict())
            return str(result.inserted_id)
        except Exception as e:
            print(f"Error creating controller: {str(e)}")
            raise ValueError(f"Error creating controller: {str(e)}")

    async def get_controller(self, controller_id: str) -> Optional[dict]:
        """Get a controller by ID"""
        try:
            controller = await self.controllers_collection.find_one({"_id": ObjectId(controller_id)})
            if controller:
                controller["_id"] = str(controller["_id"])
            return controller
        except Exception as e:
            raise Exception(f"Error getting controller: {str(e)}")

    def get_controller_by_email(self, email: str) -> Optional[dict]:
        """Get a controller by email"""
        try:
            controller = self.controllers_collection.find_one({"email": email})
            if controller:
                controller["_id"] = str(controller["_id"])
            return controller
        except Exception as e:
            raise Exception(f"Error getting controller by email: {str(e)}")

    async def update_controller(self, controller_id: str, update_data: dict) -> Optional[dict]:
        """Update a controller's information"""
        try:
            # Remove None values
            update_data = {k: v for k, v in update_data.items() if v is not None}
            
            # Hash password if provided
            if "password" in update_data:
                update_data["hashed_password"] = pwd_context.hash(update_data["password"])
                del update_data["password"]
            
            update_data["updated_at"] = datetime.utcnow()
            
            result = await self.controllers_collection.update_one(
                {"_id": ObjectId(controller_id)},
                {"$set": update_data}
            )
            
            if result.modified_count:
                return await self.get_controller(controller_id)
            return None
        except Exception as e:
            raise Exception(f"Error updating controller: {str(e)}")

    async def delete_controller(self, controller_id: str) -> bool:
        """Delete a controller"""
        try:
            result = await self.controllers_collection.delete_one({"_id": ObjectId(controller_id)})
            return result.deleted_count > 0
        except Exception as e:
            raise Exception(f"Error deleting controller: {str(e)}")

    async def list_controllers(self, skip: int = 0, limit: int = 100) -> List[dict]:
        """List all controllers with pagination"""
        try:
            controllers = await self.controllers_collection.find().skip(skip).limit(limit).to_list(length=limit)
            for controller in controllers:
                controller["_id"] = str(controller["_id"])
            return controllers
        except Exception as e:
            raise Exception(f"Error listing controllers: {str(e)}")

    async def assign_region(self, controller_id: str, region_id: str) -> Optional[dict]:
        """Assign a region to a controller"""
        try:
            # Check if region exists
            region = await self.collection.find_one({"region_id": region_id})
            if not region:
                raise ValueError("Region not found")
            
            # Check if controller exists
            controller = await self.get_controller(controller_id)
            if not controller:
                raise ValueError("Controller not found")
            
            # Update controller with region assignment
            update_data = {
                "region_id": region_id,
                "is_active": True,
                "updated_at": datetime.utcnow()
            }
            
            result = await self.controllers_collection.update_one(
                {"_id": ObjectId(controller_id)},
                {"$set": update_data}
            )
            
            if result.modified_count:
                return await self.get_controller(controller_id)
            return None
        except Exception as e:
            raise Exception(f"Error assigning region: {str(e)}")

    async def unassign_region(self, controller_id: str) -> Optional[dict]:
        """Unassign a region from a controller"""
        try:
            update_data = {
                "region_id": None,
                "is_active": False,
                "updated_at": datetime.utcnow()
            }
            
            result = await self.controllers_collection.update_one(
                {"_id": ObjectId(controller_id)},
                {"$set": update_data}
            )
            
            if result.modified_count:
                return await self.get_controller(controller_id)
            return None
        except Exception as e:
            raise Exception(f"Error unassigning region: {str(e)}")

    async def get_controllers_by_region(self, region_id: str) -> List[dict]:
        """Get all controllers assigned to a specific region"""
        try:
            controllers = await self.controllers_collection.find({"region_id": region_id}).to_list(length=None)
            for controller in controllers:
                controller["_id"] = str(controller["_id"])
            return controllers
        except Exception as e:
            raise Exception(f"Error getting controllers by region: {str(e)}")

class OrderDetails(BaseModel):
    order_uid: str
    customer_info: Any  # This can be any object containing the real customer information
    business_info: Any  # This can be any object containing the real business information
    order_type: str = "DINE_IN/DELIVERY/PICKUP"
    order_items: List[str]
    subtotal: float
    tax_rate: float
    tax_amount: float
    discount_amount: float
    tip_amount: float
    delivery_charge: float
    total: float
    created_at: datetime
    order_status: str = "PENDING/CONFIRMED/COMPLETED/CANCELLED"
    payment_status: str = "PAID/UNPAID"
    payment_method: str = "CASH/CARD"

class Order(BaseModel):
    order_id: Optional[str] = Field(default=None)
    created_at: Optional[str] = Field(default=None)
    order_info: Optional[Dict] = Field(default=None)

    unique_id: str
    business_id: str
    server_name: str
    total_item: int    
    order_tracing_status: str = "SENT/ACCEPTED/READY/DRIVER-ASSIGNED/PIKED-UP/DELIVERED"
    other_charge: Dict
    order_time: int       # Epoch milliseconds
    tax_rate: float
    order_status: str
    update_time: int      # Epoch milliseconds.
    driver: str
    payment: Dict
    customer_info: Dict
    order_id: Dict       # E.g.: {"number": 2, "prefix": "", "suffix": ""}
    order_type: str    # in constance with ORDER_TYPE, use PICK_UP OR DELIVERY
    business_info: Dict
    order_items: List[Dict]
    coupon: Dict
    total: float
    payment_type: str

    class Config:
        extra = "ignore"

class GeoLocation(BaseModel):
    lat: float
    lng: float

class PackageSize(BaseModel):
    """Package dimensions and weight for logistics planning"""
    width: float  # in cm
    height: float  # in cm
    length: float  # in cm
    weight: float  # in kg
from typing import Optional, Dict, List, Any
from pydantic import BaseModel, Field
from datetime import datetime
import uuid
from bson import ObjectId
from pymongo import MongoClient, GEOSPHERE

class OrderPackageLogEntry(BaseModel):
    """Comprehensive log entry for tracking order package lifecycle events"""
    log_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    timestamp: datetime = Field(default_factory=datetime.now)
    event_source: str = "RESTAURANT/DRIVER/CONTROLLER/SYSTEM"
    event_source_id: str = "BUSINESS_ID/DRIVER_ID/REGION_ID/SYSTEM_ID"
    event_source_name: str = "RESTAURANT_NAME/DRIVER_NAME/CONTROLLER_NAME/SYSTEM_NAME"
    order_status: str = "ORDER_RECEIVED/ORDER_CANCELLED/ORDER_REASSIGNED/ORDER_DELIVERED/ORDER_PICKED_UP/ORDER_ON_DELIVERY"
    package_status: str = "NEW/ASSIGNED/PICKED_UP/ON_DELIVERY/DELIVERED/CANCELLED"
    package_location: Optional[Dict] = None  # Current location when event occurred
    event_notes: Optional[str] = None  # Human readable description of the event
    event_metadata: Optional[Dict] = None  # Additional event-specific data (proof of delivery, etc.)
    
    # Additional data
    notes: Optional[str] = None  # Human readable description
    metadata: Optional[Dict] = None  # Additional event-specific data (proof of delivery, etc.)
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class OrderPackage(BaseModel):
    """Model for handling order logistics (pickup/delivery)"""
    order_package_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    unique_id: str  # Original order's unique_id
    order_id: Optional[str] = None  # Reference to the original order
    order_info: Dict  # Detailed order information for restaurant and driver
    region_id: str  # Region for restaurant grouping
    business_id: str  # Restaurant ID
    customer_id: Optional[str] = None  # Customer ID may be absent in some test scenarios
    package_type: str  # "DELIVERY" or "PICKUP"
    
    # Package details for logistics
    package_size: Optional[PackageSize] = Field(
        default_factory=lambda: PackageSize(
            width=10.0,  # Default size for a standard food delivery bag
            height=10.0,
            length=10.0,
            weight=1.0
        )
    )
    delivery_charge: float = 0.0
    order_total: float = 0.0 # total amount of the order plus delivery charge
    priority: int = 0  # Higher number = higher priority
    
    # Location information
    pickup_location: GeoLocation
    delivery_location: Optional[GeoLocation] = None  # None for pickup orders
    current_location: Optional[GeoLocation] = None  # For tracking
    
    # Address information (accept either plain string or structured dict)
    pickup_address: Union[str, Dict]
    delivery_address: Optional[Union[str, Dict]] = None
    
    # Timing information
    created_at: datetime = Field(default_factory=datetime.now)
    pickup_time: Optional[datetime] = None
    delivery_time: Optional[datetime] = None
    estimated_delivery_time: Optional[datetime] = None
    
    # Status tracking - Restaurant order processing workflow
    order_status: str = "NEW"  # NEW, RECEIVED, IN_PROCESSING, READY, COMPLETED, CANCELLED (managed by restaurant)
    
    # Status tracking - Delivery/logistics workflow (managed by controller/driver)
    package_status: str = "NEW"  # NEW, ASSIGNED, PICKED_UP, ON_DELIVERY, DELIVERED, CANCELLED
    
    driver_id: Optional[str] = None
    driver_info: Optional[Dict] = None  # Basic driver info for tracking
    
    # Comprehensive order package log
    package_log: List[OrderPackageLogEntry] = Field(default_factory=list)
    
    # Additional info
    notes: Optional[str] = None
    customer_info: Optional[Dict] = None  # Basic customer info for delivery
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

class Address(BaseModel):
    street: str
    city: str
    state: str
    zipCode: str

class Driver(BaseModel):
    driver_id: str
    region_id: Optional[str] = None  # Optional since it will be assigned during approval
    name: str
    email: str
    phone: str
    address: Optional[Address] = None  # New field for address details
    driver_location: Optional[GeoLocation] = None
    status: str = "PENDING"  # PENDING, APPROVED, REJECTED, AVAILABLE, BUSY, OFFLINE
    timestamp: datetime
    driver_info: Optional[Dict] = None
    resume_url: Optional[str] = None  # URL to the driver's resume
    avatar_url: Optional[str] = None  # URL to the driver's profile picture
    approval_status: str = "PENDING"  # PENDING, APPROVED, REJECTED
    approval_date: Optional[datetime] = None
    approved_by: Optional[str] = None  # Admin ID who approved/rejected the driver
    rejection_reason: Optional[str] = None  # Reason if driver was rejected
    driver_vehicle: Optional[Dict] = None  # Vehicle information


class DeliveryTransaction(BaseModel):
    id: Optional[ObjectId] = Field(alias="_id", default=None)
    transaction_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    customer_id: str
    business_id: str
    driver_id: str
    region_id: str

    # Financial breakdown
    total_order_amount: float       # Paid by customer
    restaurant_payout: float        # What the restaurant earns
    driver_fee: float               # What the driver earns
    platform_commission: float      # What your platform takes
    tax: float                      # Optional, depending on location
    tip: Optional[float] = 0.0      # Optional tips to driver
    delivery_fee: float = 0.0       # Delivery fee charged to customer

    # Payment information
    payment_method: str             # e.g., 'card', 'cash', 'online'
    payment_status: str             # 'paid', 'pending', 'failed', 'refunded'
    payment_processor: Optional[str] = None  # e.g., 'stripe', 'paypal'
    payment_reference: Optional[str] = None  # External payment reference

    # Timing
    created_at: datetime = Field(default_factory=datetime.utcnow)
    paid_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    settled_at: Optional[datetime] = None  # When funds were distributed

    # Additional metadata
    notes: Optional[str] = None
    refund_reason: Optional[str] = None
    refund_amount: Optional[float] = None

    class Config:
        json_encoders = {ObjectId: str}
        arbitrary_types_allowed = True

class PaymentTransaction(BaseModel):
    """Separate model for payment processor transactions"""
    id: Optional[ObjectId] = Field(alias="_id", default=None)
    payment_transaction_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    delivery_transaction_id: str  # Reference to DeliveryTransaction
    order_package_id: str
    
    # Reference to original payment transaction (for tips, additional charges, etc.)
    original_payment_transaction_id: Optional[str] = None  # For additional payments like tips
    
    # Payment processor details
    payment_processor: str  # 'stripe', 'paypal', 'square', 'apple_pay', 'google_pay'
    processor_transaction_id: str  # External processor's transaction ID
    processor_payment_intent_id: Optional[str] = None  # For Stripe
    processor_charge_id: Optional[str] = None  # For Stripe
    
    # Payment method details
    payment_method: str  # 'card', 'apple_pay', 'google_pay', 'cash'
    payment_method_details: Dict = Field(default_factory=dict)  # {
        # "card_brand": "visa",
        # "card_last4": "4242",
        # "card_country": "US",
        # "wallet_type": "apple_pay"
    #}
    
    # Amount and currency
    amount: float
    currency: str = "usd"
    processing_fee: float = 0.0  # Payment processor fee
    
    # Status tracking
    status: str = "pending"  # pending, succeeded, failed, canceled, refunded, partially_refunded
    failure_reason: Optional[str] = None
    failure_code: Optional[str] = None
    
    # Timing
    created_at: datetime = Field(default_factory=datetime.utcnow)
    processed_at: Optional[datetime] = None
    failed_at: Optional[datetime] = None
    refunded_at: Optional[datetime] = None
    
    # Refund information
    refund_amount: Optional[float] = None
    refund_reason: Optional[str] = None
    refund_status: Optional[str] = None  # pending, succeeded, failed
    
    # Metadata
    metadata: Dict = Field(default_factory=dict)  # Additional processor-specific data
    customer_id: Optional[str] = None
    customer_email: Optional[str] = None
    customer_name: Optional[str] = None
    
    class Config:
        json_encoders = {ObjectId: str}
        arbitrary_types_allowed = True

class RefundTransaction(BaseModel):
    """Model for tracking refunds separately - Updated to match Stripe refund structure"""
    id: Optional[ObjectId] = Field(alias="_id", default=None)
    refund_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    payment_transaction_id: str
    delivery_transaction_id: str
    order_package_id: str
    
    # Stripe refund fields (matching Stripe API response)
    stripe_refund_id: Optional[str] = None  # Stripe refund ID (e.g., "re_3Rrlru2LDPO9ECru1FYkl9KK")
    stripe_charge_id: Optional[str] = None  # Stripe charge ID (e.g., "ch_3Rrlru2LDPO9ECru16aR1ZcT")
    stripe_payment_intent_id: Optional[str] = None  # Stripe payment intent ID (e.g., "pi_3Rrlru2LDPO9ECru1j6rumIO")
    stripe_balance_transaction_id: Optional[str] = None  # Stripe balance transaction ID (e.g., "txn_3Rrlru2LDPO9ECru1ueQT989")
    
    # Refund details
    refund_amount: float
    refund_reason: str  # Stripe reason: 'duplicate', 'fraudulent', 'requested_by_customer'
    stripe_reason: Optional[str] = None  # The actual Stripe reason used
    refund_type: str = "full"  # 'full', 'partial'
    refund_method: str = "original_payment_method"  # 'original_payment_method', 'store_credit', 'cash'
    currency: str = "usd"
    
    # Status
    status: str = "pending"  # pending, succeeded, failed
    failure_reason: Optional[str] = None
    
    # Timing
    created_at: datetime = Field(default_factory=datetime.utcnow)
    processed_at: Optional[datetime] = None
    failed_at: Optional[datetime] = None
    stripe_created: Optional[int] = None  # Stripe timestamp
    
    # Processor details
    processor_refund_id: Optional[str] = None
    refund_receipt_url: Optional[str] = None
    
    # Stripe metadata
    stripe_metadata: Optional[Dict] = None  # Stripe metadata (e.g., {"refund_reason": "requested_by_customer"})
    stripe_destination_details: Optional[Dict] = None  # Stripe destination details for refund
    
    # Metadata
    notes: Optional[str] = None
    processed_by: Optional[str] = None  # admin_id or system
    
    class Config:
        json_encoders = {ObjectId: str}
        arbitrary_types_allowed = True

class AccountingEntry(BaseModel):
    """Model for double-entry bookkeeping"""
    id: Optional[ObjectId] = Field(alias="_id", default=None)
    entry_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    delivery_transaction_id: str
    payment_transaction_id: Optional[str] = None
    
    # Double-entry accounting
    debit_account: str  # 'cash', 'accounts_receivable', 'revenue', 'expenses'
    credit_account: str
    debit_amount: float
    credit_amount: float
    
    # Transaction details
    entry_type: str  # 'sale', 'refund', 'fee', 'payout', 'commission'
    description: str
    
    # Timing
    created_at: datetime = Field(default_factory=datetime.utcnow)
    posted_at: Optional[datetime] = None
    
    # Metadata
    reference: Optional[str] = None
    notes: Optional[str] = None
    
    class Config:
        json_encoders = {ObjectId: str}
        arbitrary_types_allowed = True

# Fault Tolerance Models
class CancellationRequest(BaseModel):
    """Request model for enhanced order cancellation"""
    order_package_id: str
    cancellation_reason: str
    cancelled_by: str  # customer/restaurant/controller/driver
    cancellation_source: str  # web/app/phone/system
    refund_amount: Optional[float] = None
    notes: Optional[str] = None

class CancellationValidation(BaseModel):
    """Validation result for cancellation requests"""
    allowed: bool
    reason: Optional[str] = None
    refund_amount: Optional[float] = None
    requires_approval: bool = False

class CancellationInfo(BaseModel):
    """Enhanced cancellation tracking"""
    cancellation_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    cancelled_by: str  # customer/restaurant/controller/driver
    cancellation_source: str  # web/app/phone/system
    cancellation_reason: str
    refund_amount: Optional[float] = None
    refund_status: str = "pending"  # pending/processed/failed
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    processed_at: Optional[datetime] = None

class EmergencyEvent(BaseModel):
    """Emergency event tracking"""
    emergency_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    driver_id: str
    emergency_type: str  # accident/medical/vehicle/communication/weather
    emergency_location: GeoLocation
    detected_at: datetime = Field(default_factory=datetime.utcnow)
    response_protocol: str  # immediate_reassign/contact_driver/wait/escalate
    status: str = "detected"  # detected/responding/resolved
    backup_driver_id: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None

class DeliveryVerification(BaseModel):
    """Delivery verification tracking"""
    verification_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    driver_id: str
    delivery_location: GeoLocation
    delivery_timestamp: datetime = Field(default_factory=datetime.utcnow)
    customer_signature: Optional[str] = None
    photo_proof: Optional[str] = None
    customer_rating: Optional[float] = None
    delivery_notes: Optional[str] = None
    verification_status: str = "pending"  # pending/verified/disputed
    location_accuracy: float  # distance from expected delivery location
    customer_confirmed: bool = False
    customer_confirmation_time: Optional[datetime] = None

class DeliveryDispute(BaseModel):
    """Delivery dispute tracking"""
    dispute_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str
    customer_id: str
    driver_id: str
    dispute_type: str  # wrong_location/wrong_item/damaged/late/other
    dispute_reason: str
    customer_evidence: Optional[str] = None  # photo/description
    driver_response: Optional[str] = None
    control_panel_decision: Optional[str] = None
    resolution: Optional[str] = None  # refund/redelivery/compensation/none
    resolution_amount: Optional[float] = None
    status: str = "open"  # open/under_review/resolved
    created_at: datetime = Field(default_factory=datetime.utcnow)
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[str] = None

class Survey(BaseModel):
    """Survey model for customer ratings and comments"""
    survey_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_package_id: str  # Reference to the order package
    customer_id: Optional[str] = None  # Customer who submitted the survey (optional for anonymous surveys)
    driver_id: Optional[str] = None  # Driver who delivered the order
    business_id: str  # Restaurant that made the food
    
    # Survey type and target
    survey_type: str = "DRIVER/RESTAURANT"  # Type of survey
    target_type: str = "DRIVER/RESTAURANT"  # Who is being rated
    
    # Rating and feedback
    rating: float  # 1-5 star rating
    comment: Optional[str] = None  # Customer's comment
    rating_categories: Optional[Dict[str, float]] = None  # Detailed ratings (e.g., {"food_quality": 4.5, "delivery_speed": 4.0})
    
    # Survey metadata
    submitted_at: datetime = Field(default_factory=datetime.now)
    survey_source: str = "CUSTOMER_DASHBOARD"  # Where survey was submitted from
    is_anonymous: bool = False  # Whether customer chose to remain anonymous
    
    # Additional metadata
    order_total: Optional[float] = None  # Order total for context
    delivery_time: Optional[float] = None  # Delivery time in minutes
    food_quality_score: Optional[float] = None  # Specific food quality rating
    delivery_service_score: Optional[float] = None  # Specific delivery service rating
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat() if v else None
        }

class SurveyResponse(BaseModel):
    """Response model for survey submission"""
    survey_id: str
    success: bool
    message: str
    survey_data: Optional[Dict] = None

class SurveySummary(BaseModel):
    """Summary model for survey statistics"""
    target_id: str  # driver_id or business_id
    target_type: str  # "DRIVER" or "RESTAURANT"
    total_surveys: int
    average_rating: float
    rating_distribution: Dict[str, int]  # {"1": 5, "2": 10, "3": 20, "4": 30, "5": 35}
    recent_comments: List[Dict]  # Recent comments with dates
    improvement_areas: List[str]  # Areas that need improvement based on low ratings

class OrderModule:
    """Module for handling order and order package operations"""
    def __init__(self, uri: str):
        self.client = MongoClient(uri)
        self.db = self.client['menu_fastapi']
        self.orders = self.db['orders']
        self.order_packages = self.db['order_packages']
        self.delivery_transactions = self.db['delivery_transactions']
        self.payment_transactions = self.db['payment_transactions']
        self.refund_transactions = self.db['refund_transactions']
        self.accounting_entries = self.db['accounting_entries']
        # New collections for fault tolerance
        self.cancellation_logs = self.db['cancellation_logs']
        self.emergency_events = self.db['emergency_events']
        self.delivery_verifications = self.db['delivery_verifications']
        self.delivery_disputes = self.db['delivery_disputes']
        # Survey collection for customer ratings and comments
        self.surveys = self.db['surveys']
        self._create_indexes()

    def _create_indexes(self):
        """Create necessary indexes for efficient querying"""
        # Orders collection indexes
        self.orders.create_index("unique_id", unique=True)
        self.orders.create_index("business_id")
        self.orders.create_index("order_type")
        self.orders.create_index("order_status")
        self.orders.create_index("created_at")
        
        # Order packages collection indexes
        self.order_packages.create_index("order_package_id", unique=True)
        self.order_packages.create_index("order_id")
        self.order_packages.create_index("unique_id")
        self.order_packages.create_index("region_id")
        self.order_packages.create_index("business_id")
        self.order_packages.create_index("driver_id")
        self.order_packages.create_index("package_status")
        self.order_packages.create_index("created_at")
        
        # Geospatial indexes for location-based queries
        self.order_packages.create_index([("pickup_location", GEOSPHERE)])
        self.order_packages.create_index([("delivery_location", GEOSPHERE)])
        self.order_packages.create_index([("current_location", GEOSPHERE)])
        
        # Payment transactions collection indexes
        self.payment_transactions.create_index("payment_transaction_id", unique=True)
        self.payment_transactions.create_index("order_package_id")
        self.payment_transactions.create_index("delivery_transaction_id")
        self.payment_transactions.create_index("original_payment_transaction_id")  # For additional payments
        self.payment_transactions.create_index("processor_transaction_id")
        self.payment_transactions.create_index("status")
        self.payment_transactions.create_index("created_at")
        
        # Refund transactions collection indexes
        self.refund_transactions.create_index("refund_id", unique=True)
        self.refund_transactions.create_index("payment_transaction_id")
        self.refund_transactions.create_index("order_package_id")
        self.refund_transactions.create_index("status")
        self.refund_transactions.create_index("created_at")
        
        # Accounting entries collection indexes
        self.accounting_entries.create_index("entry_id", unique=True)
        self.accounting_entries.create_index("delivery_transaction_id")
        self.accounting_entries.create_index("payment_transaction_id")
        self.accounting_entries.create_index("entry_type")
        self.accounting_entries.create_index("created_at")
        
        # Cancellation logs collection indexes
        self.cancellation_logs.create_index("cancellation_id", unique=True)
        self.cancellation_logs.create_index("order_package_id")
        self.cancellation_logs.create_index("cancelled_by")
        self.cancellation_logs.create_index("refund_status")
        self.cancellation_logs.create_index("created_at")
        
        # Emergency events collection indexes
        self.emergency_events.create_index("emergency_id", unique=True)
        self.emergency_events.create_index("order_package_id")
        self.emergency_events.create_index("driver_id")
        self.emergency_events.create_index("emergency_type")
        self.emergency_events.create_index("status")
        self.emergency_events.create_index("detected_at")
        
        # Delivery verifications collection indexes
        self.delivery_verifications.create_index("verification_id", unique=True)
        self.delivery_verifications.create_index("order_package_id")
        self.delivery_verifications.create_index("driver_id")
        self.delivery_verifications.create_index("verification_status")
        self.delivery_verifications.create_index("delivery_timestamp")
        
        # Delivery disputes collection indexes
        self.delivery_disputes.create_index("dispute_id", unique=True)
        self.delivery_disputes.create_index("order_package_id")
        self.delivery_disputes.create_index("customer_id")
        self.delivery_disputes.create_index("driver_id")
        self.delivery_disputes.create_index("dispute_type")
        self.delivery_disputes.create_index("status")
        self.delivery_disputes.create_index("created_at")
        
        # Surveys collection indexes
        self.surveys.create_index("survey_id", unique=True)
        self.surveys.create_index("order_package_id")
        self.surveys.create_index("customer_id")
        self.surveys.create_index("driver_id")
        self.surveys.create_index("business_id")
        self.surveys.create_index("target_type")
        self.surveys.create_index("rating")
        self.surveys.create_index("submitted_at")
        self.surveys.create_index([("driver_id", 1), ("target_type", 1)])  # For driver ratings
        self.surveys.create_index([("business_id", 1), ("target_type", 1)])  # For restaurant ratings

    def create_order(self, order: Order) -> str:
        """Create a new order"""
        order_dict = order.model_dump()
        result = self.orders.insert_one(order_dict)
        return str(result.inserted_id)

    def get_order(self, unique_id: str) -> Optional[Order]:
        """Get an order by its unique_id"""
        order_dict = self.orders.find_one({"unique_id": unique_id})
        return Order(**order_dict) if order_dict else None

    def update_order(self, unique_id: str, update_data: Dict) -> bool:
        """Update an existing order"""
        update_data["updated_at"] = datetime.now()
        result = self.orders.update_one(
            {"unique_id": unique_id},
            {"$set": update_data}
        )
        return result.modified_count > 0

    def create_order_package(self, package: OrderPackage) -> str:
        """Create a new order package"""
        package_dict = package.model_dump()
        # Ensure order_package_id exists in case it wasn't set
        if "order_package_id" not in package_dict:
            package_dict["order_package_id"] = str(uuid.uuid4())
        result = self.order_packages.insert_one(package_dict)
        return str(result.inserted_id)

    def get_order_package(self, order_package_id: str) -> Optional[Dict]:
        """Get a package by its ID as a dictionary"""
        package_dict = self.order_packages.find_one({"order_package_id": order_package_id})
        return package_dict if package_dict else None
        
    def get_order_package_object(self, order_package_id: str) -> Optional[OrderPackage]:
        """Get a package by its ID as an OrderPackage object"""
        package_dict = self.get_order_package(order_package_id)
        return OrderPackage(**package_dict) if package_dict else None

    def get_order_package_by_unique_id(self, unique_id: str) -> Optional[OrderPackage]:
        """Get a package by the original order's unique_id"""
        package_dict = self.order_packages.find_one({"unique_id": unique_id})
        return OrderPackage(**package_dict) if package_dict else None

    def update_order_package(self, order_package_id: str, update_data: Dict) -> bool:
        """Update an existing order package"""
        update_data["updated_at"] = datetime.now()
        result = self.order_packages.update_one(
            {"order_package_id": order_package_id},
            {"$set": update_data}
        )
        return result.modified_count > 0
    
    def update_package_status_location(self, order_package_id: str, status: str, 
                            current_location: Optional[GeoLocation] = None) -> bool:
        """Update package status and optionally its current location"""
        update_data = {
            "package_status": status,
            "updated_at": datetime.now()
        }
        if current_location:
            update_data["current_location"] = current_location.model_dump()
        
        result = self.order_packages.update_one(
            {"order_package_id": order_package_id},
            {"$set": update_data}
        )
        return result.modified_count > 0
    
    def update_order_status(self, order_package_id: str, status: str) -> bool:
        """Update order status for restaurant order processing workflow"""
        update_data = {
            "order_status": status,
            "updated_at": datetime.now()
        }
        
        result = self.order_packages.update_one(
            {"order_package_id": order_package_id},
            {"$set": update_data}
        )
        return result.modified_count > 0
    
    def cancel_package(self, order_package_id: str, reason: str) -> bool:
        """Cancel a package"""
        result = self.order_packages.update_one(
            {"order_package_id": order_package_id},
            {"$set": {"package_status": "CANCELLED", "cancellation_reason": reason}}
        )
        return result.modified_count > 0

    def assign_driver(self, order_package_id: str, driver_id: str, driver_info: Optional[Dict] = None) -> bool:
        """Assign a driver to a package"""
        driver_info = driver_info or {}
        result = self.order_packages.update_one(
            {"order_package_id": order_package_id},
            {
                "$set": {
                    "driver_id": driver_id,
                    "driver_info": driver_info,
                    "package_status": "ASSIGNED",
                    "updated_at": datetime.now()
                }
            }
        )
        return result.modified_count > 0

    def get_packages_by_region(self, region_id: str,
                             start_date: Optional[datetime] = None,
                             end_date: Optional[datetime] = None) -> List[OrderPackage]:
        """Get packages for a region with optional filters"""
        query = {"region_id": region_id}
        
        if start_date and end_date:
            query["created_at"] = {"$gte": start_date, "$lte": end_date}
        
        packages = list(self.order_packages.find(query))
        return [OrderPackage(**p) for p in packages]

    def get_packages_by_business(self, business_id: str,
                               status: Optional[str] = None,
                               start_date: Optional[datetime] = None,
                               end_date: Optional[datetime] = None) -> List[OrderPackage]:
        """Get packages for a business with optional filters"""
        query = {"business_id": business_id}
        
        if status:
            query["package_status"] = status
        if start_date and end_date:
            query["created_at"] = {"$gte": start_date, "$lte": end_date}
        
        packages = list(self.order_packages.find(query))
        return [OrderPackage(**p) for p in packages]

    def find_available_packages(self, location: GeoLocation, 
                              max_distance: float = 5000,
                              vehicle_type: str = "CAR") -> List[OrderPackage]:
        """Find available packages near a location, considering vehicle type"""
        query = {
            "package_status": "CREATED",
            "pickup_location": {
                "$near": {
                    "$geometry": {
                        "type": "Point",
                        "coordinates": [location.lng, location.lat]
                    },
                    "$maxDistance": max_distance
                }
            }
        }
        
        # For bike/motorcycle, only return single packages
        if vehicle_type in ["BIKE", "MOTORCYCLE"]:
            query["package_size.weight"] = {"$lte": 5.0}  # Example weight limit
        
        packages = list(self.order_packages.find(query))
        return [OrderPackage(**p) for p in packages]

    def get_driver_packages(self, driver_id: str, 
                          status: Optional[str] = None) -> List[OrderPackage]:
        """Get packages assigned to a driver"""
        query = {"driver_id": driver_id}
        if status:
            query["package_status"] = status
        
        packages = list(self.order_packages.find(query))
        return [OrderPackage(**p) for p in packages]

    def add_package_log_entry(self, order_package_id: str, log_entry: OrderPackageLogEntry) -> bool:
        """Add a log entry to an order package"""
        try:
            result = self.order_packages.update_one(
                {"order_package_id": order_package_id},
                {"$push": {"package_log": log_entry.model_dump()}}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error adding log entry: {e}")
            return False

    def log_package_created(self, order_package_id: str, notes: Optional[str] = None) -> bool:
        """Log when a package is created"""
        log_entry = OrderPackageLogEntry(
            event_source="SYSTEM",
            event_source_id="SYSTEM_ID",
            event_source_name="System",
            order_status="ORDER_RECEIVED",
            package_status="NEW",
            event_notes=notes or "Order package created"
        )
        return self.add_package_log_entry(order_package_id, log_entry)

    def log_driver_assigned(self, order_package_id: str, driver_id: str, driver_name: str, notes: Optional[str] = None, assignment_protocol: str = "manual", assignment_reason: Optional[str] = None) -> bool:
        """Log when a driver is assigned to a package"""
        log_entry = OrderPackageLogEntry(
            event_source="CONTROLLER",
            event_source_id=driver_id,
            event_source_name=driver_name,
            order_status="ORDER_REASSIGNED",
            package_status="ASSIGNED",
            event_notes=notes or f"Driver {driver_name} assigned to package",
            event_metadata={
                "assignment_protocol": assignment_protocol,
                "assignment_reason": assignment_reason
            }
        )
        return self.add_package_log_entry(order_package_id, log_entry)

    def log_package_picked_up(self, order_package_id: str, driver_id: str, driver_name: str, location: Optional[Dict] = None, notes: Optional[str] = None) -> bool:
        """Log when a package is picked up"""
        log_entry = OrderPackageLogEntry(
            event_source="DRIVER",
            event_source_id=driver_id,
            event_source_name=driver_name,
            order_status="ORDER_PICKED_UP",
            package_status="PICKED_UP",
            package_location=location,
            event_notes=notes or f"Package picked up by {driver_name}"
        )
        return self.add_package_log_entry(order_package_id, log_entry)

    def log_package_on_delivery(self, order_package_id: str, driver_id: str, driver_name: str, location: Optional[Dict] = None, notes: Optional[str] = None) -> bool:
        """Log when a package is on delivery"""
        log_entry = OrderPackageLogEntry(
            event_source="DRIVER",
            event_source_id=driver_id,
            event_source_name=driver_name,
            order_status="ORDER_ON_DELIVERY",
            package_status="ON_DELIVERY",
            package_location=location,
            event_notes=notes or f"Package on delivery by {driver_name}"
        )
        return self.add_package_log_entry(order_package_id, log_entry)

    def log_package_delivered(self, order_package_id: str, driver_id: str, driver_name: str, location: Optional[Dict] = None, notes: Optional[str] = None, delivery_proof: Optional[Dict] = None) -> bool:
        """Log when a package is delivered"""
        log_entry = OrderPackageLogEntry(
            event_source="DRIVER",
            event_source_id=driver_id,
            event_source_name=driver_name,
            order_status="ORDER_DELIVERED",
            package_status="DELIVERED",
            package_location=location,
            event_notes=notes or f"Package delivered by {driver_name}",
            event_metadata={"delivery_proof": delivery_proof} if delivery_proof else None
        )
        return self.add_package_log_entry(order_package_id, log_entry)

    def log_package_cancelled(self, order_package_id: str, reason: str, driver_id: Optional[str] = None, driver_name: Optional[str] = None, actor_type: str = "system") -> bool:
        """Log when a package is cancelled"""
        log_entry = OrderPackageLogEntry(
            event_source=actor_type.upper(),
            event_source_id=driver_id or "SYSTEM_ID",
            event_source_name=driver_name or "System",
            order_status="ORDER_CANCELLED",
            package_status="CANCELLED",
            event_notes=f"Package cancelled: {reason}"
        )
        return self.add_package_log_entry(order_package_id, log_entry)
        
    def log_order_rejected(self, order_package_id: str, driver_id: str, notes: Optional[str] = None) -> bool:
        """Log when an order is rejected by a driver"""
        log_entry = OrderPackageLogEntry(
            event_source="DRIVER",
            event_source_id=driver_id,
            event_source_name=f"Driver {driver_id}",
            order_status="ASSIGNMENT_REJECTED",
            package_status="PENDING_ASSIGNMENT",
            event_notes=notes or f"Order rejected by driver {driver_id}"
        )
        return self.add_package_log_entry(order_package_id, log_entry)
        
    def log_emergency_reassignment(self, order_package_id: str, driver_id: str, emergency_type: str, reason: str, location: Dict) -> bool:
        """Log an emergency reassignment event in the order package log"""
        log_entry = OrderPackageLogEntry(
            event_source="DRIVER",
            event_source_id=driver_id,
            event_source_name=f"Driver {driver_id}",
            order_status="EMERGENCY_REPORTED",
            package_status="PENDING_REASSIGNMENT",
            package_location=location,
            event_notes=f"Emergency reported by driver: {emergency_type} - {reason}",
            event_metadata={
                "emergency_type": emergency_type,
                "emergency_reason": reason,
                "emergency_location": location
            }
        )
        return self.add_package_log_entry(order_package_id, log_entry)
    
    def log_emergency_driver_reassigned(self, order_package_id: str, old_driver_id: str, new_driver_id: str, new_driver_name: str) -> bool:
        """Log when an order is reassigned to a new driver due to emergency"""
        log_entry = OrderPackageLogEntry(
            event_source="SYSTEM",
            event_source_id="EMERGENCY_SYSTEM",
            event_source_name="Emergency System",
            order_status="EMERGENCY_REASSIGNED",
            package_status="ASSIGNED",
            event_notes=f"Order reassigned from driver {old_driver_id} to {new_driver_name} due to emergency",
            event_metadata={
                "previous_driver_id": old_driver_id,
                "new_driver_id": new_driver_id,
                "reassignment_reason": "emergency"
            }
        )
        return self.add_package_log_entry(order_package_id, log_entry)
    
    def log_no_driver_available(self, order_package_id: str, old_driver_id: str, notes: str) -> bool:
        """Log when no driver is available for emergency reassignment"""
        log_entry = OrderPackageLogEntry(
            event_source="SYSTEM",
            event_source_id="EMERGENCY_SYSTEM",
            event_source_name="Emergency System",
            order_status="EMERGENCY_NO_DRIVER",
            package_status="PENDING_ASSIGNMENT",
            event_notes=notes,
            event_metadata={
                "previous_driver_id": old_driver_id,
                "reassignment_status": "failed",
                "reassignment_reason": "emergency"
            }
        )
        return self.add_package_log_entry(order_package_id, log_entry)
        
    def update_package_pickup_location(self, order_package_id: str, location: Dict, address: str) -> bool:
        """Update the pickup location and address of an order package"""
        try:
            result = self.order_packages.update_one(
                {"order_package_id": order_package_id},
                {
                    "$set": {
                        "pickup_location": location,
                        "pickup_address": address,
                        "updated_at": datetime.now()
                    }
                }
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating package pickup location: {e}")
            return False
            
    def update_package_status(self, order_package_id: str, status: str) -> bool:
        """Update the package status of an order package"""
        try:
            result = self.order_packages.update_one(
                {"order_package_id": order_package_id},
                {
                    "$set": {
                        "package_status": status,
                        "updated_at": datetime.now()
                    }
                }
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating package status: {e}")
            return False

    def log_restaurant_update(self, order_package_id: str, business_id: str, business_name: str, order_status: str, 
                            package_status: str, notes: Optional[str] = None, 
                            restaurant_notes: Optional[str] = None, estimated_ready_time: Optional[datetime] = None) -> bool:
        """Log restaurant updates to order processing status"""
        log_entry = OrderPackageLogEntry(
            event_source="RESTAURANT",
            event_source_id=business_id,
            event_source_name=business_name,
            order_status=order_status,
            package_status=package_status,
            event_notes=notes,
            event_metadata={
                "restaurant_notes": restaurant_notes,
                "estimated_ready_time": estimated_ready_time.isoformat() if estimated_ready_time else None
            }
        )
        return self.add_package_log_entry(order_package_id, log_entry)

    def log_controller_action(self, order_package_id: str, controller_id: str, controller_name: str, 
                            order_status: str, package_status: str, notes: Optional[str] = None, metadata: Optional[Dict] = None) -> bool:
        """Log controller actions like reassignment, cancellation, etc."""
        log_entry = OrderPackageLogEntry(
            event_source="CONTROLLER",
            event_source_id=controller_id,
            event_source_name=controller_name,
            order_status=order_status,
            package_status=package_status,
            event_notes=notes,
            event_metadata=metadata
        )
        return self.add_package_log_entry(order_package_id, log_entry)

    def get_package_log(self, order_package_id: str) -> List[OrderPackageLogEntry]:
        """Get the comprehensive log for a specific package"""
        try:
            package = self.order_packages.find_one({"order_package_id": order_package_id})
            if package and "package_log" in package:
                return [OrderPackageLogEntry(**log) for log in package["package_log"]]
            return []
        except Exception as e:
            print(f"Error getting package log: {e}")
            return []

    def get_package_delivery_log(self, order_package_id: str) -> List[OrderPackageLogEntry]:
        """Get delivery log for a specific order package"""
        try:
            package = self.get_order_package_object(order_package_id)
            if package and hasattr(package, "package_log") and package.package_log:
                return [OrderPackageLogEntry(**log) for log in package.package_log]
            return []
        except Exception as e:
            print(f"Error getting package delivery log: {e}")
            return []

    # Simple aggregation methods for accounting summaries
    def get_driver_summary(self, driver_id: str, date: datetime) -> Dict:
        """Get driver daily summary using MongoDB aggregation"""
        try:
            start = datetime(date.year, date.month, date.day, 0, 0, 0)
            end = datetime(date.year, date.month, date.day, 23, 59, 59)
            
            pipeline = [
                {"$match": {
                    "driver_id": driver_id,
                    "delivered_at": {"$gte": start, "$lt": end}
                }},
                {"$group": {
                    "_id": "$driver_id",
                    "orders": {"$sum": 1},
                    "earnings": {"$sum": "$driver_fee"},
                    "tips": {"$sum": "$tip"},
                    "delivery_fees": {"$sum": "$delivery_fee"},
                    "total_earnings": {"$sum": {"$add": ["$driver_fee", "$tip"]}}
                }}
            ]
            
            result = list(self.delivery_transactions.aggregate(pipeline))
            if result:
                return result[0]
            else:
                return {
                    "_id": driver_id,
                    "orders": 0,
                    "earnings": 0.0,
                    "tips": 0.0,
                    "delivery_fees": 0.0,
                    "total_earnings": 0.0
                }
        except Exception as e:
            print(f"Error getting driver summary: {e}")
            return {}

    def get_restaurant_summary(self, business_id: str, date: datetime) -> Dict:
        """Get restaurant daily summary using MongoDB aggregation"""
        try:
            start = datetime(date.year, date.month, date.day, 0, 0, 0)
            end = datetime(date.year, date.month, date.day, 23, 59, 59)
            
            pipeline = [
                {"$match": {
                    "business_id": business_id,
                    "delivered_at": {"$gte": start, "$lt": end}
                }},
                {"$group": {
                    "_id": "$business_id",
                    "orders": {"$sum": 1},
                    "revenue": {"$sum": "$total_order_amount"},
                    "payout": {"$sum": "$restaurant_payout"},
                    "commission": {"$sum": "$platform_commission"},
                    "delivery_fees": {"$sum": "$delivery_fee"}
                }}
            ]
            
            result = list(self.delivery_transactions.aggregate(pipeline))
            if result:
                return result[0]
            else:
                return {
                    "_id": business_id,
                    "orders": 0,
                    "revenue": 0.0,
                    "payout": 0.0,
                    "commission": 0.0,
                    "delivery_fees": 0.0
                }
        except Exception as e:
            print(f"Error getting restaurant summary: {e}")
            return {}

    def get_region_summary(self, region_id: str, date: datetime) -> Dict:
        """Get region daily summary using MongoDB aggregation"""
        try:
            start = datetime(date.year, date.month, date.day, 0, 0, 0)
            end = datetime(date.year, date.month, date.day, 23, 59, 59)
            
            pipeline = [
                {"$match": {
                    "region_id": region_id,
                    "delivered_at": {"$gte": start, "$lt": end}
                }},
                {"$group": {
                    "_id": "$region_id",
                    "orders": {"$sum": 1},
                    "total_revenue": {"$sum": "$total_order_amount"},
                    "restaurant_payouts": {"$sum": "$restaurant_payout"},
                    "driver_fees": {"$sum": "$driver_fee"},
                    "platform_commission": {"$sum": "$platform_commission"},
                    "tips": {"$sum": "$tip"},
                    "delivery_fees": {"$sum": "$delivery_fee"}
                }}
            ]
            
            result = list(self.delivery_transactions.aggregate(pipeline))
            if result:
                return result[0]
            else:
                return {
                    "_id": region_id,
                    "orders": 0,
                    "total_revenue": 0.0,
                    "restaurant_payouts": 0.0,
                    "driver_fees": 0.0,
                    "platform_commission": 0.0,
                    "tips": 0.0,
                    "delivery_fees": 0.0
                }
        except Exception as e:
            print(f"Error getting region summary: {e}")
            return {}

    def create_delivery_transaction(self, transaction: DeliveryTransaction) -> str:
        """Create a new delivery transaction"""
        try:
            transaction_dict = transaction.model_dump()
            result = self.delivery_transactions.insert_one(transaction_dict)
            return str(result.inserted_id)
        except Exception as e:
            print(f"Error creating delivery transaction: {e}")
            return None

    def calculate_revenue_split(self, order_amount: float, delivery_fee: float = 0.0,
                              platform_commission_rate: float = 0.15,
                              driver_fee_rate: float = 0.20) -> Dict[str, float]:
        """Calculate revenue split for an order"""
        try:
            total_amount = order_amount + delivery_fee
            
            # Platform commission
            platform_commission = total_amount * platform_commission_rate
            
            # Driver fee (from delivery fee)
            driver_fee = delivery_fee * driver_fee_rate
            
            # Restaurant payout (order amount minus platform commission)
            restaurant_payout = order_amount - (order_amount * platform_commission_rate)
            
            return {
                "total_amount": total_amount,
                "restaurant_payout": restaurant_payout,
                "driver_fee": driver_fee,
                "platform_commission": platform_commission,
                "delivery_fee": delivery_fee
            }
        except Exception as e:
            print(f"Error calculating revenue split: {e}")
            return {}

    def create_payment_transaction(self, payment: PaymentTransaction) -> str:
        """Create a new payment transaction"""
        payment_dict = payment.model_dump()
        result = self.payment_transactions.insert_one(payment_dict)
        return str(result.inserted_id)

    def get_payment_transaction(self, payment_transaction_id: str) -> Optional[PaymentTransaction]:
        payment_dict = self.payment_transactions.find_one({"payment_transaction_id": payment_transaction_id})
        return PaymentTransaction(**payment_dict) if payment_dict else None
    
    def get_payment_transaction_by_order_package_id(self, order_package_id: str) -> Optional[PaymentTransaction]:
        payment_dict = self.payment_transactions.find_one({"order_package_id": order_package_id})
        return PaymentTransaction(**payment_dict) if payment_dict else None    

    def create_refund_transaction(self, refund: RefundTransaction) -> str:
        """Create a new refund transaction"""
        refund_dict = refund.model_dump()
        result = self.refund_transactions.insert_one(refund_dict)
        return str(result.inserted_id)

    def get_refund_transaction(self, refund_id: str) -> Optional[RefundTransaction]:
        refund_dict = self.refund_transactions.find_one({"refund_id": refund_id})
        return RefundTransaction(**refund_dict) if refund_dict else None

    def create_accounting_entry(self, entry: AccountingEntry) -> str:
        """Create a new accounting entry"""
        entry_dict = entry.model_dump()
        result = self.accounting_entries.insert_one(entry_dict)
        return str(result.inserted_id)

    def get_accounting_entry(self, entry_id: str) -> Optional[AccountingEntry]:
        entry_dict = self.accounting_entries.find_one({"entry_id": entry_id})
        return AccountingEntry(**entry_dict) if entry_dict else None

    def get_all_packages(self, limit: int = 100) -> List[OrderPackage]:
        """Get all order packages with limit"""
        try:
            packages = list(self.order_packages.find().limit(limit).sort("created_at", -1))
            return [OrderPackage(**p) for p in packages]
        except Exception as e:
            print(f"Error getting all packages: {e}")
            return []

    def get_packages_by_status(self, status: str) -> List[OrderPackage]:
        """Get packages by status"""
        try:
            packages = list(self.order_packages.find({"package_status": status}))
            return [OrderPackage(**p) for p in packages]
        except Exception as e:
            print(f"Error getting packages by status: {e}")
            return []

    def get_payment_transaction_by_order(self, order_package_id: str) -> Optional[PaymentTransaction]:
        """Get the original payment transaction by order package ID"""
        try:
            # Get the original payment transaction (not additional payments like tips)
            payment_dict = self.payment_transactions.find_one({
                "order_package_id": order_package_id,
                "original_payment_transaction_id": None  # Original payment has no reference
            })
            return PaymentTransaction(**payment_dict) if payment_dict else None
        except Exception as e:
            print(f"Error getting payment transaction: {e}")
            return None
    
    def get_all_payment_transactions_by_order(self, order_package_id: str) -> List[PaymentTransaction]:
        """Get all payment transactions for an order (including tips and additional payments)"""
        try:
            payment_dicts = list(self.payment_transactions.find({"order_package_id": order_package_id}))
            return [PaymentTransaction(**p) for p in payment_dicts]
        except Exception as e:
            print(f"Error getting all payment transactions: {e}")
            return []
    
    def get_additional_payments_by_order(self, order_package_id: str) -> List[PaymentTransaction]:
        """Get additional payment transactions (tips, etc.) for an order"""
        try:
            payment_dicts = list(self.payment_transactions.find({
                "order_package_id": order_package_id,
                "original_payment_transaction_id": {"$ne": None}  # Additional payments have a reference
            }))
            return [PaymentTransaction(**p) for p in payment_dicts]
        except Exception as e:
            print(f"Error getting additional payment transactions: {e}")
            return []

    def update_payment_transaction_status(self, payment_transaction_id: str, status: str, refund_amount: float = 0.0):
        """Update payment transaction status"""
        try:
            update_data = {
                "status": status,
                "updated_at": datetime.utcnow()
            }
            
            if refund_amount > 0:
                update_data["refund_amount"] = refund_amount
                update_data["refunded_at"] = datetime.utcnow()
            
            result = self.payment_transactions.update_one(
                {"payment_transaction_id": payment_transaction_id},
                {"$set": update_data}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating payment transaction status: {e}")
            return False

    def get_refund_transactions_by_order(self, order_package_id: str) -> List[RefundTransaction]:
        """Get refund transactions for an order"""
        try:
            refunds = list(self.refund_transactions.find({"order_package_id": order_package_id}))
            return [RefundTransaction(**r) for r in refunds]
        except Exception as e:
            print(f"Error getting refund transactions: {e}")
            return []

    def get_accounting_entries_by_order(self, order_package_id: str) -> List[AccountingEntry]:
        """Get accounting entries for an order"""
        try:
            entries = list(self.accounting_entries.find({"delivery_transaction_id": order_package_id}))
            return [AccountingEntry(**e) for e in entries]
        except Exception as e:
            print(f"Error getting accounting entries: {e}")
            return []

    def get_order_summary(self, order_package_id: str) -> Dict:
        """Get comprehensive order summary including payment and accounting info"""
        try:
            # Get order package
            order_package = self.get_order_package(order_package_id)
            if not order_package:
                return {}
            
            # Get original payment transaction
            original_payment = self.get_payment_transaction_by_order(order_package_id)
            
            # Get all payment transactions (including tips)
            all_payments = self.get_all_payment_transactions_by_order(order_package_id)
            
            # Get additional payments (tips, etc.)
            additional_payments = self.get_additional_payments_by_order(order_package_id)
            
            # Get refund transactions
            refund_transactions = self.get_refund_transactions_by_order(order_package_id)
            
            # Get accounting entries
            accounting_entries = self.get_accounting_entries_by_order(order_package_id)
            
            # Calculate totals
            total_refunded = sum(r.refund_amount for r in refund_transactions if r.status == "succeeded")
            total_additional_payments = sum(p.amount for p in additional_payments if p.status == "succeeded")
            total_tips = sum(e.credit_amount for e in accounting_entries if e.entry_type == "tip")
            
            original_amount = original_payment.amount if original_payment else 0
            
            return {
                "order_package": order_package.model_dump() if order_package else None,
                "payment_info": {
                    "original_payment": original_payment.model_dump() if original_payment else None,
                    "all_payments": [p.model_dump() for p in all_payments],
                    "additional_payments": [p.model_dump() for p in additional_payments],
                    "refunds": [r.model_dump() for r in refund_transactions],
                    "accounting_entries": [e.model_dump() for e in accounting_entries],
                    "totals": {
                        "original_amount": original_amount,
                        "total_refunded": total_refunded,
                        "total_additional_payments": total_additional_payments,
                        "total_tips": total_tips,
                        "net_amount": original_amount - total_refunded + total_additional_payments
                    }
                }
            }
        except Exception as e:
            print(f"Error getting order summary: {e}")
            return {}
    
    # Fault Tolerance Methods
    
    def create_cancellation_log(self, cancellation_info: CancellationInfo) -> str:
        """Create a cancellation log entry"""
        try:
            cancellation_dict = cancellation_info.model_dump()
            result = self.cancellation_logs.insert_one(cancellation_dict)
            return str(result.inserted_id)
        except Exception as e:
            print(f"Error creating cancellation log: {e}")
            return None
    
    def get_cancellation_logs_by_order(self, order_package_id: str) -> List[CancellationInfo]:
        """Get cancellation logs for an order"""
        try:
            logs = list(self.cancellation_logs.find({"order_package_id": order_package_id}))
            return [CancellationInfo(**log) for log in logs]
        except Exception as e:
            print(f"Error getting cancellation logs: {e}")
            return []
    
    def create_emergency_event(self, emergency_event: EmergencyEvent) -> str:
        """Create an emergency event"""
        try:
            emergency_dict = emergency_event.model_dump()
            result = self.emergency_events.insert_one(emergency_dict)
            return str(result.inserted_id)
        except Exception as e:
            print(f"Error creating emergency event: {e}")
            return None
    
    def get_emergency_events_by_order(self, order_package_id: str) -> List[EmergencyEvent]:
        """Get emergency events for an order"""
        try:
            events = list(self.emergency_events.find({"order_package_id": order_package_id}))
            return [EmergencyEvent(**event) for event in events]
        except Exception as e:
            print(f"Error getting emergency events: {e}")
            return []
    
    def update_emergency_event(self, emergency_event: EmergencyEvent) -> bool:
        """Update an emergency event"""
        try:
            emergency_dict = emergency_event.model_dump()
            result = self.emergency_events.update_one(
                {"emergency_id": emergency_event.emergency_id},
                {"$set": emergency_dict}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating emergency event: {e}")
            return False
    
    def create_delivery_verification(self, verification: DeliveryVerification) -> str:
        """Create a delivery verification record"""
        try:
            verification_dict = verification.model_dump()
            result = self.delivery_verifications.insert_one(verification_dict)
            return str(result.inserted_id)
        except Exception as e:
            print(f"Error creating delivery verification: {e}")
            return None
    
    def get_delivery_verification_by_order(self, order_package_id: str) -> Optional[DeliveryVerification]:
        """Get delivery verification for an order"""
        try:
            verification_dict = self.delivery_verifications.find_one({"order_package_id": order_package_id})
            return DeliveryVerification(**verification_dict) if verification_dict else None
        except Exception as e:
            print(f"Error getting delivery verification: {e}")
            return None
    
    def update_delivery_verification(self, verification: DeliveryVerification) -> bool:
        """Update a delivery verification record"""
        try:
            verification_dict = verification.model_dump()
            result = self.delivery_verifications.update_one(
                {"verification_id": verification.verification_id},
                {"$set": verification_dict}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating delivery verification: {e}")
            return False
    
    def create_delivery_dispute(self, dispute: DeliveryDispute) -> str:
        """Create a delivery dispute record"""
        try:
            dispute_dict = dispute.model_dump()
            result = self.delivery_disputes.insert_one(dispute_dict)
            return str(result.inserted_id)
        except Exception as e:
            print(f"Error creating delivery dispute: {e}")
            return None
    
    def get_delivery_disputes_by_order(self, order_package_id: str) -> List[DeliveryDispute]:
        """Get delivery disputes for an order"""
        try:
            disputes = list(self.delivery_disputes.find({"order_package_id": order_package_id}))
            return [DeliveryDispute(**dispute) for dispute in disputes]
        except Exception as e:
            print(f"Error getting delivery disputes: {e}")
            return []
    
    def update_delivery_dispute(self, dispute: DeliveryDispute) -> bool:
        """Update a delivery dispute record"""
        try:
            dispute_dict = dispute.model_dump()
            result = self.delivery_disputes.update_one(
                {"dispute_id": dispute.dispute_id},
                {"$set": dispute_dict}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating delivery dispute: {e}")
            return False
    
    # Survey-related methods
    def create_survey(self, survey: Survey) -> str:
        """Create a new survey submission"""
        try:
            survey_dict = survey.model_dump()
            result = self.surveys.insert_one(survey_dict)
            return str(result.inserted_id)
        except Exception as e:
            print(f"Error creating survey: {e}")
            return None
    
    def get_survey_by_id(self, survey_id: str) -> Optional[Survey]:
        """Get a survey by its ID"""
        try:
            survey_dict = self.surveys.find_one({"survey_id": survey_id})
            return Survey(**survey_dict) if survey_dict else None
        except Exception as e:
            print(f"Error getting survey: {e}")
            return None
    
    def get_surveys_by_order(self, order_package_id: str) -> List[Survey]:
        """Get all surveys for a specific order"""
        try:
            surveys = []
            cursor = self.surveys.find({"order_package_id": order_package_id})
            for doc in cursor:
                surveys.append(Survey(**doc))
            return surveys
        except Exception as e:
            print(f"Error getting surveys by order: {e}")
            return []
    
    def get_surveys_by_customer(self, customer_id: str, limit: int = 50) -> List[Survey]:
        """Get all surveys submitted by a customer"""
        try:
            surveys = []
            cursor = self.surveys.find({"customer_id": customer_id}).sort("submitted_at", -1).limit(limit)
            for doc in cursor:
                surveys.append(Survey(**doc))
            return surveys
        except Exception as e:
            print(f"Error getting surveys by customer: {e}")
            return []
    
    def get_driver_surveys(self, driver_id: str, limit: int = 50) -> List[Survey]:
        """Get all surveys for a specific driver"""
        try:
            surveys = []
            cursor = self.surveys.find({
                "driver_id": driver_id,
                "target_type": "DRIVER"
            }).sort("submitted_at", -1).limit(limit)
            for doc in cursor:
                surveys.append(Survey(**doc))
            return surveys
        except Exception as e:
            print(f"Error getting driver surveys: {e}")
            return []
    
    def get_restaurant_surveys(self, business_id: str, limit: int = 50) -> List[Survey]:
        """Get all surveys for a specific restaurant"""
        try:
            surveys = []
            cursor = self.surveys.find({
                "business_id": business_id,
                "target_type": "RESTAURANT"
            }).sort("submitted_at", -1).limit(limit)
            for doc in cursor:
                surveys.append(Survey(**doc))
            return surveys
        except Exception as e:
            print(f"Error getting restaurant surveys: {e}")
            return []
    
    def get_driver_rating_summary(self, driver_id: str) -> SurveySummary:
        """Get rating summary for a driver"""
        try:
            pipeline = [
                {"$match": {"driver_id": driver_id, "target_type": "DRIVER"}},
                {"$group": {
                    "_id": None,
                    "total_surveys": {"$sum": 1},
                    "average_rating": {"$avg": "$rating"},
                    "rating_distribution": {
                        "$push": {
                            "$cond": [
                                {"$eq": ["$rating", {"$floor": "$rating"}]},
                                {"$toString": {"$floor": "$rating"}},
                                {"$toString": {"$ceil": "$rating"}}
                            ]
                        }
                    }
                }},
                {"$project": {
                    "total_surveys": 1,
                    "average_rating": {"$round": ["$average_rating", 2]},
                    "rating_distribution": 1
                }}
            ]
            
            result = list(self.surveys.aggregate(pipeline))
            if result:
                data = result[0]
                # Calculate rating distribution
                rating_dist = {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0}
                for rating in data.get("rating_distribution", []):
                    rating_dist[rating] = rating_dist.get(rating, 0) + 1
                
                # Get recent comments
                recent_comments = []
                cursor = self.surveys.find({
                    "driver_id": driver_id,
                    "target_type": "DRIVER",
                    "comment": {"$exists": True, "$ne": ""}
                }).sort("submitted_at", -1).limit(5)
                
                for doc in cursor:
                    recent_comments.append({
                        "comment": doc.get("comment"),
                        "rating": doc.get("rating"),
                        "submitted_at": doc.get("submitted_at")
                    })
                
                return SurveySummary(
                    target_id=driver_id,
                    target_type="DRIVER",
                    total_surveys=data.get("total_surveys", 0),
                    average_rating=data.get("average_rating", 0.0),
                    rating_distribution=rating_dist,
                    recent_comments=recent_comments,
                    improvement_areas=self._get_improvement_areas(rating_dist)
                )
            else:
                return SurveySummary(
                    target_id=driver_id,
                    target_type="DRIVER",
                    total_surveys=0,
                    average_rating=0.0,
                    rating_distribution={"1": 0, "2": 0, "3": 0, "4": 0, "5": 0},
                    recent_comments=[],
                    improvement_areas=[]
                )
        except Exception as e:
            print(f"Error getting driver rating summary: {e}")
            return SurveySummary(
                target_id=driver_id,
                target_type="DRIVER",
                total_surveys=0,
                average_rating=0.0,
                rating_distribution={"1": 0, "2": 0, "3": 0, "4": 0, "5": 0},
                recent_comments=[],
                improvement_areas=[]
            )
    
    def get_restaurant_rating_summary(self, business_id: str) -> SurveySummary:
        """Get rating summary for a restaurant"""
        try:
            pipeline = [
                {"$match": {"business_id": business_id, "target_type": "RESTAURANT"}},
                {"$group": {
                    "_id": None,
                    "total_surveys": {"$sum": 1},
                    "average_rating": {"$avg": "$rating"},
                    "rating_distribution": {
                        "$push": {
                            "$cond": [
                                {"$eq": ["$rating", {"$floor": "$rating"}]},
                                {"$toString": {"$floor": "$rating"}},
                                {"$toString": {"$ceil": "$rating"}}
                            ]
                        }
                    }
                }},
                {"$project": {
                    "total_surveys": 1,
                    "average_rating": {"$round": ["$average_rating", 2]},
                    "rating_distribution": 1
                }}
            ]
            
            result = list(self.surveys.aggregate(pipeline))
            if result:
                data = result[0]
                # Calculate rating distribution
                rating_dist = {"1": 0, "2": 0, "3": 0, "4": 0, "5": 0}
                for rating in data.get("rating_distribution", []):
                    rating_dist[rating] = rating_dist.get(rating, 0) + 1
                
                # Get recent comments
                recent_comments = []
                cursor = self.surveys.find({
                    "business_id": business_id,
                    "target_type": "RESTAURANT",
                    "comment": {"$exists": True, "$ne": ""}
                }).sort("submitted_at", -1).limit(5)
                
                for doc in cursor:
                    recent_comments.append({
                        "comment": doc.get("comment"),
                        "rating": doc.get("rating"),
                        "submitted_at": doc.get("submitted_at")
                    })
                
                return SurveySummary(
                    target_id=business_id,
                    target_type="RESTAURANT",
                    total_surveys=data.get("total_surveys", 0),
                    average_rating=data.get("average_rating", 0.0),
                    rating_distribution=rating_dist,
                    recent_comments=recent_comments,
                    improvement_areas=self._get_improvement_areas(rating_dist)
                )
            else:
                return SurveySummary(
                    target_id=business_id,
                    target_type="RESTAURANT",
                    total_surveys=0,
                    average_rating=0.0,
                    rating_distribution={"1": 0, "2": 0, "3": 0, "4": 0, "5": 0},
                    recent_comments=[],
                    improvement_areas=[]
                )
        except Exception as e:
            print(f"Error getting restaurant rating summary: {e}")
            return SurveySummary(
                target_id=business_id,
                target_type="RESTAURANT",
                total_surveys=0,
                average_rating=0.0,
                rating_distribution={"1": 0, "2": 0, "3": 0, "4": 0, "5": 0},
                recent_comments=[],
                improvement_areas=[]
            )
    
    def _get_improvement_areas(self, rating_distribution: Dict[str, int]) -> List[str]:
        """Get improvement areas based on rating distribution"""
        improvement_areas = []
        total_ratings = sum(rating_distribution.values())
        
        if total_ratings == 0:
            return improvement_areas
        
        # Calculate percentages
        low_ratings = rating_distribution.get("1", 0) + rating_distribution.get("2", 0)
        low_rating_percentage = (low_ratings / total_ratings) * 100
        
        if low_rating_percentage > 20:
            improvement_areas.append("Overall service quality")
        
        if rating_distribution.get("1", 0) > 0:
            improvement_areas.append("Customer satisfaction")
        
        if rating_distribution.get("2", 0) > 0:
            improvement_areas.append("Service delivery")
        
        return improvement_areas
    
    def check_survey_exists(self, order_package_id: str, customer_id: Optional[str], target_type: str) -> bool:
        """Check if a survey already exists for this order and customer"""
        try:
            # If customer_id is None, we don't check for existing surveys (anonymous surveys)
            if customer_id is None:
                return False
            
            count = self.surveys.count_documents({
                "order_package_id": order_package_id,
                "customer_id": customer_id,
                "target_type": target_type
            })
            return count > 0
        except Exception as e:
            print(f"Error checking survey existence: {e}")
            return False

class DriverSession(BaseModel):
    session_id: str
    driver_id: str
    region_id: str
    start_time: datetime
    end_time: Optional[datetime] = None
    status: str = "ACTIVE"  # ACTIVE, ENDED
    total_earnings: float = 0.0
    total_deliveries: int = 0
    total_distance: float = 0.0  # in kilometers

class DeliveryLog(BaseModel):
    log_id: str
    driver_id: str
    session_id: str
    order_package_id: str
    pickup_time: datetime
    delivery_time: Optional[datetime] = None
    pickup_location: GeoLocation
    delivery_location: GeoLocation
    distance: float  # in kilometers
    earnings: float
    status: str = "PICKED_UP"  # PICKED_UP, DELIVERED, CANCELLED
    customer_rating: Optional[float] = None
    notes: Optional[str] = None

class DriverEarnings(BaseModel):
    earning_id: str
    driver_id: str
    period_start: datetime
    period_end: datetime
    total_earnings: float
    total_deliveries: int
    total_distance: float
    payment_status: str = "PENDING"  # PENDING, PAID, CANCELLED
    payment_date: Optional[datetime] = None
    payment_reference: Optional[str] = None
    breakdown: Dict[str, float]  # Detailed earnings breakdown

class DriverModule:
    def __init__(self, uri: str):
        self.client = MongoClient(uri)
        self.db = self.client['driver_db']
        self.drivers_collection = self.db['drivers']
        self.sessions_collection = self.db['driver_sessions']
        self.delivery_logs_collection = self.db['delivery_logs']  # Add this line
        self.earnings_collection = self.db['driver_earnings']     # Add this line
        self._create_indexes()

    def _create_indexes(self):
        # Create indexes for better query performance
        self.drivers_collection.create_index([("driver_id", pymongo.ASCENDING)], unique=True)
        self.drivers_collection.create_index([("email", pymongo.ASCENDING)], unique=True)
        self.drivers_collection.create_index([("phone", pymongo.ASCENDING)], unique=True)
        self.drivers_collection.create_index([("current_location", GEOSPHERE)])
        self.drivers_collection.create_index([("approval_status", pymongo.ASCENDING)])
        self.drivers_collection.create_index([("status", pymongo.ASCENDING)])

    def create_driver(self, driver_data: Dict) -> str:
        """
        Create a new driver in the database
        :param driver_data: Dictionary containing driver information
        :return: driver_id of the created driver
        """
        try:
            # Generate a unique driver ID if not provided
            if 'driver_id' not in driver_data:
                driver_data['driver_id'] = str(uuid.uuid4())

            # Set initial status values
            driver_data['approval_status'] = 'PENDING'
            driver_data['status'] = 'INACTIVE'
            driver_data['created_at'] = datetime.now()
            driver_data['updated_at'] = datetime.now()

            # Hash the password if provided
            if 'password' in driver_data:
                driver_data['driver_info'] = driver_data.get('driver_info', {})
                driver_data['driver_info']['hashed_password'] = pwd_context.hash(driver_data['password'])
                del driver_data['password']

            # Insert into database
            self.drivers_collection.insert_one(driver_data)
            return driver_data['driver_id']
        except DuplicateKeyError:
            raise ValueError("Driver with this ID, email, or phone already exists")
        except Exception as e:
            raise Exception(f"Error creating driver: {str(e)}")

    def update_driver(self, driver_id: str, updates: Dict) -> bool:
        """
        Update an existing driver's data.
        Supports updating top-level fields and nested driver_info keys.
        """
        try:
            set_doc = {}
            for key, value in updates.items():
                if key == 'driver_info' and isinstance(value, dict):
                    for sub_key, sub_value in value.items():
                        set_doc[f"driver_info.{sub_key}"] = sub_value
                else:
                    set_doc[key] = value

            if not set_doc:
                return True

            result = self.drivers_collection.update_one(
                {"driver_id": driver_id},
                {"$set": set_doc}
            )
            return result.matched_count > 0
        except DuplicateKeyError:
            raise ValueError("Driver with this ID, email, or phone already exists")
        except Exception as e:
            raise Exception(f"Error updating driver: {str(e)}")

    def get_pending_drivers(self) -> List[Driver]:
        """
        Get all drivers pending approval.
        
        Returns:
            List[Driver]: List of drivers with pending approval status
        """
        try:
            print("Querying for pending drivers...")
            cursor = self.drivers_collection.find({"approval_status": "PENDING"})
            drivers = []
            for doc in cursor:
                try:
                    print(f"Processing driver document: {doc}")
                    driver = Driver(**doc)
                    drivers.append(driver)
                except Exception as e:
                    print(f"Error converting driver document to Driver model: {e}")
                    print(f"Problematic document: {doc}")
                    continue
            print(f"Found {len(drivers)} pending drivers")
            return drivers
        except Exception as e:
            print(f"Error in get_pending_drivers: {e}")
            return []

    def approve_driver(self, driver_id: str, region_id: str, admin_id: str) -> bool:
        """
        Approve a driver and assign them to a region.
        
        Args:
            driver_id: The ID of the driver to approve
            region_id: The ID of the region to assign the driver to
            admin_id: The ID of the admin approving the driver
            
        Returns:
            bool: True if the driver was approved successfully
        """
        try:
            result = self.drivers_collection.update_one(
                {"driver_id": driver_id, "approval_status": "PENDING"},
                {
                    "$set": {
                        "approval_status": "APPROVED",
                        "status": "OFFLINE",
                        "region_id": region_id,
                        "approval_date": datetime.now(),
                        "approved_by": admin_id,
                        "updated_at": datetime.now()
                    }
                }
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error approving driver: {e}")
            return False

    def reject_driver(self, driver_id: str, admin_id: str, reason: str) -> bool:
        """
        Reject a driver application.
        
        Args:
            driver_id: The ID of the driver to reject
            admin_id: The ID of the admin rejecting the driver
            reason: The reason for rejection
            
        Returns:
            bool: True if the driver was rejected successfully
        """
        try:
            result = self.drivers_collection.update_one(
                {"driver_id": driver_id, "approval_status": "PENDING"},
                {
                    "$set": {
                        "approval_status": "REJECTED",
                        "status": "REJECTED",
                        "approval_date": datetime.now(),
                        "approved_by": admin_id,
                        "rejection_reason": reason,
                        "updated_at": datetime.now()
                    }
                }
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error rejecting driver: {e}")
            return False
        
    def get_driver_by_id(self, driver_id: str) -> Optional[Driver]:
        """
        Get a driver by their ID
        :param driver_id: The driver's unique identifier
        :return: Driver object if found, None otherwise
        """
        try:
            driver_data = self.drivers_collection.find_one({"driver_id": driver_id})
            if not driver_data:
                return None
            return Driver(**driver_data)
        except Exception as e:
            print(f"Error getting driver by ID: {e}")
            return None
        
    def get_drivers_by_status(self, status: str) -> List[Driver]:
        """
        Get all drivers with a specific approval status.
        
        Args:
            status: The approval status to filter by (PENDING, APPROVED, REJECTED)
            
        Returns:
            List[Driver]: List of drivers with the specified status
        """
        try:
            cursor = self.drivers_collection.find({"approval_status": status})
            drivers = []
            for doc in cursor:
                try:
                    driver = Driver(**doc)
                    drivers.append(driver)
                except Exception as e:
                    print(f"Error converting driver document to Driver model: {e}")
                    continue
            return drivers
        except Exception as e:
            print(f"Error getting drivers by status: {e}")
            return []

    def verify_driver_credentials(self, email: str, password: str) -> Optional[Dict]:
        """
        Verify driver's login credentials and check approval status
        
        Args:
            email: Driver's email
            password: Driver's password
            
        Returns:
            Dict: Driver information if credentials are valid and driver is approved
            None: If credentials are invalid or driver is not approved
        """
        try:
            driver_data = self.drivers_collection.find_one({"email": email})
            if not driver_data or 'driver_info' not in driver_data:
                return None
            
            hashed_password = driver_data['driver_info'].get('hashed_password')
            if not hashed_password or not pwd_context.verify(password, hashed_password):
                return None

            # Check if driver is approved
            if driver_data.get('approval_status') != 'APPROVED':
                return None

            return driver_data
        except Exception as e:
            print(f"Error verifying driver credentials: {e}")
            return None

    def update_driver_location(self, driver_id: str, latitude: float, longitude: float) -> bool:
        """
        Update driver's current location
        :param driver_id: The driver's unique identifier
        :param latitude: Current latitude
        :param longitude: Current longitude
        :return: True if update successful, False otherwise
        """
        try:
            location = {
                "type": "Point",
                "coordinates": [longitude, latitude]
            }
            result = self.drivers_collection.update_one(
                {"driver_id": driver_id},
                {
                    "$set": {
                        "current_location": location,
                        "location_updated_at": datetime.now()
                    }
                }
            )
            return result.modified_count > 0
        except Exception as e:
            raise Exception(f"Error updating driver location: {str(e)}")

    def update_driver_status(self, driver_id: str, status: str) -> bool:
        """
        Update driver's status (ACTIVE, INACTIVE, BUSY, etc.)
        :param driver_id: The driver's unique identifier
        :param status: New status
        :return: True if update successful, False otherwise
        """
        try:
            result = self.drivers_collection.update_one(
                {"driver_id": driver_id},
                {
                    "$set": {
                        "status": status,
                        "status_updated_at": datetime.now()
                    }
                }
            )
            return result.modified_count > 0
        except Exception as e:
            raise Exception(f"Error updating driver status: {str(e)}")

    def find_nearby_drivers(self, latitude: float, longitude: float, max_distance: float = 5000) -> List[Driver]:
        """
        Find drivers near a specific location
        :param latitude: Location latitude
        :param longitude: Location longitude
        :param max_distance: Maximum distance in meters
        :return: List of nearby drivers
        """
        try:
            drivers = self.drivers_collection.find({
                "current_location": {
                    "$near": {
                        "$geometry": {
                            "type": "Point",
                            "coordinates": [longitude, latitude]
                        },
                        "$maxDistance": max_distance
                    }
                },
                "status": "ACTIVE"  # Only return active drivers
            })
            return [Driver(**driver) for driver in drivers]
        except Exception as e:
            raise Exception(f"Error finding nearby drivers: {str(e)}")

    def get_drivers_by_region(self, region_id: str) -> List[Driver]:
        """
        Get all drivers in a specific region
        :param region_id: The region's unique identifier
        :return: List of drivers in the region
        """
        try:
            drivers = self.drivers_collection.find({"region_id": region_id})
            return [Driver(**driver) for driver in drivers]
        except Exception as e:
            raise Exception(f"Error getting drivers by region: {str(e)}")
        
    def get_all_drivers(self) -> List[dict]:
        """
        Get all drivers regardless of status.
        
        Returns:
            List[dict]: List of all raw driver documents in the system
        """
        try:
            print("Querying for all drivers...")
            cursor = self.drivers_collection.find()
            drivers = []
            for doc in cursor:
                try:
                    # Convert ObjectId to string for JSON serialization
                    doc['_id'] = str(doc['_id'])
                    # Convert datetime objects to ISO strings
                    if 'timestamp' in doc and isinstance(doc['timestamp'], datetime):
                        doc['timestamp'] = doc['timestamp'].isoformat()
                    if 'approval_date' in doc and isinstance(doc['approval_date'], datetime):
                        doc['approval_date'] = doc['approval_date'].isoformat()
                    if 'created_at' in doc and isinstance(doc['created_at'], datetime):
                        doc['created_at'] = doc['created_at'].isoformat()
                    if 'updated_at' in doc and isinstance(doc['updated_at'], datetime):
                        doc['updated_at'] = doc['updated_at'].isoformat()
                    
                    drivers.append(doc)
                except Exception as e:
                    print(f"Error processing driver document: {e}")
                    print(f"Problematic document: {doc}")
                    continue
            print(f"Found {len(drivers)} drivers in total")
            return drivers
        except Exception as e:
            print(f"Error in get_all_drivers: {e}")
            return []
    
    def delete_driver(self, driver_id: str) -> bool:
        """
        Delete a driver from the database
        :param driver_id: The driver's unique identifier
        :return: True if deletion successful, False otherwise
        """
        try:
            result = self.drivers_collection.delete_one({"driver_id": driver_id})
            return result.deleted_count > 0
        except Exception as e:
            print(f"Error deleting driver: {e}")
            return False

    # Session Management Methods
    def start_driver_session(self, driver_id: str, region_id: str) -> str:
        """Start a new working session for a driver"""
        session = DriverSession(
            session_id=str(uuid.uuid4()),
            driver_id=driver_id,
            region_id=region_id,
            start_time=datetime.now()
        )
        result = self.sessions_collection.insert_one(session.model_dump(by_alias=True))
        return session.session_id

    def end_driver_session(self, session_id: str) -> bool:
        """End a driver's working session and calculate final statistics"""
        session_data = self.sessions_collection.find_one({"session_id": session_id})
        if not session_data or session_data["status"] == "ENDED":
            return False

        # Calculate session statistics
        delivery_logs = self.delivery_logs_collection.find({
            "session_id": session_id,
            "status": "DELIVERED"
        })
        
        total_earnings = 0.0
        total_deliveries = 0
        total_distance = 0.0
        
        for log in delivery_logs:
            total_earnings += log["earnings"]
            total_deliveries += 1
            total_distance += log["distance"]

        # Update session with final statistics
        result = self.sessions_collection.update_one(
            {"session_id": session_id},
            {
                "$set": {
                    "end_time": datetime.now(),
                    "status": "ENDED",
                    "total_earnings": total_earnings,
                    "total_deliveries": total_deliveries,
                    "total_distance": total_distance
                }
            }
        )
        return result.modified_count > 0

    # Delivery Log Methods
    def create_delivery_log(self, delivery_log: DeliveryLog) -> str:
        """Create or update a delivery log entry for an order."""
        existing = self.delivery_logs_collection.find_one({
            "order_package_id": delivery_log.order_package_id
        })

        payload = delivery_log.model_dump(by_alias=True)

        if existing:
            # Preserve log_id generated for the original record
            delivery_log.log_id = existing.get("log_id", delivery_log.log_id)
            payload["log_id"] = delivery_log.log_id
            self.delivery_logs_collection.update_one(
                {"order_package_id": delivery_log.order_package_id},
                {"$set": payload}
            )
            return delivery_log.log_id

        self.delivery_logs_collection.insert_one(payload)
        return delivery_log.log_id

    def get_delivery_log_by_order(self, order_package_id: str) -> Optional[DeliveryLog]:
        """Fetch a delivery log for a specific order package."""
        log = self.delivery_logs_collection.find_one({
            "order_package_id": order_package_id
        })
        return DeliveryLog(**log) if log else None

    def update_delivery_status(self, log_id: str, status: str, delivery_time: Optional[datetime] = None) -> bool:
        """Update the status of a delivery log"""
        update_dict = {"status": status}
        if delivery_time:
            update_dict["delivery_time"] = delivery_time
        
        result = self.delivery_logs_collection.update_one(
            {"log_id": log_id},
            {"$set": update_dict}
        )
        return result.modified_count > 0

    def add_customer_rating(self, log_id: str, rating: float) -> bool:
        """Add customer rating to a delivery log"""
        result = self.delivery_logs_collection.update_one(
            {"log_id": log_id},
            {"$set": {"customer_rating": rating}}
        )
        return result.modified_count > 0

    # Earnings Management Methods
    def generate_earnings_report(self, driver_id: str, start_date: datetime, end_date: datetime) -> str:
        """Generate an earnings report for a driver for a specific period"""
        # Get all completed deliveries in the period
        delivery_logs = self.delivery_logs_collection.find({
            "driver_id": driver_id,
            "delivery_time": {"$gte": start_date, "$lte": end_date},
            "status": "DELIVERED"
        })
        
        total_earnings = 0.0
        total_deliveries = 0
        total_distance = 0.0
        breakdown = {
            "base_earnings": 0.0,
            "distance_bonus": 0.0,
            "peak_hours_bonus": 0.0,
            "customer_tips": 0.0
        }
        
        for log in delivery_logs:
            total_earnings += log["earnings"]
            total_deliveries += 1
            total_distance += log["distance"]
            # Add detailed breakdown based on your earnings structure
            # This is just an example
            breakdown["base_earnings"] += log.get("base_earnings", 0.0)
            breakdown["distance_bonus"] += log.get("distance_bonus", 0.0)
            breakdown["peak_hours_bonus"] += log.get("peak_hours_bonus", 0.0)
            breakdown["customer_tips"] += log.get("customer_tips", 0.0)

        earnings = DriverEarnings(
            earning_id=str(uuid.uuid4()),
            driver_id=driver_id,
            period_start=start_date,
            period_end=end_date,
            total_earnings=total_earnings,
            total_deliveries=total_deliveries,
            total_distance=total_distance,
            breakdown=breakdown
        )
        
        result = self.earnings_collection.insert_one(earnings.model_dump(by_alias=True))
        return earnings.earning_id

    def mark_earnings_as_paid(self, earning_id: str, payment_reference: str) -> bool:
        """Mark an earnings report as paid"""
        result = self.earnings_collection.update_one(
            {"earning_id": earning_id},
            {
                "$set": {
                    "payment_status": "PAID",
                    "payment_date": datetime.now(),
                    "payment_reference": payment_reference
                }
            }
        )
        return result.modified_count > 0

    # Query Methods
    def get_driver_sessions(self, driver_id: str, start_date: datetime, end_date: datetime) -> List[DriverSession]:
        """Get all sessions for a driver in a date range"""
        sessions = self.sessions_collection.find({
            "driver_id": driver_id,
            "start_time": {"$gte": start_date, "$lte": end_date}
        }).sort("start_time", pymongo.DESCENDING)
        return [DriverSession(**session) for session in sessions]

    def get_delivery_logs(self, driver_id: str, start_date: datetime, end_date: datetime) -> List[DeliveryLog]:
        """Get all delivery logs for a driver in a date range"""
        logs = self.delivery_logs_collection.find({
            "driver_id": driver_id,
            "pickup_time": {"$gte": start_date, "$lte": end_date}
        }).sort("pickup_time", pymongo.DESCENDING)
        return [DeliveryLog(**log) for log in logs]

    def get_earnings_reports(self, driver_id: str, payment_status: Optional[str] = None) -> List[DriverEarnings]:
        """Get all earnings reports for a driver, optionally filtered by payment status"""
        query = {"driver_id": driver_id}
        if payment_status:
            query["payment_status"] = payment_status
            
        earnings = self.earnings_collection.find(query).sort("period_start", pymongo.DESCENDING)
        return [DriverEarnings(**earning) for earning in earnings]

    def get_active_session(self, driver_id: str) -> Optional[DriverSession]:
        """Get the current active session for a driver if one exists"""
        session = self.sessions_collection.find_one({
            "driver_id": driver_id,
            "status": "ACTIVE"
        })
        return DriverSession(**session) if session else None

    def update_driver_resume(self, driver_id: str, resume_url: str) -> bool:
        """
        Update a driver's resume URL.
        
        Args:
            driver_id: The ID of the driver
            resume_url: The URL to the driver's resume
            
        Returns:
            bool: True if the resume was updated successfully
        """
        try:
            result = self.driver_collection.update_one(
                {"driver_id": driver_id},
                {"$set": {"resume_url": resume_url}}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating driver resume: {e}")
            return False
    
    # CRM Methods for Driver Management
    def get_driver_by_email(self, email: str) -> Optional[Dict]:
        """Get driver by email for CRM"""
        try:
            driver_data = self.drivers_collection.find_one({"email": email})
            if driver_data:
                driver_data["_id"] = str(driver_data["_id"])
            return driver_data
        except Exception as e:
            print(f"Error getting driver by email: {e}")
            return None
    
    def get_driver_by_phone(self, phone: str) -> Optional[Dict]:
        """Get driver by phone for CRM"""
        try:
            driver_data = self.drivers_collection.find_one({"phone": phone})
            if driver_data:
                driver_data["_id"] = str(driver_data["_id"])
            return driver_data
        except Exception as e:
            print(f"Error getting driver by phone: {e}")
            return None
    
    def update_driver_crm(self, driver_id: str, update_data: Dict) -> bool:
        """Update driver information for CRM"""
        try:
            update_data["updated_at"] = datetime.now()
            result = self.drivers_collection.update_one(
                {"driver_id": driver_id},
                {"$set": update_data}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error updating driver: {e}")
            return False
    
    def add_delivery_to_history(self, driver_id: str, delivery_data: Dict) -> bool:
        """Add a delivery to driver's history for CRM"""
        try:
            delivery_entry = {
                "order_id": delivery_data.get("order_id"),
                "business_id": delivery_data.get("business_id"),
                "delivery_date": delivery_data.get("delivery_date", datetime.now()),
                "earnings": delivery_data.get("earnings", 0.0),
                "status": delivery_data.get("status", "completed")
            }
            
            # Update driver stats
            update_data = {
                "$push": {"delivery_history": delivery_entry},
                "$inc": {"total_deliveries": 1, "total_earnings": delivery_data.get("earnings", 0.0)},
                "$set": {"last_delivery_date": delivery_data.get("delivery_date", datetime.now())},
                "updated_at": datetime.now()
            }
            
            result = self.drivers_collection.update_one(
                {"driver_id": driver_id},
                update_data
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error adding delivery to history: {e}")
            return False
    
    def get_driver_delivery_history(self, driver_id: str, limit: int = 50) -> List[Dict]:
        """Get driver's delivery history for CRM"""
        try:
            driver = self.drivers_collection.find_one(
                {"driver_id": driver_id},
                {"delivery_history": {"$slice": -limit}}
            )
            return driver.get("delivery_history", []) if driver else []
        except Exception as e:
            print(f"Error getting delivery history: {e}")
            return []
    
    def get_driver_earnings_history(self, driver_id: str, limit: int = 50) -> List[Dict]:
        """Get driver's earnings history for CRM"""
        try:
            driver = self.drivers_collection.find_one(
                {"driver_id": driver_id},
                {"earnings_history": {"$slice": -limit}}
            )
            return driver.get("earnings_history", []) if driver else []
        except Exception as e:
            print(f"Error getting earnings history: {e}")
            return []
    
    def get_top_drivers(self, limit: int = 10, sort_by: str = "total_earnings") -> List[Dict]:
        """Get top drivers by earnings or delivery count for CRM"""
        try:
            sort_field = sort_by if sort_by in ["total_earnings", "total_deliveries", "last_delivery_date"] else "total_earnings"
            sort_direction = -1 if sort_field != "last_delivery_date" else -1
            
            drivers = list(self.drivers_collection.find().sort(sort_field, sort_direction).limit(limit))
            
            # Convert ObjectId to string
            for driver in drivers:
                driver["_id"] = str(driver["_id"])
            
            return drivers
        except Exception as e:
            print(f"Error getting top drivers: {e}")
            return []
    
    def get_drivers_by_region_crm(self, region_id: str, limit: int = 100) -> List[Dict]:
        """Get drivers in a specific region for CRM"""
        try:
            drivers = list(self.drivers_collection.find(
                {"region_id": region_id}
            ).limit(limit))
            
            # Convert ObjectId to string
            for driver in drivers:
                driver["_id"] = str(driver["_id"])
            
            return drivers
        except Exception as e:
            print(f"Error getting region drivers: {e}")
            return []
    
    def get_driver_summary_stats(self) -> Dict:
        """Get overall driver statistics for CRM"""
        try:
            pipeline = [
                {
                    "$group": {
                        "_id": None,
                        "total_drivers": {"$sum": 1},
                        "active_drivers": {"$sum": {"$cond": [{"$eq": ["$status", "active"]}, 1, 0]}},
                        "total_deliveries": {"$sum": "$total_deliveries"},
                        "total_earnings": {"$sum": "$total_earnings"},
                        "avg_deliveries_per_driver": {"$avg": "$total_deliveries"},
                        "avg_earnings_per_driver": {"$avg": "$total_earnings"}
                    }
                }
            ]
            
            result = list(self.drivers_collection.aggregate(pipeline))
            return result[0] if result else {
                "total_drivers": 0,
                "active_drivers": 0,
                "total_deliveries": 0,
                "total_earnings": 0,
                "avg_deliveries_per_driver": 0,
                "avg_earnings_per_driver": 0
            }
        except Exception as e:
            print(f"Error getting driver stats: {e}")
            return {
                "total_drivers": 0,
                "active_drivers": 0,
                "total_deliveries": 0,
                "total_earnings": 0,
                "avg_deliveries_per_driver": 0,
                "avg_earnings_per_driver": 0
            }
    
    def search_drivers(self, search_term: str, limit: int = 50) -> List[Dict]:
        """Search drivers by name, email, or phone for CRM"""
        try:
            regex_pattern = {"$regex": search_term, "$options": "i"}
            query = {
                "$or": [
                    {"name": regex_pattern},
                    {"email": regex_pattern},
                    {"phone": regex_pattern}
                ]
            }
            
            drivers = list(self.drivers_collection.find(query).limit(limit))
            
            # Convert ObjectId to string
            for driver in drivers:
                driver["_id"] = str(driver["_id"])
            
            return drivers
        except Exception as e:
            print(f"Error searching drivers: {e}")
            return []
    
    def toggle_driver_status(self, driver_id: str) -> bool:
        """Toggle driver active/inactive status for CRM"""
        try:
            driver = self.get_driver_by_id(driver_id)
            if not driver:
                return False
            
            new_status = "inactive" if driver.status == "active" else "active"
            result = self.drivers_collection.update_one(
                {"driver_id": driver_id},
                {"$set": {"status": new_status, "updated_at": datetime.now()}}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"Error toggling driver status: {e}")
            return False

    def get_all_drivers(self) -> List[Driver]:
        """
        Get all drivers regardless of status.
        
        Returns:
            List[Driver]: List of all drivers in the system
        """
        try:
            print("Querying for all drivers...")
            cursor = self.drivers_collection.find()
            drivers = []
            for doc in cursor:
                try:
                   # driver = Driver(**doc)
                    drivers.append(doc)
                except Exception as e:
                    print(f"Error converting driver document to Driver model: {e}")
                    print(f"Problematic document: {doc}")
                    continue
            print(f"Found {len(drivers)} drivers in total")
            return drivers
        except Exception as e:
            print(f"Error in get_all_drivers: {e}")
            return []

def test_find_region_by_geo_location():
    """Test RegionMongoDB.find_region_by_geo_location with a known polygon and point inside it."""
    from pymongo import MongoClient
    import os
    # Setup test DB (use a test database URI)
    test_uri = os.environ.get("TEST_MONGO_URI", "mongodb://localhost:27017/")
    region_db = RegionMongoDB(test_uri)
    region_db.collection.delete_many({"region_id": "Flushing_11354_A"})  # Clean up before test
    print("Testing find_region_by_geo_location...")
    FLUSHING_POLYGON = {
        "type": "Polygon",
        "coordinates": [[
            [-73.85413937906634, 40.79443690204853],
            [-73.84495549539935, 40.79661365790089],
            [-73.83838944773089, 40.79723093388416],
            [-73.83568578104388, 40.79277992064845],
            [-73.83662991861712, 40.790115667778196],
            [-73.83199506143939, 40.789693276407974],
            [-73.83045010904681, 40.78166732986938],
            [-73.86036210398089, 40.781374868158274],
            [-73.86001878122698, 40.788783501253945],
            [-73.85413937906634, 40.79443690204853]
        ]]
    }
    region = RegionModel(
        name="Flushing",
        region_id="Flushing_11354_A",
        controller="test_controller",
        region_polygon=FLUSHING_POLYGON
    )
    region_db.create_region(region)

    # Test point inside the polygon
    pickup_lng = -73.8412284
    pickup_lat = 40.7881218
    found_region = region_db.find_region_by_geo_location(pickup_lng, pickup_lat)
    assert found_region is not None, "Region should be found for point inside polygon"
    assert found_region.region_id == "Flushing_11354_A"
    print("Test passed: Region found for point inside polygon.")

    # Clean up
    region_db.collection.delete_many({"region_id": "Flushing_11354_A"})

# Example usage
if __name__ == "__main__":
    test_find_region_by_geo_location()

# Customer Models for CRM
class Customer(BaseModel):
    """Customer model for CRM functionality"""
    customer_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[Dict] = None  # Delivery address info
    geo_location: Optional[GeoLocation] = None  # Customer's location for region assignment
    region_id: Optional[str] = None  # Region where customer primarily orders from
    created_at: datetime = Field(default_factory=datetime.now)
    updated_at: datetime = Field(default_factory=datetime.now)
    
    # Order history - list of order IDs and basic info
    order_history: List[Dict] = Field(default_factory=list)  # [{order_id, business_id, order_date, total, status}]
    
    # Survey responses - stored as dictionaries for flexibility
    survey_responses: List[Dict] = Field(default_factory=list)  # [{order_id, rating, comment, survey_type, date}]
    
    # Customer metadata
    total_orders: int = 0
    total_spent: float = 0.0
    last_order_date: Optional[datetime] = None
    favorite_businesses: List[str] = Field(default_factory=list)  # List of business_ids
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat(),
            ObjectId: str
        }

class CustomerModule:
    """Database operations for customer management"""
    
    def __init__(self, uri: str):
        self.client = MongoClient(uri)
        self.db = self.client['menu_db']
        self.customer_collection = self.db['customers']
        self._create_indexes()
    
    def _create_indexes(self):
        """Create indexes for better query performance"""
        # Unique indexes
        self.customer_collection.create_index("email", unique=True, sparse=True)
        self.customer_collection.create_index("phone", unique=True, sparse=True)
        
        # Regular indexes
        self.customer_collection.create_index("created_at")
        self.customer_collection.create_index("last_order_date")
        self.customer_collection.create_index("total_orders")
        self.customer_collection.create_index("total_spent")
        
        # Region and geo-location indexes
        self.customer_collection.create_index("region_id")
        self.customer_collection.create_index([("geo_location", GEOSPHERE)])
    
    def create_customer(self, customer_data: Dict) -> str:
        """Create a new customer record"""
        # create a new customer id if not provided
        if "customer_id" not in customer_data:
            customer_data["customer_id"] = str(uuid.uuid4())
        customer = Customer(**customer_data)
        result = self.customer_collection.insert_one(customer.dict())
        # return the customer id
        return customer_data["customer_id"]
    
    def get_customer_by_id(self, customer_id: str) -> Optional[Dict]:
        """Get customer by customer_id"""
        customer = self.customer_collection.find_one({"customer_id": customer_id})
        if customer:
            customer["_id"] = str(customer["_id"])
        return customer
    
    def get_customer_by_email(self, email: str) -> Optional[Dict]:
        """Get customer by email"""
        customer = self.customer_collection.find_one({"email": email})
        if customer:
            customer["_id"] = str(customer["_id"])
        return customer
    
    def get_customer_by_phone(self, phone: str) -> Optional[Dict]:
        """Get customer by phone"""
        customer = self.customer_collection.find_one({"phone": phone})
        if customer:
            customer["_id"] = str(customer["_id"])
        return customer
    
    def update_customer(self, customer_id: str, update_data: Dict) -> bool:
        """Update customer information"""
        update_data["updated_at"] = datetime.now()
        result = self.customer_collection.update_one(
            {"customer_id": customer_id},
            {"$set": update_data}
        )
        return result.modified_count > 0
    
    def add_order_to_history(self, customer_id: str, order_entry: Dict) -> bool:
        """Add an order to customer's order history"""       
        
        # Update customer stats
        update_data = {
            "$push": {"order_history": order_entry},
            "$inc": {"total_orders": 1, "total_spent": order_entry.get("total", 0.0)},
            "$set": {
                "last_order_date": order_entry.get("order_date", datetime.now()),
                "updated_at": datetime.now()
            }
        }
        
        # Add business to favorites if not already there
        business_id = order_entry.get("business_id")
        if business_id:
            update_data["$addToSet"] = {"favorite_businesses": business_id}
        
        result = self.customer_collection.update_one(
            {"customer_id": customer_id},
            update_data
        )
        return result.modified_count > 0
        
    def update_order_package_status(self, customer_id: str, order_package_id: str, package_status: str) -> bool:
        """Update the package_status of an order in customer's order history
        
        Args:
            customer_id: The ID of the customer
            order_package_id: The ID of the order package to update
            package_status: The new status to set for the order package
            
        Returns:
            bool: True if the update was successful, False otherwise
        """
        result = self.customer_collection.update_one(
            {
                "customer_id": customer_id,
                "order_history.order_package_id": order_package_id
            },
            {
                "$set": {
                    "order_history.$.package_status": package_status,
                    "updated_at": datetime.now()
                }
            }
        )
        return result.modified_count > 0
    
    def add_survey_response(self, customer_id: str, survey_data: Dict) -> bool:
        """Add a survey response to customer's record"""
        survey_entry = {
            "order_package_id": survey_data.get("order_package_id"),
            "rating": survey_data.get("rating"),
            "comment": survey_data.get("comment"),
            "survey_type": survey_data.get("survey_type", "general"),  # driver, restaurant, overall
            "date": survey_data.get("date", datetime.now())
        }
        
        result = self.customer_collection.update_one(
            {"customer_id": customer_id},
            {
                "$push": {"survey_responses": survey_entry},
                "$set": {"updated_at": datetime.now()}
            }
        )
        return result.modified_count > 0
    
    def get_customer_order_history(self, customer_id: str, limit: int = 50) -> List[Dict]:
        """Get customer's order history"""
        customer = self.customer_collection.find_one(
            {"customer_id": customer_id},
            {"order_history": {"$slice": -limit}}
        )
        return customer.get("order_history", []) if customer else []
    
    def get_customer_survey_responses(self, customer_id: str, survey_type: Optional[str] = None) -> List[Dict]:
        """Get customer's survey responses, optionally filtered by type"""
        query = {"customer_id": customer_id}
        if survey_type:
            query["survey_responses.survey_type"] = survey_type
        
        customer = self.customer_collection.find_one(query, {"survey_responses": 1})
        responses = customer.get("survey_responses", []) if customer else []
        
        if survey_type:
            responses = [r for r in responses if r.get("survey_type") == survey_type]
        
        return responses
    
    def get_top_customers(self, limit: int = 10, sort_by: str = "total_spent") -> List[Dict]:
        """Get top customers by spending or order count"""
        sort_field = sort_by if sort_by in ["total_spent", "total_orders", "last_order_date"] else "total_spent"
        sort_direction = -1 if sort_field != "last_order_date" else -1
        
        customers = list(self.customer_collection.find().sort(sort_field, sort_direction).limit(limit))
        
        # Convert ObjectId to string
        for customer in customers:
            customer["_id"] = str(customer["_id"])
        
        return customers
    
    def get_customer_order_history_by_region(self, region_id: str, limit: int = 50) -> List[Dict]:
        """Get customer's order history by region"""
        customers = list(self.customer_collection.find({"region_id": region_id}, {"order_history": 1}).limit(limit))
        return customers
    
    def get_top_customers_by_region(self, region_id: str, limit: int = 10, sort_by: str = "total_spent") -> List[Dict]:
        """Get top customers by spending or order count by region"""
        sort_field = sort_by if sort_by in ["total_spent", "total_orders", "last_order_date"] else "total_spent"
        sort_direction = -1 if sort_field != "last_order_date" else -1
        
        pipeline = [
            {"$match": {"region_id": region_id}},
            {"$sort": {sort_field: sort_direction}},
            {"$limit": limit}
        ]
        
        customers = list(self.customer_collection.aggregate(pipeline))
        
        # Convert ObjectId to string
        for customer in customers:
            if "_id" in customer:
                customer["_id"] = str(customer["_id"])
                
        return customers
    
    def get_top_customers_by_business(self, business_id: str, limit: int = 10, sort_by: str = "total_spent") -> List[Dict]:
        """Get top customers by spending or order count by business"""
        sort_field = sort_by if sort_by in ["total_spent", "total_orders", "last_order_date"] else "total_spent"
        sort_direction = -1 if sort_field != "last_order_date" else -1
        
        pipeline = [
            {"$match": {"order_history.business_id": business_id}},
            {"$sort": {sort_field: sort_direction}},
            {"$limit": limit}
        ]
        
        customers = list(self.customer_collection.aggregate(pipeline))
        
        # Convert ObjectId to string
        for customer in customers:
            if "_id" in customer:
                customer["_id"] = str(customer["_id"])
                
        return customers
    
    def get_customers_by_business(self, business_id: str, limit: int = 100) -> List[Dict]:
        """Get customers who have ordered from a specific business"""
        customers = list(self.customer_collection.find(
            {"order_history.business_id": business_id}
        ).limit(limit))
        
        # Convert ObjectId to string
        for customer in customers:
            customer["_id"] = str(customer["_id"])
        
        return customers
    
    def get_customer_summary_stats(self) -> Dict:
        """Get overall customer statistics"""
        pipeline = [
            {
                "$group": {
                    "_id": None,
                    "total_customers": {"$sum": 1},
                    "total_orders": {"$sum": "$total_orders"},
                    "total_revenue": {"$sum": "$total_spent"},
                    "avg_orders_per_customer": {"$avg": "$total_orders"},
                    "avg_spending_per_customer": {"$avg": "$total_spent"}
                }
            }
        ]
        
        result = list(self.customer_collection.aggregate(pipeline))
        return result[0] if result else {
            "total_customers": 0,
            "total_orders": 0,
            "total_revenue": 0,
            "avg_orders_per_customer": 0,
            "avg_spending_per_customer": 0
        }
    
    def search_customers(self, search_term: str, limit: int = 50) -> List[Dict]:
        """Search customers by name, email, or phone"""
        regex_pattern = {"$regex": search_term, "$options": "i"}
        query = {
            "$or": [
                {"name": regex_pattern},
                {"email": regex_pattern},
                {"phone": regex_pattern}
            ]
        }
        
        customers = list(self.customer_collection.find(query).limit(limit))
        
        # Convert ObjectId to string
        for customer in customers:
            customer["_id"] = str(customer["_id"])
        
        return customers
    
    def delete_customer(self, customer_id: str) -> bool:
        """Delete a customer record"""
        result = self.customer_collection.delete_one({"customer_id": customer_id})
        return result.deleted_count > 0
    
    def get_customers_by_region(self, region_id: str, limit: int = 100) -> List[Dict]:
        """Get customers who primarily order from a specific region"""
        customers = list(self.customer_collection.find(
            {"region_id": region_id}
        ).sort("total_spent", -1).limit(limit))
        
        # Convert ObjectId to string
        for customer in customers:
            customer["_id"] = str(customer["_id"])
        
        return customers
    
    def get_customers_by_geo_location(self, latitude: float, longitude: float, max_distance: float = 5000) -> List[Dict]:
        """Get customers within a certain distance from a location"""
        query = {
            "geo_location": {
                "$near": {
                    "$geometry": {
                        "type": "Point",
                        "coordinates": [longitude, latitude]
                    },
                    "$maxDistance": max_distance
                }
            }
        }
        
        customers = list(self.customer_collection.find(query))
        
        # Convert ObjectId to string
        for customer in customers:
            customer["_id"] = str(customer["_id"])
        
        return customers
    
    def update_customer_region(self, customer_id: str, region_id: str) -> bool:
        """Update customer's region assignment"""
        result = self.customer_collection.update_one(
            {"customer_id": customer_id},
            {"$set": {"region_id": region_id, "updated_at": datetime.now()}}
        )
        return result.modified_count > 0
    
    def update_customer_geo_location(self, customer_id: str, latitude: float, longitude: float) -> bool:
        """Update customer's geo-location"""
        geo_location = {
            "type": "Point",
            "coordinates": [longitude, latitude]
        }
        
        result = self.customer_collection.update_one(
            {"customer_id": customer_id},
            {"$set": {"geo_location": geo_location, "updated_at": datetime.now()}}
        )
        return result.modified_count > 0
    
    def get_region_customer_stats(self, region_id: str) -> Dict:
        """Get customer statistics for a specific region"""
        pipeline = [
            {"$match": {"region_id": region_id}},
            {
                "$group": {
                    "_id": None,
                    "total_customers": {"$sum": 1},
                    "total_orders": {"$sum": "$total_orders"},
                    "total_revenue": {"$sum": "$total_spent"},
                    "avg_orders_per_customer": {"$avg": "$total_orders"},
                    "avg_spending_per_customer": {"$avg": "$total_spent"}
                }
            }
        ]
        
        result = list(self.customer_collection.aggregate(pipeline))
        return result[0] if result else {
            "total_customers": 0,
            "total_orders": 0,
            "total_revenue": 0,
            "avg_orders_per_customer": 0,
            "avg_spending_per_customer": 0
        }
    
    def get_top_customers_by_region(self, region_id: str, limit: int = 10, sort_by: str = "total_spent") -> List[Dict]:
        """Get top customers in a specific region"""
        sort_field = sort_by if sort_by in ["total_spent", "total_orders", "last_order_date"] else "total_spent"
        sort_direction = -1 if sort_field != "last_order_date" else -1
        
        customers = list(self.customer_collection.find(
            {"region_id": region_id}
        ).sort(sort_field, sort_direction).limit(limit))
        
        # Convert ObjectId to string
        for customer in customers:
            customer["_id"] = str(customer["_id"])
        
        return customers
