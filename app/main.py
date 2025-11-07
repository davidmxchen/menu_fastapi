import asyncio
import base64
import binascii
import io
from typing import List, Optional
from fastapi import Depends, FastAPI, WebSocket, WebSocketDisconnect, File, UploadFile, Form, HTTPException, Response, status
from fastapi.encoders import jsonable_encoder
from fastapi.templating import Jinja2Templates
from fastapi.staticfiles import StaticFiles
from fastapi.requests import Request
import jwt
from fastapi.security import OAuth2PasswordBearer
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.security import HTTPBearer
from fastapi.security import HTTPAuthorizationCredentials
from jose import jwt
from jose.exceptions import JWTError

import pytesseract
from PIL import Image
from io import BytesIO
import json
import random
import traceback
import uuid
from pydantic import BaseModel
from datetime import datetime, timedelta
from app.models import EmergencyEvent, GeoLocation

# Custom JSON encoder for handling datetime objects and MongoDB ObjectId
def datetime_json_encoder(obj):
    if isinstance(obj, datetime):
        return obj.isoformat()
    # Handle MongoDB ObjectId
    if str(type(obj)) == "<class 'bson.objectid.ObjectId'>":
        return str(obj)
    raise TypeError(f"Object of type {type(obj)} is not JSON serializable")
from fastapi.responses import JSONResponse, StreamingResponse

#from pyspark import SparkContext, SparkConf
#from pyspark.sql import SparkSession
#from pyspark.sql.functions import col
from typing import Dict, List
from kafka import KafkaConsumer, KafkaProducer
import aioredis
import threading
import logging
from pydantic import BaseModel
from typing import Dict
from .models import CancellationRequest, DeliveryLog, DeliveryTransaction, DriverModule, DriverSession, EmergencyEvent, OrderPackageLogEntry, PackageSize, RegionMongoDB, RegionModel, PaymentTransaction, RefundTransaction, AccountingEntry, Survey
from shapely.geometry import Polygon

import openai
from dotenv import load_dotenv
import os

from .models import MenuModel, ChatMongoClient, OrderModule, Order, OrderPackage, OrderDetails, Driver, GeoLocation, CustomerModule
from .image_processing import process_image
from .openai_image_processing import process_image_openai
from .google_image_processing import process_image_google
from .process_image_with_llm import process_image_with_llm

from .services.delivery_processor import DeliveryProcessor
from .services.cancellation_service import CancellationService
from .services.emergency_detection_service import EmergencyDetectionService
from .services.delivery_verification_service import DeliveryVerificationService
import multiprocessing
import httpx
from bson import ObjectId

from passlib.context import CryptContext
import time

# Stripe imports for payment processing
import stripe
from decimal import Decimal

# Geopy for distance calculations
from geopy.distance import geodesic

# Driver authentication models
class DriverLoginRequest(BaseModel):
    phone: str
    auth_code: str

class DriverLoginResponse(BaseModel):
    success: bool
    token: str
    driver_id: str
    message: str
    driver_info: Optional[Dict] = None

# Initialize Stripe with API key from environment
stripe.api_key = os.getenv("STRIPE_SECRET_KEY", "")
if not stripe.api_key:
    raise ValueError("STRIPE_SECRET_KEY environment variable is required")

print("check stripe api key", stripe.api_key)

# Prefer application logger
app_logger = logging.getLogger("uvicorn.error")

def parse_address_to_dict(address: str) -> Optional[Dict]:
    """
    Parse a string address into a dictionary format expected by the Customer model.
    
    Args:
        address: String address in format "street, city, state" or "street, city, state zip"
        
    Returns:
        Dictionary with address components or None if parsing fails
    """
    if not address or not isinstance(address, str):
        return None
        
    try:
        # Parse the address string into a dictionary format
        # Assuming format: "street, city, state" or "street, city, state zip"
        address_parts = address.split(', ')
        if len(address_parts) >= 3:
            street = address_parts[0]
            city = address_parts[1]
            state_zip = address_parts[2].split(' ') if len(address_parts) == 3 else address_parts[2:]
            state = state_zip[0] if state_zip else ''
            zip_code = state_zip[1] if len(state_zip) > 1 else ''
            
            return {
                'street': street,
                'city': city,
                'state': state,
                'zip': zip_code
            }
        else:
            # If we can't parse it properly, store as full_address
            return {
                'full_address': address
            }
    except Exception:
        # If parsing fails, store as full_address
        return {
            'full_address': address
        }
# Pydantic models for delivery charge calculation and payment flow
class DeliveryChargeRequest(BaseModel):
    """Request model for delivery charge calculation"""
    business_id: str
    pickup_address: str
    delivery_address: str
    order_amount: float  # Subtotal before delivery charge
    order_items: List[Dict] = []  # Optional: for weight/size calculation

class DeliveryChargeResponse(BaseModel):
    """Response model for delivery charge calculation"""
    delivery_available: bool
    delivery_charge: float = 0.0
    estimated_delivery_time: Optional[int] = None  # in minutes
    region_id: Optional[str] = None
    pickup_location: Optional[Dict] = None
    delivery_location: Optional[Dict] = None
    distance_km: Optional[float] = None
    message: str = ""

class PaymentIntentRequest(BaseModel):
    """Request model for creating payment intent"""
    order_data: Dict  # Complete order data
    delivery_charge: float
    total_amount: float
    customer_email: str
    customer_name: Optional[str] = None
    customer_phone: Optional[str] = None
    currency: str = "usd"  # Default to USD
    payment_method: str = "card"  # Default to card payment

class PaymentIntentResponse(BaseModel):
    """Response model for payment intent creation"""
    payment_intent_id: str
    client_secret: str
    total_amount: float
    currency: str = "usd"
    order_id: str

class OrderSubmissionRequest(BaseModel):
    """Request model for final order submission after payment"""
    order_data: Dict
    payment_intent_id: str
    delivery_charge: float
    total_amount: float
    payment_status: str = "paid"

app = FastAPI()

# Authentication settings
SECRET_KEY = os.getenv("JWT_SECRET", "your-secret-key")  # Use environment variable in production
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Password hashing context
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# OAuth2 scheme for token authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="token")

# host name of this server, this server may have multiple replicas in deployment, each replica has unique hostname
LOCAL_SERVER_ID = os.getenv("HOSTNAME")
if LOCAL_SERVER_ID is None:
    LOCAL_SERVER_ID = str(random.randint(10000, 99999))
print(f"Local Server ID: {LOCAL_SERVER_ID}")

# Kafka configuration
KAFKA_BROKERS = "localhost:9092"
ASSIGNMENTS_TOPIC = "driver-assignments"

load_dotenv() 
# Google Maps API key from environment
GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "")
if not GOOGLE_MAPS_API_KEY:
    raise ValueError("GOOGLE_MAPS_API_KEY environment variable is required")
openai.api_key = os.getenv("OPENAI_API_KEY", "")
if not openai.api_key:
    raise ValueError("OPENAI_API_KEY environment variable is required")  


mongo_service = 'mongodb://localhost:27017/'
mongo_port = 27017
# Initialize the MongoDB client
db_client = ChatMongoClient(mongo_service)  #('mongodb://mongodb-service:27017/')
region_db = RegionMongoDB(mongo_service)
order_module_db = OrderModule(mongo_service)
driver_module = DriverModule(mongo_service)
menu_model = MenuModel(mongo_service)
customer_module = CustomerModule(mongo_service)

# Initialize fault tolerance services
cancellation_service = CancellationService(order_module_db)
emergency_detection_service = EmergencyDetectionService(order_module_db)
delivery_verification_service = DeliveryVerificationService(order_module_db)

# Initialize Redis client for phone verification
redis_client = None


# Initialize Kafka producer and consumer
producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    value_serializer=lambda v: json.dumps(v).encode('utf-8'),
    key_serializer=lambda k: k.encode('utf-8') if k else None
)

consumer = KafkaConsumer(
    "order_assignments",
    bootstrap_servers=KAFKA_BROKERS,
    auto_offset_reset="earliest",
    group_id="assignment-consumers",
    value_deserializer=lambda v: json.loads(v.decode('utf-8')),
    key_deserializer=lambda k: k.decode('utf-8') if k else None
)

# Create Spark session
#spark = SparkSession.builder \
#    .appName("DeliveryProcessor") \
#    .master("local[*]") \
#    .getOrCreate()

#redis_service = 'redis://redis-service:6379' # 'redis://localhost'
redis_service = 'redis://localhost:6379' # 'redis://redis-service:6379'
redis_port = 6379
class RedisStorage:
    def __init__(self, redis):
        self.redis = redis

    @classmethod
    async def create(cls):
        #redis = await aioredis.create_redis_pool(redis_service) # change back to this when deploy to kubectl
        redis = await aioredis.from_url(redis_service, decode_responses=False)
        return cls(redis)    

    async def store_data(self, file: bytes) -> str:
        key = str(uuid.uuid4())
        # Store for one month
        await self.redis.setex(key, 3600 * 24 * 30, file)
        return key

    async def retrieve_data(self, key: str) -> bytes:
        return await self.redis.get(key)
    
    async def store_data_with_key(self, key, file: bytes) -> str:
        # Store for one month
        await self.redis.setex(key, 3600 * 24 * 30, file)
        return key
    
redis_client = None
storage = None

@app.on_event("startup")
async def startup_event():
    global redis_client
    #redis_client = await aioredis.create_redis_pool(redis_service) # change back to this on kubectl
    redis_client = await aioredis.from_url(redis_service)
    # Start the Redis Pub/Sub listener
    asyncio.create_task(listen_to_channel(LOCAL_SERVER_ID))
    print(f"Started listening to channel for server: {LOCAL_SERVER_ID}")
    global storage
    storage = await RedisStorage.create()

@app.on_event("shutdown")
async def on_shutdown():
    """
    Clean up resources during server shutdown.
    """
    pubsub = redis_client.pubsub()
    await pubsub.unsubscribe(f"server:{LOCAL_SERVER_ID}")
    print(f"Unsubscribed from channel for server: {LOCAL_SERVER_ID}")
    await redis_client.close()
    print("Unsubscribed from channel and Redis connection closed.")

@app.get("/get_nearby_cities")
async def get_nearby_cities(lat: float, lng: float, max_distance: float):
    print(f"Getting nearby cities for lat: {lat}, lng: {lng}, max_distance: {max_distance}")
    cities = db_client.find_nearby_cities_with_geo(lat, lng, max_distance)
    print(f"Found {len(cities)} nearby cities")
    return cities

# Redis PubSub functions for listening to messages called to this server from other servers
# server_id for this server is LOCAL_SERVER_ID
async def listen_to_channel(server_id: str):
    pubsub = redis_client.pubsub()
    print(f"Listening to channel for server: {server_id}")
    await pubsub.subscribe(f"server:{server_id}")

    async for message in pubsub.listen():
        if message["type"] == "message":
            data = json.loads(message["data"])
            user_id = data["receiver_id"]
            session_name = data["session_name"]            
            message_content = data["message"]
            
            # Send the message to the WebSocket
            local_key = f"{user_id}:{session_name}"
            websocket = local_websockets.get(local_key)
            print(f"WebSocket: {websocket}")
            if websocket:
                print(f"Sending message to WebSocket: {message_content}")
                await websocket.send_text(message_content)


def get_region_center(region_polygon: dict) -> Dict[str, float]:
    polygon = Polygon(region_polygon['coordinates'][0])
    centroid = polygon.centroid
    return {'lat': centroid.y, 'lng': centroid.x}

def get_map_area_for_control_panel(region_id: str) -> Dict:
    """
    Based on the control_id, the whole map control area is set and can be retrieved from redis or mongodb
    Fetch the map area associated with the control_id from Redis.
    """
    region = region_db.get_region(region_id)
    #print(f"Region data for control ID {region_id}: {region}")
    if region:
        center = get_region_center(region.region_polygon)
        return {
            'center': center, 
            'zoom': 16,
            'region_polygon': region.region_polygon
        }
    else:
        # Default to New York
        return {
            'center': { 'lat': 40.7534924, 'lng': -73.8313948 }, 
            'zoom': 16,
        }
# Local storage for WebSocket objects
local_websockets = {}
# Define the type for a session: a dictionary where keys are session names and values are WebSocket connections
SessionDict = Dict[str, WebSocket]

# Define the type for the active connections: a dictionary where keys are user IDs and values are session dictionaries
ActiveConnectionsDict = Dict[str, SessionDict]

# Initialize the active connections dictionary
active_connections: ActiveConnectionsDict = {}
# Dictionary to store user settings, such as language preferences, so the server can decide if it needs to translate messages
# based on user's preferences of language settings
user_settings: Dict[str, Dict] = {}

testing_socket = {}

logging.basicConfig(level=logging.INFO)

# Helper functions
async def add_connection_to_redis(user_id: str, server_id: str, session_name: str):
    """
    Add WebSocket connection metadata to Redis.
    """
    key = f"websocket:{user_id}"
    value = {"server_id": server_id, "session_name": session_name}
    await redis_client.hset(key, session_name, json.dumps(value))

async def remove_connection_from_redis(user_id: str, session_name: str):
    """
    Remove connection metadata from Redis.
    """
    key = f"websocket:{user_id}"


async def connect_user(user_id: str, session_name: str, websocket: WebSocket):
    if user_id not in active_connections:
        active_connections[user_id] = {}
    active_connections[user_id][session_name] = websocket  

async def disconnect_user(user_id: str, session_name: str):
    if user_id in active_connections and session_name in active_connections[user_id]:
        del active_connections[user_id][session_name]
        if not active_connections[user_id]:
            del active_connections[user_id]

# Dictionary to store WebSocket connections
control_sockets = {}
control_sockets_lock = asyncio.Lock()

# Add a WebSocket connection
async def add_control_socket(control_id: str, websocket: WebSocket):
    async with control_sockets_lock:
        control_sockets[control_id] = websocket
        print(f"Added WebSocket connection for control ID: {control_id}")

# Retrieve a WebSocket connection
async def get_control_sockets(control_id: str) -> WebSocket:
    print(f"Getting WebSocket connection for control ID: {control_id}")
    async with control_sockets_lock:
        return control_sockets.get(control_id)    

async def get_business_settings(business_id: str) -> dict:
    """
    Retrieve business settings including delivery configuration.
    Returns default values if settings not found.
    """
    try:
        # Get business settings from database
        business = business_db.get_business_by_id(business_id)
        if business and "settings" in business:
            return business["settings"]
        
        # Return default settings if not found
        return {
            "default_delivery_fee": 5.00,
            "delivery_radius_miles": 5.0,
            "min_order_amount": 15.00,
            "free_delivery_threshold": 50.00
        }
    except Exception as e:
        print(f"Error getting business settings: {str(e)}")
        # Return default settings on error
        return {
            "default_delivery_fee": 5.00,
            "delivery_radius_miles": 5.0,
            "min_order_amount": 15.00,
            "free_delivery_threshold": 50.00
        }

async def geocode_address(address: str) -> tuple:
    """
    Convert a street address to latitude and longitude using Google Maps Geocoding API.
    Includes timeout handling and error reporting.
    """
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(
                "https://maps.googleapis.com/maps/api/geocode/json",
                params={"address": address, "key": GOOGLE_MAPS_API_KEY}
            )
            if response.status_code == 200:
                data = response.json()
                if data["status"] == "OK":
                    location = data["results"][0]["geometry"]["location"]
                    return location["lat"], location["lng"]
                else:
                    print(f"Geocoding API error: {data['status']}")
                    raise ValueError(f"Geocoding failed: {data.get('error_message', data['status'])}")
            else:
                print(f"Geocoding request failed with status code: {response.status_code}")
                raise ValueError(f"Geocoding request failed with status code: {response.status_code}")
    except httpx.ConnectTimeout:
        print(f"Connection timeout when geocoding address: {address}")
        raise ValueError("Connection timeout when contacting geocoding service")
    except httpx.TimeoutException:
        print(f"Request timeout when geocoding address: {address}")
        raise ValueError("Request timeout when contacting geocoding service")
    except Exception as e:
        print(f"Error geocoding address: {address}. Error: {str(e)}")
        raise ValueError(f"Geocoding error: {str(e)}")

async def reverse_geocode(lat: float, lng: float) -> str:
    """
    Convert latitude and longitude to a street address using Google Maps Geocoding API.
    """
    async with httpx.AsyncClient() as client:
        response = await client.get(
            "https://maps.googleapis.com/maps/api/geocode/json",
            params={"latlng": f"{lat},{lng}", "key": GOOGLE_MAPS_API_KEY}
        )
        if response.status_code == 200:
            data = response.json()
            if data["status"] == "OK" and data["results"]:
                # Return the formatted address of the first result
                return data["results"][0]["formatted_address"]
        # If we couldn't get an address, return a formatted coordinate string
        return f"Location at {lat:.6f}, {lng:.6f}"

@app.get("/get_center_geo_for_address")
async def get_center_geo_for_address(address: str):
    """
    Get the center geo for an address using Google Maps Geocoding API.
    """
    print(f"Getting center geo for address: {address}")
    try:
        lat, lng = await geocode_address(address)
        return {"lat": lat, "lng": lng}
    except ValueError as e:
        return {"error": str(e)}

@app.post("/auth/driver/login")
async def driver_auth_login(login_request: DriverLoginRequest):
    """
    Driver login endpoint with phone and auth code.
    Returns real driver info from MongoDB if driver exists.
    """
    print(f"NEW AUTH ENDPOINT CALLED: phone={login_request.phone}, auth_code={login_request.auth_code}")
    print("driver_login login_request: ", login_request)
    try:
        # Basic validation
        if not login_request.phone or not login_request.auth_code:
            return DriverLoginResponse(
                success=False,
                token="",
                driver_id="",
                message="Phone and auth code are required"
            )
        
        # Basic format validation
        if len(login_request.auth_code) < 4:
            return DriverLoginResponse(
                success=False,
                token="",
                driver_id="",
                message="Invalid auth code"
            )
        
        cleaned_phone = login_request.phone.replace("+", "").replace("-", "").replace(" ", "")
        if len(cleaned_phone) < 10:
            return DriverLoginResponse(
                success=False,
                token="",
                driver_id="",
                message="Invalid phone number"
            )
        
        # Get driver from database by phone
        driver_data = driver_module.get_driver_by_phone(login_request.phone)
        print("driver_login driver_data: ", driver_data)
        if not driver_data:
            # If driver not found, return error
            return DriverLoginResponse(
                success=False,
                token="",
                driver_id="",
                message="Driver not found with this phone number"
            )
        
        # Check if driver is approved
        if driver_data.get("approval_status") != "APPROVED":
            return DriverLoginResponse(
                success=False,
                token="",
                driver_id="",
                message=f"Driver account is {driver_data.get('approval_status', 'PENDING').lower()}. Please contact support."
            )
        
        # For now, accept any 4+ digit auth code (mock validation)
        # In production, you would verify the auth code against SMS/email verification
        
        # Generate mock token (in production, use proper JWT)
        mock_token = f"mock_jwt_token_{uuid.uuid4().hex}"
        
        # Return success with real driver data
        return DriverLoginResponse(
            success=True,
            token=mock_token,
            driver_id=driver_data["driver_id"],
            message="Login successful",
            driver_info={
                "name": driver_data.get("name", ""),
                "email": driver_data.get("email", ""),
                "phone": driver_data.get("phone", ""),
                "region_id": driver_data.get("region_id", ""),
                "status": driver_data.get("status", ""),
                "approval_status": driver_data.get("approval_status", ""),
                "avatar_url": driver_data.get("avatar_url", ""),
                "driver_vehicle": driver_data.get("driver_vehicle", "")
            }
        )
        
    except Exception as e:
        return DriverLoginResponse(
            success=False,
            token="",
            driver_id="",
            message=f"Login failed: {str(e)}"
        )

@app.post("/driver/status")
async def update_driver_status(request: Request):
    """
    Receives a driver status update from a driver.
    Expected JSON payload example:
    {
      "region_id": "Queens",
      "driver_id": "driver_123",
      "name": "John Doe",
      "driver_location": {
        "latitude": 40.758,
        "longitude": -73.828
        },
      "status": "available"
    }
    """
    data = await request.json()
    region_id = data.get("region_id")
    driver_id = data.get("driver_id")
    if not region_id or not driver_id:
        raise HTTPException(status_code=400, detail="Missing region_id or driver_id")
    
    # Build the Redis hash key.
    key = f"driver:{region_id}:{driver_id}"
    # Save the driver status into a Redis hash.
    await redis_client.hset(key, mapping=data)
    
    # Publish the status update on a Redis channel for the region.
    channel = f"{region_id}:driver_update"
    await redis_client.publish(channel, json.dumps(data))
    latitude = data["driver_location"]["latitude"]
    longitude = data["driver_location"]["longitude"]
    redis_client.geoadd(f"drivers:{region_id}", longitude, latitude, driver_id)
    #redis_client.expire(redis_key, 120)
    return {"status": "Driver location updated"}

async def find_nearest_driver(region_id: str, lng: float, lat: float, radius_km: float = 1.0):
    geo_key = f"drivers:{region_id}"
    # GEORADIUS returns a list of driver IDs and distances
    return await redis_client.georadius(geo_key, lng, lat, radius_km, unit="km", withdist=True)

async def handle_redis_messages(websocket: WebSocket, pubsub, driver_update_channel: str, new_orders_channel: str, order_update_channel: str):
    pass

@app.websocket("/ws/control_panel/{region_id}")
async def websocket_control_panel(websocket: WebSocket, region_id: str):
    # Ensure Redis client is initialized in test/sync contexts
    global redis_client
    if redis_client is None:
        try:
            redis_client = await aioredis.from_url(redis_service)
        except Exception as e:
            await websocket.close(code=1011)
            return
    await websocket.accept()
    print(f"WebSocket connection established for control ID: {region_id}")
    
    pubsub = redis_client.pubsub()
    driver_update_channel = f"{region_id}:driver_update"
    new_orders_channel = f"{region_id}:new_order"
    order_update_channel = f"{region_id}:order_update" 
    print("control_panel channels, driver_update_channel: ", driver_update_channel, "new_orders_channel: ", new_orders_channel, "order_update_channel: " , order_update_channel)
    
    try:
        await redis_client.ping()
        print("Redis connection successful")
    except Exception as e:
        print(f"Redis connection failed: {e}")
        return
    
    try:
        await pubsub.subscribe(driver_update_channel)
        await pubsub.subscribe(new_orders_channel)
        await pubsub.subscribe(order_update_channel)
        print("Successfully subscribed to all channels")
    except Exception as e:
        print(f"Error during subscription: {e}")
        return
    
    try:
        map_area = get_map_area_for_control_panel(region_id)
        print(f"Map area for control ID {region_id}: {map_area}")
        
        if not map_area or "region_polygon" not in map_area:
            print(f"Invalid region ID or no polygon data for region: {region_id}")
            await websocket.close(code=1008)  # Policy Violation
            return
            
        await websocket.send_json({
            "message_type": "map_update",
            "center": map_area["center"],
            "zoom": map_area["zoom"],
            "region_polygon": map_area["region_polygon"]
        })
        print(f"Sent map update to WebSocket for control ID: {region_id}")

        # Simple message handling loop
        while True:
            # Check for Redis messages
            message = await pubsub.get_message(ignore_subscribe_messages=True)
            if message:
                print("Raw Redis message received:")
                channel = message["channel"].decode('utf-8')
                data = message["data"].decode('utf-8')
                # print("received data from channel in handle_redis_messages==>", channel)
                #message_type = "unknown"
                try:
                    parsed_data = json.loads(data)
                    #print("Parsed message data:", parsed_data)
                    if channel == driver_update_channel:
                        # Two kinds of update messages combined in one channel
                        message_type = "driver_update"
                        message_data = {
                            "message_type": message_type,
                            "data": parsed_data
                        }
                        await websocket.send_json(message_data)
                        print("Sent driver update to control panel")
                    elif channel == new_orders_channel:
                        #message_type = "new_order"
                        await websocket.send_json(parsed_data)
                        print("Sent new order to control panel")
                    elif channel == order_update_channel:
                        #message_type = "order_update"
                        await websocket.send_json(parsed_data)
                        print("Sent order update to control panel")
                    else:
                        print("Unknown data received", parsed_data)
                except json.JSONDecodeError as e:
                    print(f"Error parsing message data: {e}")
            
            # Check for WebSocket messages with timeout
            try:
                ws_data = await asyncio.wait_for(websocket.receive_text(), timeout=0.1)
                ws_data = json.loads(ws_data)
                print("rcv control ws data", ws_data)
                if ws_data["message_type"] == "order_assignment":
                    print("received order assignment data from control panel")
                    await assign_order_to_driver(ws_data["data"], websocket)
            except asyncio.TimeoutError:
                # No WebSocket message, continue to check Redis
                continue
            except WebSocketDisconnect:
                print("WebSocket disconnected")
                break
            except Exception as e:
                print(f"Error handling WebSocket message: {e}")
                continue

    except Exception as e:
        print(f"Error in control panel WebSocket: {e}")
    finally:
        print("Cleaning up WebSocket connection")
        await pubsub.unsubscribe(driver_update_channel)
        await pubsub.unsubscribe(new_orders_channel)
        await pubsub.unsubscribe(order_update_channel)
        await pubsub.close()
        print("Cleanup complete")

async def assign_order_to_driver(data: dict, websocket: WebSocket):
    driver_id = data.get("driver_id")
    order_package_id = data.get("order_package_id")
    assignment_protocol = data.get("assignment_protocol")
    print("assign_order_to_driver driver_id: ", driver_id, "order_package_id: ", order_package_id, "assignment_protocol: ", assignment_protocol)
    if assignment_protocol == "manual":
        print("manual assignment")
        # manual assignment, assign the order to the driver, using redis to find the nearest driver
        await assign_order_to_driver_manual(driver_id, order_package_id, websocket)
    elif assignment_protocol == "auto":
        # auto assignment, assign the order to the driver automatically, don't know driver_id yet
        await assign_order_to_driver_auto(order_package_id, websocket)
    else:
        await websocket.send_text(json.dumps({"error": "Invalid assignment protocol"}))

async def assign_order_to_driver_auto(order_package_id: str, websocket: WebSocket):
    """Auto-assign an order to the nearest available driver."""
    # Get the order package
    order_package = order_module_db.get_order_package_object(order_package_id)
    if not order_package:
        await websocket.send_text(json.dumps({"error": "Order package not found"}))
        return
    print("testing auto assign order to driver")
    # Handle pickup_location which might be a dict or GeoLocation object
    pickup_location = order_package.pickup_location
    if hasattr(pickup_location, 'lng') and hasattr(pickup_location, 'lat'):
        # It's a GeoLocation object
        pickup_lng = pickup_location.lng
        pickup_lat = pickup_location.lat
    elif isinstance(pickup_location, dict):
        # It's a dictionary
        pickup_lng = pickup_location.get('lng') or pickup_location.get('longitude')
        pickup_lat = pickup_location.get('lat') or pickup_location.get('latitude')
    else:
        await websocket.send_text(json.dumps({"error": "Invalid pickup location format"}))
        return
    print("finding nearest available drivers with pickup_location: ", pickup_location)
    # Find nearest available drivers
    nearest_drivers = await find_nearest_driver(
        order_package.region_id,
        pickup_lng,
        pickup_lat,
        5.0
    )
    print("nearest_drivers: ", nearest_drivers)
    for driver in nearest_drivers:
        driver_id_raw = driver[0]
        # Decode driver_id if it's bytes
        driver_id = driver_id_raw.decode('utf-8') if isinstance(driver_id_raw, bytes) else driver_id_raw
        # Check if driver is available
        print("checking driver: ", driver_id)
        
        # Construct the Redis key
        driver_key = f"driver:{order_package.region_id}:{driver_id}"
        print("checking driver key: ", driver_key)
        
        # Get driver data from Redis
        driver_data = await redis_client.hgetall(driver_key)
        print("driver_data: ", driver_data)
        
        # Convert byte keys/values to strings
        driver_data_decoded = {}
        for key, value in driver_data.items():
            key_str = key.decode('utf-8') if isinstance(key, bytes) else key
            value_str = value.decode('utf-8') if isinstance(value, bytes) else value
            driver_data_decoded[key_str] = value_str
            
        print("driver_data_decoded: ", driver_data_decoded)
        
        if driver_data_decoded.get("driver_status") == "available":
            # Get driver name from driver_info JSON
            driver_name = "Unknown Driver"
            try:
                # Parse the driver_info JSON string
                if "driver_info" in driver_data_decoded:
                    driver_info = json.loads(driver_data_decoded["driver_info"])
                    driver_name = driver_info.get("name", "Unknown Driver")
                    print(f"Extracted driver name from driver_info: {driver_name}")
            except Exception as e:
                print(f"Error parsing driver_info JSON: {e}")
            
            # Log the driver assignment
            order_module_db.log_driver_assigned(order_package_id, driver_id, driver_name, f"Driver {driver_name} assigned via auto assignment", "auto", "Auto assignment based on proximity")
            print("logging driver assignment: ", driver_name)
            # Prepare notification data
            notification_data = {
                "message_type": "order_assignment",
                "data": {
                    "order_package_id": order_package.order_package_id,
                    "unique_id": order_package.unique_id,
                    "order_id": order_package.order_id,
                    "driver_id": driver_id,
                    "pickup_location": pickup_location.model_dump() if hasattr(pickup_location, 'model_dump') else pickup_location,
                    "delivery_location": order_package.delivery_location.model_dump() if order_package.delivery_location and hasattr(order_package.delivery_location, 'model_dump') else order_package.delivery_location,
                    "region_id": order_package.region_id,
                    "business_id": order_package.business_id,
                    "package_type": order_package.package_type,
                    "delivery_charge": order_package.delivery_charge,  # Added delivery charge for earnings
                    "order_total": order_package.order_total,  # Added order total
                    "assignment_protocol": "auto"
                }
            }
            print("preparing notification data: ", notification_data)
            # Publish to driver notifications
            await redis_client.publish(f"driver_notifications:{driver_id}", json.dumps(notification_data))
            print("published notification data to driver: ", driver_id)
            return

    await websocket.send_text(json.dumps({"error": "No available driver"}))
    print("no available driver")

async def assign_order_to_driver_manual(driver_id: str, order_package_id: str, websocket: WebSocket):
    """Manually assign an order to a specific driver."""
    # Get the order package
    print("assign_order_to_driver_manual driver_id: ", driver_id, "order_package_id: ", order_package_id)
    order_package = order_module_db.get_order_package_object(order_package_id)
    if not order_package:
        await websocket.send_text(json.dumps({"error": "Order package not found"}))
        return
    print("order_package pulled from db with id: ", order_package_id)
    
    # Handle pickup_location which might be a dict or GeoLocation object
    pickup_location = order_package.pickup_location
    if hasattr(pickup_location, 'lng') and hasattr(pickup_location, 'lat'):
        # It's a GeoLocation object
        pickup_lng = pickup_location.lng
        pickup_lat = pickup_location.lat
    elif isinstance(pickup_location, dict):
        # It's a dictionary
        pickup_lng = pickup_location.get('lng') or pickup_location.get('longitude')
        pickup_lat = pickup_location.get('lat') or pickup_location.get('latitude')
    else:
        await websocket.send_text(json.dumps({"error": "Invalid pickup location format"}))
        return
    
    # Check if driver is available
    #driver_data = await redis_client.hgetall(f"driver:{order_package.region_id}:{driver_id}")
    #if driver_data.get("status") != "available":
    #    await websocket.send_text(json.dumps({"error": "Driver is not available"}))
    #    return
    #print("driver found  from redis:", driver_data)
    
    # Get driver info for logging
    driver_info = await redis_client.hgetall(f"driver:{order_package.region_id}:{driver_id}")
    driver_name = driver_info.get("name", "Unknown Driver")
    
    # Log the driver assignment
    order_module_db.log_driver_assigned(order_package_id, driver_id, driver_name, f"Driver {driver_name} assigned via manual assignment", "manual", "Manual assignment by controller")
    
    # Prepare notification data
    notification_data = {
        "message_type": "order_assignment",
        "data": {
            "order_package_id": order_package.order_package_id,
            "unique_id": order_package.unique_id,
            "order_id": order_package.order_id,
            "driver_id": driver_id,
            "order_info": order_package.order_info,
            "pickup_location": pickup_location.model_dump() if hasattr(pickup_location, 'model_dump') else pickup_location,
            "delivery_location": order_package.delivery_location.model_dump() if order_package.delivery_location and hasattr(order_package.delivery_location, 'model_dump') else order_package.delivery_location,
            "region_id": order_package.region_id,
            "business_id": order_package.business_id,
            "package_type": order_package.package_type,
            "pickup_address": order_package.pickup_address,
            "delivery_address": order_package.delivery_address,
            "delivery_charge": order_package.delivery_charge,  # Added delivery charge for earnings
            "order_total": order_package.order_total,  # Added order total
            "assignment_protocol": "manual"
        }
    }
    print("publishing assignment data to driver now...", notification_data)
    print(f"Channel: driver_notifications:{driver_id}")
    print(f"Data: {json.dumps(notification_data, indent=2)}")
    
    # Publish to driver notifications
    try:
        result = await redis_client.publish(f"driver_notifications:{driver_id}", json.dumps(notification_data))
        print(f"Redis publish result: {result} subscribers received the message")
        if result == 0:
            print(f"WARNING: No subscribers found for channel driver_notifications:{driver_id}")
        else:
            print(f"SUCCESS: Message sent to {result} subscriber(s)")
    except Exception as e:
        print(f"ERROR publishing to Redis: {e}")
        await websocket.send_text(json.dumps({"error": f"Failed to publish to Redis: {str(e)}"}))
        return
    
    print("published assignment data to driver")

@app.websocket("/ws/driver_connection/{driver_id}")
async def websocket_driver_connection(websocket: WebSocket, driver_id: str):
    """
    WebSocket endpoint for drivers.
    The driver sends messages with types:
      - driver_status_update
      - driver_location_update
      - new_order (with response 'accept' or 'reject')
      - order_pickup (when arrived at store for pickup)
      - order_update (location updates while on delivery)
      - order_delivered (when the order is delivered)
    Each event is published to the Redis channel "order_updates:{order_package_id}"
    so that customers and stores can track order progress.
    """
    # Ensure Redis client is initialized (tests may not run startup_event)
    global redis_client
    if redis_client is None:
        try:
            redis_client = await aioredis.from_url(redis_service)
        except Exception as e:
            await websocket.close(code=1011)
            return
    await websocket.accept()
    pubsub = redis_client.pubsub()
    driver_notifications_channel = f"driver_notifications:{driver_id}"
    await pubsub.subscribe(driver_notifications_channel)
    
    print(f"Driver {driver_id} connected to WebSocket and subscribed to {driver_notifications_channel}")

    try:
        while True:
            # Check for Redis messages
            message = await pubsub.get_message(ignore_subscribe_messages=True)
            if message:
                channel = message["channel"].decode('utf-8')
                print(f"Driver {driver_id} received Redis message from channel: {channel}")
                data = json.loads(message["data"].decode("utf-8"))
                data_type = data.get("message_type")
                print(f"Driver {driver_id} received data_type: {data_type}")
                
                if channel == driver_notifications_channel:
                    if data_type == "order_assignment":
                        assignment_data = data.get("data")
                        print(f"Driver {driver_id} received order assignment: {assignment_data}")
                        await websocket.send_json({
                            "message_type": "order_assignment",
                            "data": assignment_data
                        })
                    elif data_type == "order_update":
                        update_data = data.get("data")
                        print(f"Driver {driver_id} received order update: {update_data}")
                        await websocket.send_json({
                            "message_type": "order_update",
                            "data": update_data
                        })
                    elif data_type == "emergency_reassignment":
                        # Handle emergency reassignment like a regular order assignment
                        # so the driver gets the same popup and UI experience
                        emergency_data = data.get("data")
                        print(f"Driver {driver_id} received emergency reassignment: {emergency_data}")
                        
                        # Send as order_assignment message type to reuse existing UI handling
                        await websocket.send_json({
                            "message_type": "emergency_reassignment",
                            "data": emergency_data
                        })
                    elif data_type == "emergency_order_removed":
                        emergency_data = data.get("data")
                        print(f"Driver {driver_id} received emergency order removed: {emergency_data}")
                        await websocket.send_json({
                            "message_type": "emergency_order_removed",
                            "data": emergency_data
                        })
                    else:
                        print(f"Driver {driver_id} received unknown data type: {data_type}")
                        await websocket.send_text(json.dumps({"error": "Unknown data type"}))
            
            # Check for WebSocket messages with timeout
            try:
                driver_data = await asyncio.wait_for(websocket.receive_text(), timeout=0.1)
                driver_data = json.loads(driver_data)
                print("driver_data received in websocket_driver_connection", driver_data)
                driver_data["driver_id"] = driver_id
                # print(f"Driver {driver_id} sent message: {driver_data.get('message_type')}")
                
                message_type = driver_data.get("message_type")
                data = driver_data.get("data")
                
                if message_type == "driver_status_update":
                    await handle_driver_status_update(data, websocket)
                elif message_type == "driver_location_update":
                    await handle_driver_location_update(data, websocket)
                elif message_type == "new_order":
                    print("received new order from driver dashboard in websocket_driver_connection")
                    await handle_order_assignment(data, websocket)
                elif message_type == "order_update":
                    # Ensure driver_id is included in the data
                    if data and isinstance(data, dict):
                        if not data.get("driver_id"):
                            data["driver_id"] = driver_id
                        await handle_order_update(data, websocket)
                elif message_type == "driver_emergency":
                    await handle_driver_emergency(data, websocket)
                else:
                    await websocket.send_text(json.dumps({"error": "Unknown data type"}))
                    
            except asyncio.TimeoutError:
                # No WebSocket message, continue to check Redis
                continue
            except WebSocketDisconnect:
                print(f"Driver {driver_id} disconnected from WebSocket")
                break
            except Exception as e:
                print(f"Error processing WebSocket message: {e}")
                await websocket.send_text(json.dumps({"error": f"Processing error: {str(e)}"}))
            
    except WebSocketDisconnect:
        print(f"Driver {driver_id} disconnected from WebSocket")
    except Exception as e:
        print(f"Error in driver WebSocket connection for {driver_id}: {e}")
    finally:
        print(f"Cleaning up driver {driver_id} WebSocket connection")
        try:
            await pubsub.unsubscribe(driver_notifications_channel)
        except Exception:
            pass
        try:
            await pubsub.close()
        except Exception:
            pass
        print(f"Driver {driver_id} WebSocket cleanup complete")

async def handle_order_assignment(driver_data: dict, websocket: WebSocket):
    """Handle driver's response to order assignment."""
    print("handle_order_assignment driver_data:", driver_data)
    region_id = driver_data.get("region_id")
    driver_id = driver_data.get("driver_id")
    order_package_id = driver_data.get("order_package_id")
    business_id = driver_data.get("business_id")
    driver_info = driver_data.get("driver_info")

    if not all([region_id, driver_id, order_package_id]):
        await websocket.send_text(json.dumps({"error": "Missing required fields"}))
        return

    decision = driver_data.get("decision")
    print("handle_order_assignment decision:", decision)
    if decision == "accept":
        # Update package status to ASSIGNED
        success = order_module_db.assign_driver(order_package_id, driver_id, driver_info)
        if not success:
            await websocket.send_text(json.dumps({"error": "Failed to assign driver"}))
            return

        # Store active order in Redis for persistence (use same key structure as driver status)
        # Use a Redis set to store multiple active orders for the driver
        active_orders_key = f"driver:{region_id}:{driver_id}:active_orders"
        await redis_client.sadd(active_orders_key, order_package_id)
        
        # Set expiration time of 90 minutes (5400 seconds) for the active orders key
        await redis_client.expire(active_orders_key, 5400)
        
        # Also maintain backward compatibility with current_order field
        driver_key = f"driver:{region_id}:{driver_id}"
        await redis_client.hset(driver_key, "current_order", order_package_id)
        
        # We don't set expiration on the driver_key itself as it may contain other important fields,
        # but we can track this specific order with a separate expiring key
        order_expiry_key = f"order_expiry:{order_package_id}"
        await redis_client.set(order_expiry_key, driver_id, ex=5400)  # ex parameter sets expiration in seconds

        # Prepare update data
        update_data = {
            "message_type": "order_update",
            "data": {
                "order_package_id": order_package_id,
                "unique_id": driver_data.get("unique_id"),
                "order_id": driver_data.get("order_id"),
                "driver_id": driver_id,
                "region_id": region_id,
                "business_id": business_id,
                "package_status": "ASSIGNED",  # Delivery/logistics status
                "driver_info": driver_info,
                "driver_status": "on_pickup"
            }
        }
        print("handle_order_assignment update_data:", update_data)
        # Publish updates
        print(f"Publishing to order_tracking:{order_package_id} - {update_data}")
        await redis_client.publish(f"order_tracking:{order_package_id}", json.dumps(update_data))
        # Send to restaurant order_update channel (not orders)
        await redis_client.publish(f"restaurant:{business_id}:order_update", json.dumps(update_data))
        await redis_client.publish(f"{region_id}:order_update", json.dumps(update_data))
        print("handle_order_assignment published updates to redis, customer, restaurant, and control center")
        
        # Send order_accepted message back to driver
        await websocket.send_json({
            "message_type": "order_accepted",
            "data": {
                "order_package_id": order_package_id,
                "message": "Order accepted successfully"
            }
        })
    elif decision == "reject":
        print(f"Rejecting order {order_package_id} for driver {driver_id}")
        # Clear current order from Redis (use same key structure as driver status)
        await redis_client.hdel(f"driver:{region_id}:{driver_id}", "current_order")
        
        # Get order package details
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            await websocket.send_json({
                "message_type": "error",
                "data": {"message": "Order package not found"}
            })
            return
            
        # Mark order as rejected by this driver
        order_module_db.log_order_rejected(order_package_id, driver_id, f"Driver {driver_id} rejected the order")
        
        # Send notification to control panel about the rejection
        control_panel_message = {
            "message_type": "order_rejected",
            "data": {
                "order_package_id": order_package_id,
                "driver_id": driver_id,
                "driver_info": driver_info,
                "region_id": region_id,
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
        print(f"Sending order rejection notification to control panel: {control_panel_message}")
        # Publish to order_update channel for control panel
        await redis_client.publish(f"{region_id}:order_update", json.dumps(control_panel_message, default=datetime_json_encoder))
        
        # Send response back to driver
        rejected_data = {
            "message_type": "order_rejected",
            "data": {
                "order_package_id": order_package_id,
                "message": "Order rejected successfully"
            }
        }
        print(f"Sending order_rejected message back to driver: {rejected_data}")
        await websocket.send_json(rejected_data)
    else:
        await websocket.send_text(json.dumps({"error": "Invalid decision"}))

async def handle_driver_emergency(data: dict, websocket: WebSocket):
    """Handle driver emergency situations."""
    print("handle_driver_emergency driver_data from driver dashboard, data will be sent to control panel with message_type order_update:", data)   
   
    # Direct access (fallback)
    order_package_id = data.get("order_package_id")
    driver_id = data.get("driver_id")
    region_id = data.get("region_id")
    business_id = data.get("business_id")
    emergency_type = data.get("emergency_type", "driver_reported")
    emergency_reason = data.get("emergency_reason", "Driver reported emergency")
    driver_status = data.get("driver_status")
    package_status = data.get("package_status")
    driver_location = data.get("driver_location")
    driver_info = data.get("driver_info")
    
    # Validate required fields
    if not all([order_package_id, driver_id, driver_location]):
        await websocket.send_text(json.dumps({
            "error": "Missing required fields for emergency report",
            "required": ["order_package_id", "driver_id", "driver_location"]
        }))
        return
    
    print(f"Processing emergency for order {order_package_id}, type: {emergency_type}, reason: {emergency_reason}")
    
    # Create emergency event
    emergency_event = EmergencyEvent(
        order_package_id=order_package_id,
        driver_id=driver_id,
        driver_info=driver_info,
        emergency_type=emergency_type,
        emergency_location=GeoLocation(lat=driver_location["lat"], lng=driver_location["lng"]),
        response_protocol="driver_assistance",
        status="detected",
        notes=emergency_reason
    )
    
    # Log the emergency in the database
    emergency_id = order_module_db.create_emergency_event(emergency_event)
    
    if not emergency_id:
        await websocket.send_text(json.dumps({
            "error": "Failed to create emergency event"
        }))
        return
    
    # Get the order package
    order_package = order_module_db.get_order_package(order_package_id)
    if not order_package:
        await websocket.send_text(json.dumps({
            "error": "Order package not found"
        }))
        return
    
    # Handle emergency response
    await emergency_detection_service.handle_emergency_response(emergency_event)
    
    # Prepare update data for control panel
    update_data = {
        "message_type": "order_update",
        "data": data
    }
    
    # Add driver info if available
    if driver_info:
        update_data["data"]["driver_info"] = driver_info
    
    # Send update to control panel
    control_panel_channel = f"{region_id}:order_update"
    await redis_client.publish(control_panel_channel, json.dumps(update_data, default=datetime_json_encoder))
    print(f"Sent emergency notification to control panel: {control_panel_channel}")
    
    # Send confirmation to driver
    await websocket.send_text(json.dumps({
        "message_type": "emergency_received",
        "data": {
            "emergency_id": emergency_id,
            "message": "Emergency reported successfully. Help is on the way."
        }
    }))

async def handle_order_update(driver_data: dict, websocket: WebSocket):
    """Handle driver's order status updates."""
    # When driver pickup order, on delivery, on delivery completed, 
    # on order cancelled, send order update to restaurant dashboard by pub in redis
    print("handle_order_update driver_data:", driver_data)
    
    # Extract required fields from driver_data
    order_package_id = driver_data.get("order_package_id")
    driver_id = driver_data.get("driver_id")
    package_status = driver_data.get("package_status")
    region_id = driver_data.get("region_id")
    business_id = driver_data.get("business_id")
    driver_info = driver_data.get("driver_info")
    current_location = driver_data.get("current_location")
    
    # Validate required fields
    if not order_package_id:
        await websocket.send_text(json.dumps({"error": "Missing order_package_id for order update"}))
        return
        
    if not driver_id:
        await websocket.send_text(json.dumps({"error": "Missing driver_id for order update"}))
        return
        
    if not package_status:
        await websocket.send_text(json.dumps({"error": "Missing package_status for order update"}))
        return
        
    if not region_id:
        await websocket.send_text(json.dumps({"error": "Missing region_id for order update"}))
        return
    
    # Normalize and validate status
    def normalize_status(value: str) -> str:
        if not isinstance(value, str):
            return ""
        v = value.strip().replace("-", "_").upper()
        # Map common legacy synonyms
        mapping = {
            "PICKEDUP": "PICKED_UP",
            "PICKUP": "PICKED_UP",
            "ONDELIVERY": "ON_DELIVERY",
            "ON_THE_WAY": "ON_DELIVERY",
            "ON_THEWAY": "ON_DELIVERY",
            "ON_THE-WAY": "ON_DELIVERY",
            "DELIVER": "DELIVERED",
            "CANCELED": "CANCELLED",
        }
        return mapping.get(v, v)

    normalized_status = normalize_status(package_status)
    allowed_statuses = {"PICKED_UP", "ON_DELIVERY", "DELIVERED", "CANCELLED"}
    if normalized_status not in allowed_statuses:
        await websocket.send_text(json.dumps({
            "error": f"Invalid package_status: {package_status}"
        }))
        return

    # Convert location to GeoLocation object if present
    geo_location = None
    if current_location and isinstance(current_location, dict) and "lat" in current_location and "lng" in current_location:
        geo_location = GeoLocation(**current_location)
    
    # Update package status and location in database
    success = order_module_db.update_package_status_location(order_package_id, normalized_status, geo_location)
    if not success:
        await websocket.send_text(json.dumps({"error": "Failed to update package status"}))
        return
    
    # Get driver name from driver_info
    driver_name = "Unknown Driver"
    if driver_info and isinstance(driver_info, dict):
        driver_name = driver_info.get("name", "Unknown Driver")
    
    # Log the status update based on the event type
    order_package: Optional[OrderPackage] = None

    if normalized_status == "PICKED_UP":
        order_module_db.log_package_picked_up(order_package_id, driver_id, driver_name, current_location, f"Package picked up by {driver_name}")
        try:
            order_package = order_module_db.get_order_package_object(order_package_id)
            if order_package and not order_package.pickup_time:
                order_module_db.update_order_package(order_package_id, {"pickup_time": datetime.utcnow()})
        except Exception as exc:
            app_logger.warning("Unable to cache pickup_time for package %s: %s", order_package_id, exc)
    elif normalized_status == "ON_DELIVERY":
        order_module_db.log_package_on_delivery(order_package_id, driver_id, driver_name, current_location, f"Package on delivery by {driver_name}")
    elif normalized_status == "DELIVERED":
        order_module_db.log_package_delivered(order_package_id, driver_id, driver_name, current_location, f"Package delivered by {driver_name}")
        
        # Clear current order from Redis when delivered
        driver_key = f"driver:{region_id}:{driver_id}"
        await redis_client.hdel(driver_key, "current_order")
        
        # Remove order from driver's active orders set
        active_orders_key = f"driver:{region_id}:{driver_id}:active_orders"
        await redis_client.srem(active_orders_key, order_package_id)
        
        print(f"active_orders_key: {active_orders_key}")
        print(f"==>Removed {order_package_id} from driver's active orders set")
        print("current active order id:", await redis_client.hget(driver_key, "current_order"))
    elif normalized_status == "CANCELLED":
        reason = driver_data.get("reason", "No reason provided")
        order_module_db.log_package_cancelled(order_package_id, reason, driver_id, driver_name, "driver")
        
        # Clear current order from Redis when cancelled
        driver_key = f"driver:{region_id}:{driver_id}"
        await redis_client.hdel(driver_key, "current_order")
        
        # Remove order from driver's active orders set
        active_orders_key = f"driver:{region_id}:{driver_id}:active_orders"
        await redis_client.srem(active_orders_key, order_package_id)

        print(f"Removed {order_package_id} from driver's active orders set")
    
    if normalized_status == "DELIVERED":
        if not order_package:
            try:
                order_package = order_module_db.get_order_package_object(order_package_id)
            except Exception as exc:
                app_logger.error("Failed to load order package %s for delivery logging: %s", order_package_id, exc)
                order_package = None

        delivery_timestamp = datetime.utcnow()
        try:
            order_module_db.update_order_package(order_package_id, {"delivery_time": delivery_timestamp})
        except Exception as exc:
            app_logger.warning("Unable to persist delivery_time for package %s: %s", order_package_id, exc)

        if order_package and not order_package.pickup_time:
            # Ensure pickup_time is populated so delivery logs have both timestamps
            try:
                order_module_db.update_order_package(order_package_id, {"pickup_time": delivery_timestamp})
                order_package = order_package.model_copy(update={"pickup_time": delivery_timestamp})
            except Exception as exc:
                app_logger.warning("Unable to backfill pickup_time for package %s: %s", order_package_id, exc)

        if order_package and order_package.delivery_location:
            active_session = driver_module.get_active_session(driver_id)
            if not active_session:
                app_logger.warning(
                    "Driver %s completed delivery %s without an active session; skipping delivery log",
                    driver_id,
                    order_package_id,
                )
            else:
                pickup_location = order_package.pickup_location
                if isinstance(pickup_location, dict):
                    pickup_location = GeoLocation(**pickup_location)

                delivery_location = order_package.delivery_location
                if isinstance(delivery_location, dict):
                    delivery_location = GeoLocation(**delivery_location)

                pickup_time = order_package.pickup_time or delivery_timestamp
                distance_km = 0.0
                try:
                    distance_km = float(
                        geodesic(
                            (pickup_location.lat, pickup_location.lng),
                            (delivery_location.lat, delivery_location.lng)
                        ).km
                    )
                except Exception as exc:
                    app_logger.warning(
                        "Failed to calculate distance for delivery log %s: %s",
                        order_package_id,
                        exc,
                    )

                earnings = order_package.delivery_charge or 0.0
                existing_log = driver_module.get_delivery_log_by_order(order_package_id)
                if existing_log:
                    delivery_log = existing_log.model_copy(update={
                        "driver_id": driver_id,
                        "session_id": active_session.session_id,
                        "pickup_time": pickup_time,
                        "delivery_time": delivery_timestamp,
                        "pickup_location": pickup_location,
                        "delivery_location": delivery_location,
                        "distance": distance_km,
                        "earnings": earnings,
                        "status": "DELIVERED",
                    })
                else:
                    delivery_log = DeliveryLog(
                        log_id=str(uuid.uuid4()),
                        driver_id=driver_id,
                        session_id=active_session.session_id,
                        order_package_id=order_package_id,
                        pickup_time=pickup_time,
                        delivery_time=delivery_timestamp,
                        pickup_location=pickup_location,
                        delivery_location=delivery_location,
                        distance=distance_km,
                        earnings=earnings,
                        status="DELIVERED",
                    )

                notes = driver_data.get("notes") if isinstance(driver_data, dict) else None
                if notes:
                    delivery_log = delivery_log.model_copy(update={"notes": notes})

                driver_module.create_delivery_log(delivery_log)
        else:
            app_logger.info(
                "Skipping delivery log for package %s - missing order package data or delivery location",
                order_package_id,
            )

    # Prepare update data for publishing
    update_data = {
        "message_type": "order_update",
        "data": {
            "order_package_id": order_package_id,
            "driver_id": driver_id,
            "region_id": region_id,
            "business_id": business_id,
            "driver_info": driver_info,
            "package_status": normalized_status,
            "current_location": current_location,
            "driver_status": normalized_status.lower(),
            "source": "driver",
            "event": normalized_status.lower(),
            "timestamp": datetime.utcnow().isoformat()
        }
    }
    
    # Publish updates to relevant channels
    print(f"Publishing to order_tracking:{order_package_id} - {update_data}")
    await redis_client.publish(f"order_tracking:{order_package_id}", json.dumps(update_data, default=datetime_json_encoder))
    
    if business_id:
        await redis_client.publish(f"restaurant:{business_id}:order_update", json.dumps(update_data, default=datetime_json_encoder))
    
    await redis_client.publish(f"{region_id}:order_update", json.dumps(update_data, default=datetime_json_encoder))
    
    # Send confirmation to driver
    await websocket.send_text(json.dumps({"message": "Order status updated successfully"}))

# Function to reassign an order to another driver after rejection
async def reassign_order_after_rejection(region_id: str, order_package_id: str, rejected_driver_id: str, websocket: WebSocket):
    order_package = order_module_db.get_order_package(order_package_id)
    pickup_location = order_package["pickup_location"]
    nearest_drivers = await find_nearest_driver(region_id, pickup_location["lng"], pickup_location["lat"], 2.0)
    for driver in nearest_drivers:
        driver_id = driver[0]
        if driver_id != rejected_driver_id:
            # Prepare notification data in same format as manual/auto assignment
            notification_data = {
                "message_type": "order_assignment",
                    "data": {
                        "order_package_id": order_package.order_package_id,
                        "unique_id": order_package.unique_id,
                        "order_id": order_package.order_id,
                        "driver_id": driver_id,
                        "order_info": order_package.order_info,
                        "pickup_location": pickup_location.model_dump() if hasattr(pickup_location, 'model_dump') else pickup_location,
                        "delivery_location": order_package.delivery_location.model_dump() if order_package.delivery_location and hasattr(order_package.delivery_location, 'model_dump') else order_package.delivery_location,
                        "region_id": order_package.region_id,
                        "business_id": order_package.business_id,
                        "package_type": order_package.package_type,
                        "pickup_address": order_package.pickup_address,
                        "delivery_address": order_package.delivery_address,
                        "delivery_charge": order_package.delivery_charge,  # Added delivery charge for earnings
                        "order_total": order_package.order_total,  # Added order total
                        "assignment_protocol": "manual"
                    }
            }
            print(f"Sending order_reassignment message to driver: {driver_id}")
            await redis_client.publish(f"driver_notifications:{driver_id}", json.dumps(notification_data))
            await websocket.send_text(json.dumps({"message": "Order reassign to another driver"}))
            return
    #await notify_controller(region_id, order_id, rejected_driver_id, "no_available_driver")
    # let controller know the order is not assigned to any driver through websocket
    await websocket.send_text(json.dumps({"message": "Order not assigned to any driver"}))

async def handle_driver_status_update(driver_data: dict, websocket: WebSocket):
    print("handle_driver_status_update driver_data:", driver_data)
    region_id = driver_data.get("region_id")
    driver_id = driver_data.get("driver_id")
    driver_status = driver_data.get("driver_status")
    driver_info = driver_data.get("driver_info") # driver_info is a dict
    driver_location = driver_data.get("driver_location") # driver_location is a dict
    
    if not region_id or not driver_id or not driver_status:
        await websocket.send_text(json.dumps({"error": "Missing region_id, driver_id, or status"}))
        return
    
    # Get current driver location from Redis
    key = f"driver:{region_id}:{driver_id}"
    #current_data = await redis_client.hgetall(key)
    
    # Convert driver_info to JSON string if it exists
    driver_info_json = json.dumps(driver_info) if driver_info else None
    
    # Update driver status in Redis
    mapping = {
        "region_id": region_id,
        "driver_id": driver_id,
        "driver_status": driver_status,
        "last_status_update": datetime.utcnow().isoformat()
    }
    
    # Add driver_info if available
    if driver_info_json:
        mapping["driver_info"] = driver_info_json
    
    # Add location if available
    if driver_location:
        mapping["lat"] = driver_location.get("lat", 0)
        mapping["lng"] = driver_location.get("lng", 0)
    
    await redis_client.hset(key, mapping=mapping)

    # Notify control center about driver status updatefind_nearest_driver
    channel = f"{region_id}:driver_update"
    await redis_client.publish(channel, json.dumps({
        "message_type": "driver_status_update",
        "data": driver_data
    }))

    await websocket.send_text(json.dumps({
        "status": "ok",
        "driver_id": driver_id,
        "message": "Status updated successfully"
    }))

async def handle_driver_location_update(driver_data: dict, websocket: WebSocket):
    #print("handle_driver_location_update driver_data:", driver_data)
    region_id = driver_data.get("region_id")
    driver_id = driver_data.get("driver_id")
    driver_location = driver_data.get("driver_location")
    driver_info = driver_data.get("driver_info")
    driver_status = driver_data.get("driver_status")
    if not all([region_id, driver_id, driver_location, driver_status]):
        print("Missing required fields in driver location update")
        return
    # Get current driver status from Redis
    key = f"driver:{region_id}:{driver_id}"
    
    # Convert driver_info to JSON string if it exists
    driver_info_json = json.dumps(driver_info) if driver_info else None
    
    # Update driver location in Redis
    await redis_client.hset(key, mapping={
        "region_id": region_id,
        "driver_id": driver_id,
        "driver_status": driver_status,
        "driver_info": driver_info_json,
        "lat": driver_location["lat"],
        "lng": driver_location["lng"],
        "last_location_update": datetime.utcnow().isoformat()
    })
    await redis_client.expire(key, 300)  # 5 minutes TTL  
    
    # Update driver's position in the geospatial index
    try:
        # Redis GEOADD expects longitude, latitude, member
        await redis_client.geoadd(
            f"drivers:{region_id}",
            float(driver_location["lng"]),
            float(driver_location["lat"]),
            driver_id
        )
        await redis_client.expire(f"drivers:{region_id}", 300)  # 5 minutes TTL
    except Exception as e:
        print(f"Error updating geospatial index: {e}")
       
    # Publish update to controller's channel
    controller_channel = f"{region_id}:driver_update"
    print("controller channel should be:", controller_channel)
    
    # Keep the same message structure as received
    message = {
        "message_type": "driver_location_update",
        "data": {
            "driver_id": driver_id,
            "region_id": region_id,
            "driver_status": driver_status,
            "driver_location": driver_location,
            "driver_info": driver_info
        }
    }
    
    #print("sending to redis driver_location_update data:", message)
    result = await redis_client.publish(controller_channel, json.dumps(message))
    print(f"Redis publish result: {result} subscribers received the message")

    # Get active orders for this driver from Redis
    active_orders_key = f"driver:{region_id}:{driver_id}:active_orders"
    active_order_packages = await redis_client.smembers(active_orders_key)
    
    # Publish location update to each order's tracking channel
    if active_order_packages:
        for order_package_id in active_order_packages:
            order_package_id = order_package_id.decode('utf-8') if isinstance(order_package_id, bytes) else order_package_id
            print(f"Publishing driver location to order_tracking:{order_package_id}")
            await redis_client.publish(f"order_tracking:{order_package_id}", json.dumps(message))
        
@app.get("/check_delivery_service")
async def check_delivery_service(request:Request):
    # get the address of business and customer, and check if the delivery service is available
    # if available, return the delivery service info
    # if not available, return the message to the client site
    data = await request.json()
    print("Received data:", data)
    pickup_address = data.get("pickup_address")
    delivery_address = data.get("delivery_address")
    #get the geo location of the pickup and delivery address
    pickup_lat, pickup_lng = await geocode_address(pickup_address)
    delivery_lat, delivery_lng = await geocode_address(delivery_address)
    print("pickup_lat:", pickup_lat)
    print("pickup_lng:", pickup_lng)
    #check the region of the pickup location (expects lng, lat)
    region = region_db.find_region_by_geo_location(pickup_lng, pickup_lat)
    print("Region data:", region)
    if region:
        region_id = region["region_id"]
        # return delivery available message to client site
        data = {
            "message_type": "delivery service",
            "message_title": "Delivery Service Available",
            "content": "Delivery service is available in your area.",
            "message_from": "system",
            "message_to": "customer",
            "region_id": region_id
        }
        return data
    # if no region found, return error message to client site
    data = {
        "message_type": "delivery service",
        "message_title": "Delivery Service Not Available",
        "content": "No delivery service found for your area.",
        "message_from": "system",
        "message_to": "customer"
    }
    return data

@app.websocket("/ws/customer_id/{customer_id}")
async def customer_websocket_by_id(websocket: WebSocket, customer_id: str):
    """
    Customer-level websocket. Client sends messages with message_type:
      - request_update: { data: { order_package_id } } → server subscribes to that order's updates
      - update_rating: { data: { order_package_id, target_type, rating, comment, driver_id, business_id, rating_categories } }

    Server sends messages with message_type:
      - package_update: { data: <order_package payload or realtime update> }
      - package_log: { data: { order_package_id, order_log: [...] } }
      - error: { data: { message, ... } }
    """
    # Ensure Redis client is initialized
    global redis_client
    if redis_client is None:
        try:
            redis_client = await aioredis.from_url(redis_service)
        except Exception:
            await websocket.close(code=1011)
            return

    await websocket.accept()

    pubsub = redis_client.pubsub()
    subscribed_channels: Dict[str, bool] = {}

    async def send_initial_snapshot(order_package_id: str):
        try:
            order_package = order_module_db.get_order_package(order_package_id)
            if not order_package:
                await websocket.send_json({
                    "message_type": "error",
                    "data": {
                        "message": "Order package not found",
                        "order_package_id": order_package_id
                    }
                })
                return

            # Send the current package snapshot
            payload = order_package.model_dump() if hasattr(order_package, "model_dump") else order_package
            json_data = json.dumps({
                "message_type": "package_update",
                "data": payload
            }, default=datetime_json_encoder)
            await websocket.send_text(json_data)

            # Send serialized package log
            serializable_log = []
            try:
                if getattr(order_package, "package_log", None):
                    for log_entry in order_package.package_log:
                        serializable_log.append({
                            "timestamp": log_entry.timestamp.isoformat() if getattr(log_entry, "timestamp", None) else None,
                            "event_source": getattr(log_entry, "event_source", None),
                            "event_notes": getattr(log_entry, "event_notes", None),
                            "event_source_name": getattr(log_entry, "event_source_name", None),
                            "order_status": getattr(log_entry, "order_status", None),
                            "package_status": getattr(log_entry, "package_status", None),
                            "package_location": getattr(log_entry, "package_location", None),
                        })
            except Exception as e:
                # If log serialization fails, still continue
                print(f"Error serializing package_log for {order_package_id}: {e}")

            json_data = json.dumps({
                "message_type": "package_log",
                "data": {
                    "order_package_id": order_package_id,
                    "order_log": serializable_log
                }
            }, default=datetime_json_encoder)
            await websocket.send_text(json_data)
        except Exception as e:
            print(f"Error sending initial snapshot: {e}")
            json_data = json.dumps({
                "message_type": "error",
                "data": {"message": f"Failed to load order {order_package_id}"}
            }, default=datetime_json_encoder)
            await websocket.send_text(json_data)

    try:
        while True:
            # 1) Handle client messages (non-blocking). This ensures we subscribe before polling pubsub
            try:
                msg_text = await asyncio.wait_for(websocket.receive_text(), timeout=0.1)
                # Parse message
                try:
                    client_msg = json.loads(msg_text)
                except json.JSONDecodeError:
                    json_data = json.dumps({
                        "message_type": "error",
                        "data": {"message": "Invalid JSON from client"}
                    }, default=datetime_json_encoder)
                    await websocket.send_text(json_data)
                    continue

                message_type = client_msg.get("message_type")
                data = client_msg.get("data", {})

                if message_type == "request_update":
                    order_package_id = data.get("order_package_id") or client_msg.get("order_package_id")
                    if not order_package_id:
                        json_data = json.dumps({
                            "message_type": "error",
                            "data": {"message": "order_package_id is required"}
                        }, default=datetime_json_encoder)
                        await websocket.send_text(json_data)
                        continue

                    # Subscribe to this order's channel if not already subscribed
                    channel_name = f"order_tracking:{order_package_id}"
                    if channel_name not in subscribed_channels:
                        await pubsub.subscribe(channel_name)
                        subscribed_channels[channel_name] = True
                        print(f"Customer {customer_id} subscribed to {channel_name}")

                    # Send initial snapshot and log
                    await send_initial_snapshot(order_package_id)

                # Removed the unsubscribe message handler as it's handled automatically
                # when the order is delivered by removing the order from the driver's active orders
                
                elif message_type == "update_rating":
                    try:
                        rating = float(data.get("rating", 0))
                    except Exception:
                        rating = 0.0

                    if not 1.0 <= rating <= 5.0:
                        json_data = json.dumps({
                            "message_type": "error",
                            "data": {"message": "Rating must be between 1.0 and 5.0"}
                        }, default=datetime_json_encoder)
                        await websocket.send_text(json_data)
                        continue

                    try:
                        # Build survey data and persist
                        survey_data = {
                            "order_package_id": data.get("order_package_id", ""),
                            "customer_id": customer_id,
                            "driver_id": data.get("driver_id", ""),
                            "business_id": data.get("business_id", ""),
                            "target_type": (data.get("target_type", "")).upper(),
                            "rating": rating,
                            "comment": data.get("comment", ""),
                            "rating_categories": data.get("rating_categories", {}),
                            "is_anonymous": bool(data.get("is_anonymous", False)),
                            "order_total": data.get("order_total", 0),
                            "delivery_time": data.get("delivery_time", 0),
                            "food_quality_score": data.get("food_quality_score", 0),
                            "delivery_service_score": data.get("delivery_service_score", 0),
                            "survey_source": "CUSTOMER_WEBSOCKET",
                            "submitted_at": datetime.now(),
                        }
                        survey = Survey(**survey_data)
                        survey_id = order_module_db.create_survey(survey)
                        json_data = json.dumps({
                            "message_type": "rating_updated",
                            "data": {"success": True, "survey_id": survey_id}
                        }, default=datetime_json_encoder)
                        await websocket.send_text(json_data)
                    except Exception as e:
                        print(f"Error creating survey via websocket: {e}")
                        json_data = json.dumps({
                            "message_type": "error",
                            "data": {"message": f"Failed to submit rating: {str(e)}"}
                        }, default=datetime_json_encoder)
                        await websocket.send_text(json_data)
                else:
                    json_data = json.dumps({
                        "message_type": "error",
                        "data": {"message": f"Unknown message_type: {message_type}"}
                    }, default=datetime_json_encoder)
                    await websocket.send_text(json_data)

            except asyncio.TimeoutError:
                pass
            except WebSocketDisconnect:
                break

            # 2) Drain Redis pubsub (non-blocking with timeout) ONLY if subscribed
            if subscribed_channels:
                try:
                    message = await asyncio.wait_for(
                        pubsub.get_message(ignore_subscribe_messages=True),
                        timeout=0.1
                    )
                    if message:
                        try:
                            raw = message.get("data")
                            payload = raw.decode("utf-8") if isinstance(raw, (bytes, bytearray)) else raw
                            data = json.loads(payload)
                            # Forward as package_update to the customer app
                            json_data = json.dumps({
                                "message_type": "package_update",
                                "data": data
                            }, default=datetime_json_encoder)
                            await websocket.send_text(json_data)
                        except json.JSONDecodeError:
                            app_logger.error(f"Invalid JSON in message: {message}")
                        except Exception as e:
                            app_logger.error(f"Error processing pubsub message: {e}")
                except asyncio.TimeoutError:
                    pass

    except Exception as e:
        app_logger.error(f"Error in customer_id WebSocket: {e}")
    finally:
        # Clean up
        try:
            if subscribed_channels:
                await pubsub.unsubscribe(*subscribed_channels.keys())
        except Exception:
            pass
        await pubsub.close()

@app.post("/driver_update")
async def driver_update(driver: Driver):
    """
    Endpoint to accept driver status updates and publish them to Kafka.
    """
    try:
        # Convert the driver data to a dictionary
        driver_data = driver.dict()

        # Publish the driver status update to Kafka
        producer.send(
            "driver_status_updates",
            key=driver_data["driver_id"],
            value=driver_data
        )
        producer.flush()

        return {"message": "Driver status update published successfully", "driver_id": driver.driver_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error publishing driver status update: {str(e)}")

@app.post("/calculate_delivery_charge")
async def calculate_delivery_charge(request: Request):
    """
    Calculate delivery charge based on pickup and delivery locations.
    This is the first step in the order flow.
    """
    data = await request.json()
    try:
        print(f"check request: {data}")
        print(f"Calculating delivery charge for business {data['business_id']}")
        customer_info = data.get("customer_info", {})
        customer_id = customer_info.get("customer_id", "unknown")
        # check if the customer is already in the database
        customer = customer_module.get_customer_by_id(customer_id)
        if customer:
            # just print the customer info for debugging
            print(f"In calculate delivery charge, Customer info: {customer}")
            # in the future if the customer is in blacklist, return error message to client site
        # Geocode pickup and delivery addresses
        try:
            pickup_lat, pickup_lng = await geocode_address(data["pickup_address"])
            delivery_lat, delivery_lng = await geocode_address(data["delivery_address"])
            
            pickup_location = {"lat": pickup_lat, "lng": pickup_lng}
            delivery_location = {"lat": delivery_lat, "lng": delivery_lng}
        except ValueError as e:
            print(f"Error calculating delivery charge: {str(e)}")
            print(f"Error details: {traceback.format_exc()}")
            
            # Fallback: Use a fixed delivery charge when geocoding fails
            business_settings = await get_business_settings(business_id)
            default_delivery_fee = business_settings.get("default_delivery_fee", 5.00)
            
            return DeliveryChargeResponse(
                delivery_available=True,
                delivery_charge=default_delivery_fee,
                estimated_delivery_time=30,
                distance=None,
                message=f"Using default delivery fee due to geocoding issues"
            )
        
        # Find region based on pickup location
        region = region_db.find_region_by_geo_location(pickup_lng, pickup_lat)
        if not region:
            return DeliveryChargeResponse(
                delivery_available=False,
                message="No delivery service available in this area. Please try pickup instead."
            )
        
        # Calculate distance between pickup and delivery
        from geopy.distance import geodesic
        distance_km = geodesic(
            (pickup_lat, pickup_lng),
            (delivery_lat, delivery_lng)
        ).kilometers
        
        # Calculate delivery charge based on distance and order amount
        # Base delivery charge: $3.99 for first 2km, $0.50 per additional km
        base_charge = 3.99
        if distance_km <= 2.0:
            delivery_charge = base_charge
        else:
            additional_km = distance_km - 2.0
            delivery_charge = base_charge + (additional_km * 0.50)
        
        # Get order amount from the request
        order_amount = data.get("order_amount")
        
        # If order_amount is not directly provided, try to get it from other fields
        if order_amount is None:
            # Try to get from order_items if available
            if "order_items" in data and data["order_items"]:
                # Check if there's a total price in the order_items
                order_items = data["order_items"]
                total_price = 0
                
                for item in order_items:
                    if "price" in item:
                        try:
                            # Try to convert price to float if it's a string
                            price = float(item["price"]) if isinstance(item["price"], str) else item["price"]
                            total_price += price
                        except (ValueError, TypeError):
                            pass
                
                if total_price > 0:
                    order_amount = total_price
                else:
                    # Default to a reasonable value if we can't determine the order amount
                    order_amount = 20.0
            else:
                # Default to a reasonable value if we can't determine the order amount
                order_amount = 20.0
        
        print(f"Calculated order amount: {order_amount}")
        
        # Add small order fee if order amount is less than $15
        if order_amount < 15.0:
            delivery_charge += 2.00
        
        # Round to 2 decimal places
        delivery_charge = round(delivery_charge, 2)
        
        # Estimate delivery time (30-45 minutes base + distance factor)
        base_time = 35  # minutes
        distance_time = int(distance_km * 2)  # 2 minutes per km
        estimated_delivery_time = base_time + distance_time
        
        return DeliveryChargeResponse(
            delivery_available=True,
            delivery_charge=delivery_charge,
            estimated_delivery_time=estimated_delivery_time,
            region_id=region.region_id,
            pickup_location=pickup_location,
            delivery_location=delivery_location,
            distance_km=round(distance_km, 2),
            message=f"Delivery available! Estimated delivery time: {estimated_delivery_time} minutes"
        )
        
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        print(f"Error calculating delivery charge: {e}")
        print(f"Error details: {error_details}")
        raise HTTPException(
            status_code=500,
            detail=f"Error calculating delivery charge: {str(e)}"
        )

@app.post("/create_payment_intent")
async def create_payment_intent(request: PaymentIntentRequest):
    """
    Create a Stripe payment intent for the order total.
    This is the second step in the order flow.
    """
    try:
        print(f"Creating payment intent for order total: ${request.total_amount}")
        
        # Validate total amount
        if request.total_amount <= 0:
            raise HTTPException(
                status_code=400,
                detail="Total amount must be greater than 0"
            )
        
        # Create or get customer
        customer_email = request.customer_email
        if not customer_email:
            customer_email = f"customer_{uuid.uuid4()}@example.com"
        
        # Try to find existing customer by email
        existing_customers = stripe.Customer.list(email=customer_email, limit=1)
        customer = None
        
        if existing_customers.data:
            customer = existing_customers.data[0]
        else:
            # Create new customer
            customer = stripe.Customer.create(
                email=customer_email,
                name=request.customer_name,
                phone=request.customer_phone
            )
        
        # Configure payment intent based on payment method
        payment_intent_params = {
            "amount": int(request.total_amount * 100),  # Convert to cents
            "currency": request.currency,
            "customer": customer.id,
            "metadata": {
                "business_id": request.order_data.get("business_id", ""),
                "order_type": "delivery",
                "delivery_charge": str(request.delivery_charge),
                "customer_email": customer_email,
                "customer_name": request.customer_name or "",
                "customer_phone": request.customer_phone or "",
                "payment_method": request.payment_method
            },
            "receipt_email": customer_email,
            "description": f"Food delivery order - {request.order_data.get('business_id', 'Unknown Restaurant')}"
        }

        # Add payment method specific configurations
        if request.payment_method == "card":
            payment_intent_params["automatic_payment_methods"] = {
                'enabled': True,
                'allow_redirects': 'never'
            }
        elif request.payment_method in ["apple_pay", "google_pay"]:
            payment_intent_params["automatic_payment_methods"] = {
                'enabled': True,
                'allow_redirects': 'never'
            }
            # Add specific payment method types
            payment_intent_params["payment_method_types"] = ["card"]
            if request.payment_method == "apple_pay":
                payment_intent_params["payment_method_types"].append("apple_pay")
            elif request.payment_method == "google_pay":
                payment_intent_params["payment_method_types"].append("google_pay")

        # Create payment intent with Stripe
        payment_intent = stripe.PaymentIntent.create(**payment_intent_params)
        
        # Generate a unique order ID
        order_id = str(uuid.uuid4())
        
        return PaymentIntentResponse(
            payment_intent_id=payment_intent.id,
            client_secret=payment_intent.client_secret,
            total_amount=request.total_amount,
            currency=request.currency,
            order_id=order_id
        )
        
    except stripe.error.StripeError as e:
        print(f"Stripe error: {e}")
        raise HTTPException(
            status_code=400,
            detail=f"Payment processing error: {str(e)}"
        )
    except Exception as e:
        print(f"Error creating payment intent: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Error creating payment intent: {str(e)}"
        )

@app.post("/submit_order_with_payment")
async def submit_order_with_payment(request: OrderSubmissionRequest):
    """
    Submit order after successful payment confirmation.
    This is the final step in the order flow.
    """
    try:
        print(f"Submitting order with payment intent: {request.payment_intent_id}")
        
        # Verify payment intent with Stripe
        try:
            payment_intent = stripe.PaymentIntent.retrieve(request.payment_intent_id)
            if payment_intent.status != "succeeded":
                raise HTTPException(
                    status_code=400,
                    detail="Payment has not been completed successfully"
                )
        except stripe.error.StripeError as e:
            raise HTTPException(
                status_code=400,
                detail=f"Payment verification failed: {str(e)}"
            )
        
        # Extract order data with improved structure
        order_data = request.order_data
        order_dict = order_data.get("order", {})
        orderType = order_dict.get("order_type", "delivery")
        
        # Add payment information to order
        order_dict["payment_intent_id"] = request.payment_intent_id
        order_dict["payment_status"] = request.payment_status
        order_dict["delivery_charge"] = request.delivery_charge
        order_dict["total_amount"] = request.total_amount # total amount of the order plus delivery charge
        
        # Get locations from the order data
        pickup_address = order_data.get("pickup_address", "")
        pickup_location = order_data.get("pickup_location")
        delivery_address = order_data.get("delivery_address", "")
        delivery_location = order_data.get("delivery_location")
            
        # If locations are missing, geocode them
        if not pickup_location and pickup_address:
            pickup_lat, pickup_lng = await geocode_address(pickup_address)
            if pickup_lat and pickup_lng:
                pickup_location = {"lat": pickup_lat, "lng": pickup_lng}
        
        if not delivery_location and delivery_address:
            delivery_lat, delivery_lng = await geocode_address(delivery_address)
            if delivery_lat and delivery_lng:
                delivery_location = {"lat": delivery_lat, "lng": delivery_lng}
        
        # Validate locations
        if not pickup_location:
            raise HTTPException(
                status_code=400,
                detail="Missing pickup location"
            )
        
        if orderType in ['delivery', 'online_delivery'] and not delivery_location:
            raise HTTPException(
                status_code=400,
                detail="Missing delivery location"
            )
        
        # Find region based on pickup location
        region = region_db.find_region_by_geo_location(pickup_location["lng"], pickup_location["lat"])
        if not region:
            raise HTTPException(
                status_code=400,
                detail="No delivery service available in this area"
            )
        
        region_id = region.region_id
        
        # Ensure required fields exist
        if "coupon" not in order_dict:
            order_dict["coupon"] = {}
        
        if "unique_id" not in order_dict:
            order_dict["unique_id"] = str(uuid.uuid4())
        
        if "business_id" not in order_dict:
            order_dict["business_id"] = order_data.get("business_id", "")
        
        # Insert order into database
        result = order_module_db.orders.insert_one(order_dict)
        order_dict["_id"] = str(result.inserted_id)
        
        # Extract customer information for logistics
        customer_info = order_dict.get("customer_info", {})
        customer_id = customer_info.get("customer_id", order_dict.get("customer_id", "unknown"))
        
        # Extract business information for logistics
        business_info = order_dict.get("business_info", {})
        business_id = order_dict["business_id"]
        
        # Calculate package size based on order items (if available)
        package_size = calculate_package_size_from_order(order_dict.get("order_items", []))
        
        # Process based on order type
        if orderType in ['delivery', 'online_delivery']:
            # Create delivery order package with enhanced logistics data
            order_package = OrderPackage(
                #order_package_id=str(uuid.uuid4()),
                unique_id=order_dict["unique_id"],
                order_id=order_dict["unique_id"],
                order_info=order_dict,  # Complete order information for restaurant
                region_id=region_id,
                business_id=business_id,
                customer_id=customer_id,
                package_type="DELIVERY",
                package_size=package_size,
                delivery_charge=request.delivery_charge,
                order_total=request.total_amount,
                pickup_location=GeoLocation(**pickup_location),
                delivery_location=GeoLocation(**delivery_location),
                current_location=GeoLocation(**pickup_location),
                pickup_address=pickup_address,
                delivery_address=delivery_address,
                created_at=datetime.now(),
                order_status="NEW",
                package_status="NEW",
                customer_info=customer_info,  # Basic customer info for delivery
                # Enhanced logistics information
                priority=calculate_order_priority(order_dict),
                estimated_delivery_time=calculate_estimated_delivery_time(
                    pickup_location, delivery_location, order_dict
                ),
                notes=f"Order created via {orderType} with payment intent {request.payment_intent_id}"
            )
            
            # Convert datetime objects to ISO format strings for JSON serialization
            package_dict = order_package.model_dump()
            package_dict['created_at'] = package_dict['created_at'].isoformat()
            
            # Convert estimated_delivery_time to ISO format if it exists
            if package_dict.get('estimated_delivery_time'):
                if isinstance(package_dict['estimated_delivery_time'], datetime):
                    package_dict['estimated_delivery_time'] = package_dict['estimated_delivery_time'].isoformat()
            
            # Save the order package to MongoDB
            result = order_module_db.create_order_package(order_package)
            package_dict["_id"] = str(result)

            # test if order package is created
            print(f"Order package created==>: {package_dict}")
            
            # add order package id to customer order history
            customer_id = order_dict.get("customer_id", "unknown")
            order_entry = {
                "order_package_id": order_package.order_package_id,
                "business_id": order_dict.get("business_id"),
                "region_id": region_id,
                "order_date": datetime.now(),
                "total": order_package.order_total,
                "payment_status": order_dict.get("payment_status", "paid"),
                "payment_method": order_dict.get("payment_method", "card"),
                "payment_reference": order_dict.get("payment_reference", ""),
                "payment_processor": order_dict.get("payment_processor", "stripe"),
                "payment_intent_id": order_dict.get("payment_intent_id", ""),
                "payment_intent_client_secret": order_dict.get("payment_intent_client_secret", ""),
                "order_status": order_dict.get("order_status", "new"),
                "package_status": order_package.package_status,
                "order_type": order_dict.get("order_type", "delivery")
            }
            print(f"order_entry added to customer history==>: {order_entry}")
            customer_module.add_order_to_history(customer_id, order_entry)

            # Log the package creation
            order_module_db.log_package_created(order_package.order_package_id, "New delivery order created with payment")
            
            # Create delivery transaction for accounting
            delivery_transaction_id = None
            try:
                # Calculate revenue split
                revenue_split = order_module_db.calculate_revenue_split(
                    order_amount=order_package.order_total,
                    delivery_fee=request.delivery_charge
                )
                
                transaction = DeliveryTransaction(
                    _id=ObjectId(),  # Add the required _id field
                    order_package_id=order_package.order_package_id,
                    customer_id=order_dict.get("customer_id", "unknown"),
                    business_id=order_dict["business_id"],  # Fixed: was restaurant_id
                    driver_id="",  # Fixed: was None, but model expects string
                    region_id=region_id,
                    total_order_amount=order_dict["total_amount"],
                    restaurant_payout=revenue_split["restaurant_payout"],  # Added missing field
                    driver_fee=revenue_split["driver_fee"],  # Added missing field
                    platform_commission=revenue_split["platform_commission"],  # Added missing field
                    tax=order_dict.get("tax_amount", 0.0),
                    tip=order_dict.get("tip_amount", 0.0),
                    delivery_fee=request.delivery_charge,
                    payment_method="stripe",
                    payment_status="paid",
                    paid_at=datetime.now(),
                    payment_reference=request.payment_intent_id,
                    notes=f"Order created with payment intent {request.payment_intent_id}"
                )
                
                delivery_transaction_id = order_module_db.create_delivery_transaction(transaction)
                if delivery_transaction_id:
                    print(f"Created delivery transaction {delivery_transaction_id} for order {order_package.order_package_id}")
            except Exception as e:
                print(f"Error creating delivery transaction: {e}")
            
            # Create payment transaction for payment processor details
            try:
                if delivery_transaction_id:  # Only create payment transaction if delivery transaction was successful
                    payment_transaction = PaymentTransaction(
                        _id=ObjectId(),  # Add the required _id field
                        delivery_transaction_id=delivery_transaction_id,
                        order_package_id=order_package.order_package_id,
                        payment_processor="stripe",
                        processor_transaction_id=request.payment_intent_id,
                        processor_payment_intent_id=request.payment_intent_id,
                        payment_method="card",  # Default to card, can be updated based on actual payment method
                        payment_method_details={
                            "processor": "stripe",
                            "payment_intent_id": request.payment_intent_id
                        },
                        amount=request.total_amount,
                        currency="usd",
                        processing_fee=0.0,  # Stripe fee will be calculated separately
                        status="succeeded",
                        processed_at=datetime.now(),
                        customer_id=order_dict.get("customer_id", "unknown"),
                        customer_email=order_dict.get("customer_info", {}).get("email", ""),
                        customer_name=order_dict.get("customer_info", {}).get("name", ""),
                        metadata={
                            "order_type": order_dict.get("order_type", "delivery"),
                            "business_id": order_dict["business_id"],
                            "delivery_charge": request.delivery_charge,
                            "payment_method": order_dict.get("payment_method", "card")
                        }
                    )
                    
                    payment_transaction_id = order_module_db.create_payment_transaction(payment_transaction)
                    if payment_transaction_id:
                        print(f"Created payment transaction {payment_transaction_id} for order {order_package.order_package_id}")
                else:
                    print("Skipping payment transaction creation due to delivery transaction failure")
            except Exception as e:
                print(f"Error creating payment transaction: {e}")
            
            # Publish order notifications
            data = {
                "message_type": "new_order",
                "data": package_dict
            }
            
            await redis_client.publish(f"{region_id}:new_order", json.dumps(data))
            await redis_client.publish(f"restaurant:{order_dict['business_id']}:orders", json.dumps(data))
            
            return {
                "message_type": "ordering response",
                "data": order_entry
            }
        else:
            # Handle pickup orders
            order_package = OrderPackage(
                order_package_id=str(uuid.uuid4()),
                unique_id=order_dict["unique_id"],
                order_id=order_dict["unique_id"],
                order_info=order_dict,  # Complete order information for restaurant
                region_id=region_id,
                business_id=business_id,
                customer_id=customer_id,
                package_type="PICKUP",
                package_size=package_size,
                order_total=request.total_amount,
                pickup_location=GeoLocation(**pickup_location),
                current_location=GeoLocation(**pickup_location),
                pickup_address=pickup_address,
                created_at=datetime.now(),
                order_status="NEW",
                package_status="NEW",
                customer_info=customer_info,  # Basic customer info for pickup
                # Enhanced logistics information
                priority=calculate_order_priority(order_dict),
                estimated_delivery_time=calculate_estimated_pickup_time(order_dict),
                notes=f"Pickup order created with payment intent {request.payment_intent_id}"
            )
            
            package_dict = order_package.model_dump()
            package_dict['created_at'] = package_dict['created_at'].isoformat()
            
            # Convert estimated_delivery_time to ISO format if it exists
            if package_dict.get('estimated_delivery_time'):
                if isinstance(package_dict['estimated_delivery_time'], datetime):
                    package_dict['estimated_delivery_time'] = package_dict['estimated_delivery_time'].isoformat()
            
            result = order_module_db.create_order_package(order_package)
            package_dict["_id"] = str(result)
            # add order package id to customer order history
            customer_id = order_dict.get("customer_id", "unknown")
            order_entry = {
                "order_package_id": order_package.order_package_id,
                "business_id": order_dict.get("business_id"),
                "region_id": region_id,
                "order_date": datetime.now(),
                "total": order_package.order_total,
                "payment_status": order_dict.get("payment_status", "paid"),
                "payment_method": order_dict.get("payment_method", "card"),
                "payment_reference": order_dict.get("payment_reference", ""),
                "payment_processor": order_dict.get("payment_processor", "stripe"),
                "payment_intent_id": order_dict.get("payment_intent_id", ""),
                "payment_intent_client_secret": order_dict.get("payment_intent_client_secret", ""),
                "order_status": order_dict.get("order_status", "new"),
                "package_status": order_package.package_status,
                "order_type": order_dict.get("order_type", "pickup")
            }
            customer_module.add_order_to_history(customer_id, order_entry)

            order_module_db.log_package_created(order_package.order_package_id, "New pickup order created with payment")
            
            # Create delivery transaction for pickup orders (for accounting purposes)
            delivery_transaction_id = None
            try:
                transaction = DeliveryTransaction(
                    order_package_id=order_package.order_package_id,
                    customer_id=order_dict.get("customer_info", {}).get("customer_id", "unknown"),
                    restaurant_id=order_dict["business_id"],
                    driver_id=None,  # No driver for pickup orders
                    region_id=region_id,
                    total_order_amount=order_dict["total_amount"],
                    delivery_fee=0.0,  # No delivery fee for pickup
                    tax=order_dict.get("tax_amount", 0.0),
                    tip=order_dict.get("tip_amount", 0.0),
                    payment_method="stripe",
                    payment_status="paid",
                    paid_at=datetime.now(),
                    payment_reference=request.payment_intent_id,
                    notes=f"Pickup order created with payment intent {request.payment_intent_id}"
                )
                
                delivery_transaction_id = order_module_db.create_delivery_transaction(transaction)
                if delivery_transaction_id:
                    print(f"Created delivery transaction {delivery_transaction_id} for pickup order {order_package.order_package_id}")
            except Exception as e:
                print(f"Error creating delivery transaction for pickup order: {e}")
            
            # Create payment transaction for pickup orders
            try:
                payment_transaction = PaymentTransaction(
                    delivery_transaction_id=delivery_transaction_id,
                    order_package_id=order_package.order_package_id,
                    payment_processor="stripe",
                    processor_transaction_id=request.payment_intent_id,
                    processor_payment_intent_id=request.payment_intent_id,
                    payment_method="card",  # Default to card, can be updated based on actual payment method
                    payment_method_details={
                        "processor": "stripe",
                        "payment_intent_id": request.payment_intent_id
                    },
                    amount=request.total_amount,
                    currency="usd",
                    processing_fee=0.0,  # Stripe fee will be calculated separately
                    status="succeeded",
                    processed_at=datetime.now(),
                    customer_email=order_dict.get("customer_info", {}).get("email", ""),
                    customer_name=order_dict.get("customer_info", {}).get("name", ""),
                    metadata={
                        "order_type": "pickup",
                        "business_id": order_dict["business_id"],
                        "delivery_charge": 0.0,  # No delivery charge for pickup
                        "payment_method": order_dict.get("payment_method", "card")
                    }
                )
                
                payment_transaction_id = order_module_db.create_payment_transaction(payment_transaction)
                if payment_transaction_id:
                    print(f"Created payment transaction {payment_transaction_id} for pickup order {order_package.order_package_id}")
            except Exception as e:
                print(f"Error creating payment transaction for pickup order: {e}")
            
            data = {
                "message_type": "new_order",
                "data": package_dict
            }
            
            await redis_client.publish(f"restaurant:{order_dict['business_id']}:orders", json.dumps(data))
            
            return {
                "message_type": "ordering response",
                "data": order_entry
            }
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error submitting order with payment: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"Error submitting order: {str(e)}"
        )

@app.post("/submit_order/")
async def submit_order(request: Request):
    """Submit an order to the system. usually with payment and pay later option"""
    order_data = await request.json()
    #print("Received order data:", order_data)
    
    # Extract order data
    order_dict = order_data.get("order", {})
    orderType = order_dict.get("order_type", "pickup")
    pickup_address = order_data.get("pickup_address", "")
    pickup_location = order_data.get("pickup_location")
    
    # If pickup_location is missing, geocode it from the address
    if not pickup_location and pickup_address:
        pickup_lat, pickup_lng = await geocode_address(pickup_address)
        if pickup_lat and pickup_lng:
            pickup_location = {"lat": pickup_lat, "lng": pickup_lng}
        else:
            # Return error if we can't determine pickup location
            data = {
                "message_type": "ordering response",
                "message_title": "Order Failed to Submit",
                "content": "Unable to determine pickup location. Please provide a valid address.",
                "message_from": "system",
                "message_to": "customer"
            }
            return data
    
    # If we still don't have pickup_location, return error
    if not pickup_location:
        data = {
            "message_type": "ordering response",
            "message_title": "Order Failed to Submit",
            "content": "Missing pickup location. Please provide pickup address or coordinates.",
            "message_from": "system",
            "message_to": "customer"
        }
        return data
    
    # Find the region based on pickup location
    region = region_db.find_region_by_geo_location(pickup_location["lng"], pickup_location["lat"])
    if not region:
        # If no region found, no delivery service found for the order
        data = {
            "message_type": "ordering response",
            "message_title": "Order Failed to Submit",
            "content": "No delivery service found for your order, change to pickup or call the restaurant.",
            "message_from": "system",
            "message_to": "customer"
        }
        return data
    
    region_id = region.region_id
    
    # Ensure coupon field exists in order_dict
    if "coupon" not in order_dict:
        order_dict["coupon"] = {}
    
    # If order_dict doesn't have unique_id, create one
    if "unique_id" not in order_dict:
        order_dict["unique_id"] = str(uuid.uuid4())
    
    # If order_dict doesn't have business_id, get it from order_data
    if "business_id" not in order_dict:
        order_dict["business_id"] = order_data.get("business_id", "")
    
    # Insert order into database
    result = order_module_db.orders.insert_one(order_dict)
    order_dict["_id"] = str(result.inserted_id)  # Convert ObjectId to string
    
    # Process based on order type
    if orderType == 'delivery' or orderType == 'online_delivery':
        # Get delivery location and address
        delivery_location = order_data.get("delivery_location")
        delivery_address = order_data.get("delivery_address", "")
        
        # If delivery_location is missing, geocode it from the address
        if not delivery_location and delivery_address:
            delivery_lat, delivery_lng = await geocode_address(delivery_address)
            if delivery_lat and delivery_lng:
                delivery_location = {"lat": delivery_lat, "lng": delivery_lng}
            else:
                # Return error if we can't determine delivery location
                data = {
                    "message_type": "ordering response",
                    "message_title": "Order Failed to Submit",
                    "content": "Unable to determine delivery location. Please provide a valid address.",
                    "message_from": "system",
                    "message_to": "customer"
                }
                return data
        
        # If we still don't have delivery_location, return error
        if not delivery_location:
            data = {
                "message_type": "ordering response",
                "message_title": "Order Failed to Submit",
                "content": "Missing delivery location. Please provide delivery address or coordinates.",
                "message_from": "system",
                "message_to": "customer"
            }
            return data
        
        # Create delivery order package
        order_package = OrderPackage(
            order_package_id=str(uuid.uuid4()),
            unique_id=order_dict["unique_id"],
            order_id=order_dict["unique_id"],  # Using unique_id as order_id
            order_info=order_dict,
            region_id=region_id,
            business_id=order_dict["business_id"],
            package_type="DELIVERY",
            package_size=PackageSize(
                width=10.0,  # Default values, should be calculated based on order items
                height=10.0,
                length=10.0,
                weight=1.0
            ),
            order_total=order_dict["total_amount"],
            delivery_charge=order_dict.get("delivery_charge", 0.0),
            pickup_location=GeoLocation(**pickup_location),
            delivery_location=GeoLocation(**delivery_location),
            current_location=GeoLocation(**pickup_location),
            pickup_address=pickup_address,
            delivery_address=delivery_address,
            created_at=datetime.now(),
            order_status="NEW",  # Restaurant order processing status
            package_status="NEW",  # Delivery/logistics status
            customer_info=order_dict.get("customer_info", {})
        )
        
        # Convert datetime objects to ISO format strings for JSON serialization
        package_dict = order_package.model_dump()
        package_dict['created_at'] = package_dict['created_at'].isoformat()
        
        # Convert estimated_delivery_time to ISO format if it exists
        if package_dict.get('estimated_delivery_time'):
            if isinstance(package_dict['estimated_delivery_time'], datetime):
                package_dict['estimated_delivery_time'] = package_dict['estimated_delivery_time'].isoformat()
        
        # Save the order package to MongoDB
        result = order_module_db.create_order_package(order_package)
        package_dict["_id"] = str(result)  # Convert ObjectId to string
        
        # add order package id to customer order history
        customer_id = order_dict.get("customer_id", "unknown")
        order_entry = {
            "order_package_id": order_package.order_package_id,
            "business_id": order_package.business_id,
            "order_date": datetime.now(),
            "total": order_package.order_total,
            "status": "completed",
            "package_status": order_package.package_status
        }
        customer_module.add_order_to_history(customer_id, order_entry)
        
        # Log the package creation
        order_module_db.log_package_created(order_package.order_package_id, "New delivery order created")
        
        data = {
            "message_type": "new_order",
            "data": package_dict
        }
        
        # Publish the order to Redis pubsub channel for the region controller
        await redis_client.publish(f"{region_id}:new_order", json.dumps(data))
        # Publish the order to the restaurant's websocket
        business_id = order_dict.get("business_id", "")
        print("business_id==>", business_id)
        await redis_client.publish(f"restaurant:{business_id}:orders", json.dumps(data))
        print("published order to restaurant websocket==>", f"restaurant:{business_id}:orders")
        # Return success response
        data = {
            "message_type": "ordering response",
            "message_title": "Order submitted",
            "content": "Order submitted successfully, we will arrange delivery service for you.",
            "message_from": "system",
            "message_to": "customer"
        }
        return data
    else:
        # For pickup orders
        # Create pickup order package
        order_package = OrderPackage(
            order_package_id=str(uuid.uuid4()),
            unique_id=order_dict["unique_id"],
            order_id=order_dict["unique_id"],  # Using unique_id as order_id
            order_info=order_dict,
            region_id=region_id,
            business_id=order_dict["business_id"],
            package_type="PICKUP",
            package_size=PackageSize(
                width=10.0,  # Default values, should be calculated based on order items
                height=10.0,
                length=10.0,
                weight=1.0
            ),
            order_total=order_dict["total_amount"],
            pickup_location=GeoLocation(**pickup_location),
            current_location=GeoLocation(**pickup_location),
            pickup_address=pickup_address,
            created_at=datetime.now(),
            order_status="NEW",  # Restaurant order processing status
            package_status="NEW",  # Delivery/logistics status
            customer_info=order_dict.get("customer_info", {})
        )
        
        # Convert datetime objects to ISO format strings for JSON serialization
        package_dict = order_package.model_dump()
        package_dict['created_at'] = package_dict['created_at'].isoformat()
        
        # Convert estimated_delivery_time to ISO format if it exists
        if package_dict.get('estimated_delivery_time'):
            if isinstance(package_dict['estimated_delivery_time'], datetime):
                package_dict['estimated_delivery_time'] = package_dict['estimated_delivery_time'].isoformat()
        
        # Save the order package to MongoDB
        result = order_module_db.create_order_package(order_package)
        package_dict["_id"] = str(result)  # Convert ObjectId to string
        
        # Log the package creation
        order_module_db.log_package_created(order_package.order_package_id, "New pickup order created")
        
        data = {
            "message_type": "new_order",
            "data": package_dict
        }
        
        # Publish the order to the restaurant's websocket
        business_id = order_dict.get("business_id", "")
        await redis_client.publish(f"restaurant:{business_id}:orders", json.dumps(data))
        
        # Return success response
        data = {
            "message_type": "ordering response",
            "message_title": "Order submitted to restaurant",
            "content": "You will be notified when the order is ready to pick up.",
            "message_from": "system",
            "message_to": "customer"
        }
        return data

@app.post("/order_assignment")
async def order_assignment(order: Request):
    # on receiving order assignment call from the region controller, the order will be assigned to the nearest driver
    # the order will be sent to the driver through redis pubsub channel
    # order_data here is OrderPackage object
    order_data = await order.json()
    print("order_assignment post endpont Received order data:", order_data)
    order_package = OrderPackage(**order_data)
    region_id = order_package.region_id
    # pickup_location may be a Pydantic model; support both dict and object
    pickup_loc = order_package.pickup_location
    lat = pickup_loc.get("lat") if isinstance(pickup_loc, dict) else getattr(pickup_loc, "lat", None)
    lng = pickup_loc.get("lng") if isinstance(pickup_loc, dict) else getattr(pickup_loc, "lng", None)
    nearest_drivers = await find_nearest_driver(region_id, lng, lat, 1.0)
    if nearest_drivers:
        first = nearest_drivers[0]
        driver_id = first[0] if isinstance(first, (list, tuple)) else first
        # assign the order to the driver through redis pubsub to driver
        await redis_client.publish(f"driver_notifications:{driver_id}", json.dumps({
            "message_type": "order_assignment",
            "data": order_data
        }))
        return {"message": "Order assigned to driver for accept/reject", "driver_id": driver_id}
    return {"message": "No driver available for the order"}

@app.post("/order_status_update")
async def order_status_update(order: Order):
    # track the status of the order, when the order is assigned to driver, driver picked up, 
    # order is on delivery for location track by controller or customer, order delivered, or cancelled, etc.
    # a log of the status of the order will be published to kafka
    order_data = order.dict()
    order_id = order_data["order_id"]
    status = order_data["status"]
    # Publish the order status update to Kafka
    producer.send(
        "order_status_updates",
        key=order_id,
        value=order_data
    )
    producer.flush()
    return {"message": "Order status update published successfully", "order_id": order_id}

# When drivers send their location updates, store their geospatial data in Redis using GEOADD
def add_driver_to_redis(driver_id, driver_lat, driver_lon):
    redis_client.geoadd("drivers", (driver_lon, driver_lat, driver_id))

def remove_driver_from_redis(driver_id):
    redis_client.zrem("drivers", driver_id)

# When a new order arrives, query Redis using GEORADIUS:
def get_nearby_drivers(order_pickup_lat, order_pickup_lon):
    get_nearby_drivers = redis_client.georadius(
        "drivers",
        longitude=order_pickup_lon,
        latitude=order_pickup_lat,
        radius=5,  # Radius in km
        unit="km",
        withdist=True,  # Include distance
        count=5,  # Limit to 5 drivers
        sort="ASC"  # Sort by distance (nearest first)
    )
    # ensure the driver is avilable by checking the driver's status
    available_drivers = []
    for driver in get_nearby_drivers:
        driver_id = driver[0].decode("utf-8")
        driver_status = redis_client.hget("driver_status", driver_id)
        if driver_status == b"available":
            available_drivers.append((driver_id, driver[1]))
    return available_drivers     
   
# When a driver accepts an assignment, update their status in Redis
def accept_assignment(driver_id, order_id):
    redis_client.hset("driver_status", driver_id, "assigned")
    assignment = {"driver_id": driver_id, "order_id": order_id}
    producer.send(ASSIGNMENTS_TOPIC, value=assignment)
    producer.flush()


# Simulate assignment notification
def notify_driver(assignment):
    driver_id = assignment["driver_id"]
    order_id = assignment["order_id"]
    print(f"Notified Driver {driver_id} for Order {order_id}")

# Consume assignments in the background
def consume_assignments():
    for message in consumer:
        notify_driver(message.value)

threading.Thread(target=consume_assignments, daemon=True).start()


@app.post("/process_image_with_openai")
async def process_image_with_openai(image_base64: str):
    # Decode the base64 string to bytes
    image_bytes = base64.b64decode(image_base64)

    result = await process_image_openai(image_bytes)

    # Print result in console or save in file
    print("processed result: ", result)
    # Step 4: Save the menu data as JSON
    with open('menu.json', 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=4)
    return {"result": result}

@app.post("/process_image_with_google")
async def process_image_with_google(image_base64: str):
    # Decode the base64 string to bytes
    image_bytes = base64.b64decode(image_base64)

    result = await process_image_google(image_bytes)

    # Print result in console or save in file
    print("processed result: ", result)
    # Step 4: Save the menu data as JSON
    with open('menu.json', 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=4)
    return {"result": result}

@app.post("/process_image_with_claude")
async def process_image_with_claude(image_base64: str):
    # Decode the base64 string to bytes
    image_bytes = base64.b64decode(image_base64)

    result = await process_image(image_bytes)

    # Print result in console or save in file
    print("processed result: ", result)
    # Step 4: Save the menu data as JSON
    with open('menu.json', 'w', encoding='utf-8') as f:
        json.dump(result, f, ensure_ascii=False, indent=4)
    return {"result": result}

def testImage(base64Image):
    base64Image = base64Image.split(",")[-1]

    # Add missing padding to base64 image data
    base64Image += "=" * ((4 - len(base64Image) % 4) % 4)

    # Convert base64 to image
    try:
        imgdata = base64.b64decode(base64Image)
        image = Image.open(io.BytesIO(imgdata))
    except (binascii.Error, IOError):
        print("Error decoding image data")
        return

    # Step 1: Extract text from the image
    text = pytesseract.image_to_string(image, lang='eng')
    # Step 2: Split the text into menu items
    menu_items = text.split('\n\n')
    print("image transfer to text == ", menu_items)

    # Step 3: Process each menu item into a JSON object
    menu_data = []
    for item in menu_items:
        lines = item.split('\n')
        name = lines[0].strip()
        description = ' '.join(lines[1:]).strip()
        menu_data.append({
            'name': name,
            'description': description
        })

    # Step 4: Save the menu data as JSON
    with open('menu.json', 'w', encoding='utf-8') as f:
        json.dump(menu_data, f, ensure_ascii=False, indent=4)

# to serve static files
app.mount("/static", StaticFiles(directory="static"), name="static")
app.mount("/react", StaticFiles(directory="react"), name="react")

# Jinja2 templates
templates = Jinja2Templates(directory="templates")
crm_templates = Jinja2Templates(directory="crm")

@app.get("/")
async def read_root(request: Request):
    print("Request received on root")
    return templates.TemplateResponse("index.html", {"request": request})

@app.post("/process_menu_image/")
async def process_menu_image(request: Request):
    # Process the uploaded images here
    menu_data = await request.json()
    
    results = []  # Initialize a list to store results
    
    if 'logo-image' in menu_data:
        base64Image = menu_data['logo-image']
        print("Processing logo image...")
        testImage(base64Image)
    
    if 'data' in menu_data:
        for item in menu_data['data']:
            base64Image = item.get('menu_image')
            structure_type = item.get('structure_type', 'Regular Menu Item')  # Changed from menu_type to structure_type
            instructions = item.get('instructions', '')
            
            if base64Image:
                print(f"Processing menu image with structure type: {structure_type}")
                result = await process_image_with_llm(base64Image, structure_type, instructions)
                results.append(result)
            else:
                print("No menu image found in item.")
    
    return JSONResponse(content={"message": "Images processed successfully", "results": results})

@app.post("/add_update_menu_category/")
async def add_update_menu_category(request: Request):
    # add the received category data to the existing menu category. there is no replacing or update for single existing category.
    menu_data = await request.json()
    print("received menu data for business ID:", menu_data['business_id'])
    print("checking category data:", len(menu_data['category']))
    # get business_id of menu_data and save menu data in json to mongodb
    business_id = menu_data.get('business_id')
    if not business_id or business_id == "":
        raise HTTPException(status_code=400, detail="Missing business_id")
    category = menu_data['category']
    print("category data:", category)
    # Save menu data to MongoDB
    # check if mongodb has this business_id, if not, ask user to create business info first    
    if menu_model.is_business_id_exists(business_id):
        print("Business ID exists")
        menu_id = menu_model.add_menu_category(business_id, category)
        return {"message": "Menu data updated successfully", "menu_id": str(menu_id)}
    else:
        print("Business ID does not exist")
        # return normal error message to client site
        return {"error": "Business ID does not exist, please create business info first"}   
    
@app.post("/update_menu_category/")
async def update_menu_category(request: Request):
    # replacing the existing menu category with the new one
    menu_data = await request.json()
    print("Received menu data for business ID:", menu_data['business_id'])
    # get business_id of menu_data and save menu data in json to mongodb
    business_id = menu_data.get('business_id')
    if not business_id or business_id == "":
        raise HTTPException(status_code=400, detail="Missing business_id")
    category = menu_data['category']
    print("category data:", category)
    # Save menu data to MongoDB
    # check if mongodb has this business_id, if not, ask user to create business info first
    if menu_model.is_business_id_exists(business_id):
        print("Business ID exists")
        menu_id = menu_model.update_menu_category(business_id, category)
        return {"message": "Menu data updated successfully", "menu_id": str(menu_id)}
    else:
        print("Business ID does not exist")
        # return normal error message to client site
        return {"error": "Business ID does not exist, please create business info first"}
    
@app.post("/add_items_to_category/")
async def add_item_to_menu(request: Request):
    menu_data = await request.json()
    # menu data should contains business_id, category name in str, item in a list/array to add to the category
    businessId = menu_data.get('business_id')
    categoryName = menu_data.get('category_name')
    items = menu_data.get('item')
    print("Received menu data for business ID:", businessId)
    print("Category name:", categoryName)
    print("Items to add:", items)
    result = menu_model.add_items_to_category(businessId, categoryName, items)
    if result:
        return {"message": "Items added to menu successfully", "result": result}
    else:
        return {"error": "Failed to add items to menu"}
        
@app.get("/get_menu_category_names/{business_id}")
async def get_menu_category_names(business_id: str):
    print("Getting menu category names for business ID:", business_id)
    name_list = menu_model.get_category_name_list(business_id)
    return name_list

@app.get("/menu/{business_id}")
async def get_menu(business_id: str):
    print("Getting menu data for business ID:", business_id)
    
    menu_data = menu_model.get_menu_by_business_id(business_id)
    #menu_data = menu_model.get_menu('67798bba43539bb04d285002')
    #If no business exists, let user direct to business_info editor page
    if not menu_data:
        return {"error": "Menu not found"}
        #raise HTTPException(status_code=404, detail="Menu not found")
    # convert menu_data to json, make ObjectId serializable
    menu_data = json.loads(json.dumps(menu_data, default=str))
    return menu_data

@app.post("/save_business_info")
async def business_info(request: Request):
    """Create or update business information."""
    data = await request.json()
    #print("Received business data:", data)
    businessInfo = data.get('business_info')
    if 'business_hours' in businessInfo:
        # remove the business_hours field from businessInfo
        business_hours = businessInfo.pop('business_hours')
        print("business_hours key deleted:")
    businessId = data.get('business_id')
    # use the address to get the latitude and longitude using google maps api
    address = businessInfo.get('address')
    if address:
        try:
            latitude, longitude = await geocode_address(address)
            businessInfo['geo_position'] = {'lat': latitude, 'lng': longitude}
            print("Latitude and Longitude for address:", businessInfo['geo_position'])
        except ValueError as e:
            print(f"Error geocoding address: {e}")
            return {"error": str(e)}
    # check if there is business_id exist in mongodb, if yes update business_info
    if menu_model.is_business_id_exists(businessId):
        if '_id' in businessInfo:
            del businessInfo['_id']  # Remove the _id field from the update data
        # if business data logo_icon_url is image data, save it to mongodb and get id back as url
        if 'logo_icon_url' in businessInfo:
            base64Image = businessInfo['logo_icon_url']
            if base64Image.startswith('data:image'):
                print("Processing logo image...")
                image_id = db_client.store_base64_image_video(base64Image)
                print("Logo image saved to MongoDB, URL:", image_id)
                # /get_media_data/ is the endpoint to get image data from mongodb
                businessInfo['logo_icon_url'] = "/get_media_data/" + image_id
        menu_model.update_business_info(businessId, businessInfo)
        print("Business info updated successfully")
        return {"message": "Business info updated successfully", "business_id": businessId}
    # if business_id is not exist in mongodb, create new business data
    else:
        print("Business ID does not exist, creating new business data")    
        # Save business data to MongoDB
        print("Creating new business data in MongoDB, business_id:", businessInfo['business_id'])
        # if business data logo_icon_url is image data, save it to mongodb and get id back as url
        if 'logo_icon_url' in businessInfo:
            base64Image = businessInfo['logo_icon_url']
            if base64Image.startswith("data:image"):
                print("Processing logo image...")
                image_id = db_client.store_base64_image_video(base64Image)
                print("Logo image saved to MongoDB, URL:", image_id)
                # /get_media_data/ is the endpoint to get image data from mongodb
                businessInfo['logo_icon_url'] = "/get_media_data/" + image_id
        
        object_id = menu_model.create_business_info(businessId, businessInfo)
        print("Business data created successfully, object_id:", object_id)
        return {"message": "Business data saved successfully", "object_id": str(object_id), "business_id": businessInfo['business_id']}
    
@app.get("/get_business_info/{business_id}")
async def get_business_info(business_id: str):
    print("Getting business data for business ID:", business_id)
    business_data = menu_model.get_business_info_by_business_id(business_id)
    print("Business data retrieved for business_id:", business_data)
    if not business_data:
        # return empty response if no business data found
        return {}
    # Convert ObjectId to string
    if isinstance(business_data, dict):
        for key, value in business_data.items():
            if isinstance(value, ObjectId):
                business_data[key] = str(value)
    
    return jsonable_encoder(business_data)

@app.post("/get_nearby_businesses/")
async def get_nearby_businesses(request: Request):
    data = await request.json()
    print("Received data:", data)
    # request should contains center geo and zoom level and distance from center
    # get businesses from mongodb based on the center geo and distance from center
    user_lat = data.get('latitude')
    user_lon = data.get('longitude')
    radius = data['radius'] if 'radius' in data else 5000
    if not user_lat or not user_lon:
        raise HTTPException(status_code=400, detail="Missing latitude or longitude")
    center = {"latitude": user_lat, "longitude": user_lon}
    food_type = data.get('food_type')
    if not food_type:
        businesses = menu_model.get_nearby_businesses(center['longitude'], center['latitude'], radius)
    else:
        businesses = menu_model.get_businesses_by_food_type(food_type, center['longitude'], center['latitude'], radius)
    #print("Businesses retrieved:", businesses)
    return businesses

@app.get("/get_all_buisiness_info/")
async def get_all_buisiness_info(request: Request):       
    # get all businesses from mongodb
    businesses = menu_model.get_all_business_info()
    print("Businesses retrieved:", businesses)
    return businesses

@app.get("/get_all_business_menu/")
async def get_all_business_menu(request: Request):
    # get all businesses from mongodb
    businesses = menu_model.get_all_business_menu()
    #print("Businesses retrieved:", businesses)
    return businesses

@app.post("/delete_business/")
async def delete_business(request: Request):
    # delete business by business_id
    data = await request.json()
    print("Received data:", data)
    business_id = data['business_id']
    if not business_id:
        raise HTTPException(status_code=400, detail="Missing business_id")
    result = menu_model.delete_business(business_id)
    print("Business deleted:", result)
    return {"message": "Business deleted successfully", "business_id": business_id}

@app.get("/get_media_data/{image_id}")
async def get_media_data(image_id: str):
    print("In get_media_data, the received image_id is: ", image_id)
    # Retrieve the image data from MongoDB            
    base64_data = db_client.get_base64_image_video(image_id)   
    #print("In get_media_data, the media data is: ", base64_data)
    # Check if base64_data is not None before accessing its length
    if base64_data is not None:
        # Check and remove the MIME type prefix from the base64 string if it exists
        if ';' in base64_data and 'base64,' in base64_data:
            base64_data = base64_data.split('base64,', 1)[1]

        print("In get_media_data, the media data is: ", len(base64_data))

        # Decode the base64 string into bytes
        image_bytes = base64.b64decode(base64_data)

        # Create a BytesIO object and serve it as a StreamingResponse
        return StreamingResponse(io.BytesIO(image_bytes), media_type="image/jpeg")
    else:
        print("In get_media_data, no media data found for image_id: ", image_id)
        return Response(content="No media data found", status_code=404)
    
@app.post('/regions')
async def create_region(region_data: Request):
    try:
        data = await region_data.json()
        print("Received region data:", data)
        region = RegionModel(**data)
        region_id = region_db.create_region(region)
        return {"message": "Region created successfully", "region_id": region_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
@app.post('/update_region/')
async def update_region(region_data: Request):
    try:
        data = await region_data.json()
        print("Received region data:", data)
        region_id = data.get('region_id')
        region = RegionModel(**data)
        region_id = region_db.update_region(region_id, region)
        return {"message": "Region updated successfully", "region_id": region_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post('/get_regions/')
async def get_regions(request: Request):
    """
    Get regions near a specified geographic point.
    
    Expects a JSON body with:
    - center: Object with latitude and longitude
    - radius: Search radius in kilometers (optional, defaults to 500)
    
    Returns a list of regions within the specified radius.
    """
    data = await request.json()
    center = data['center']
    
    # Convert radius from kilometers to meters for MongoDB
    radius = data['radius'] * 1000 if 'radius' in data else 500000
    print("radius passed to db:", radius)
    
    # Get regions near the specified point
    regions = region_db.get_regions_nearby(center['longitude'], center['latitude'], radius)
    #print("Regions retrieved:", regions)
    # Convert RegionModel objects to dictionaries with the expected format
    result = [
        {
            "name": region.name,
            "region_id": region.region_id,
            "controller": region.controller,
            "region_polygon": region.region_polygon
        }
        for region in regions
    ]
    
    return result

@app.post("/update_menu_language/")
async def update_menu_language(request: Request):
    """Update the language settings for a menu."""
    menu_data = await request.json()
    print("Received language data:", menu_data)
    
    business_id = menu_data.get('business_id')
    languages = menu_data.get('languages')
    
    if not business_id or not languages:
        return {"error": "Missing business_id or languages data"}
    
    if menu_model.is_business_id_exists(business_id):
        result = menu_model.update_menu_language(business_id, languages)
        return {"message": "Language data updated successfully", "result": result}
    else:
        return {"error": "Business ID does not exist, please create business info first"}


def authenticate_driver(driver_id: str, password: str):
    driver = order_module_db.query(Driver).filter(Driver.driver_id == driver_id).first()
    if not driver:
        return None
    if not verify_password(password, driver.hashed_password):
        return None
    return driver

def verify_password(plain_password: str, hashed_password: str):
    # Implement your password verification logic here
    # Example using passlib:
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    return pwd_context.verify(plain_password, hashed_password)
   
# Driver Authentication Models
class DriverLoginRequest(BaseModel):
    driver_id: str
    password: str

class DriverLoginResponse(BaseModel):
    driver_id: str
    token: str
    region_id: Optional[str] = None

@app.get("/driver/login/test/{driver_id}")
async def driver_login_test(driver_id: str):
    print("Driver ID:", driver_id)
    driver = driver_module.get_driver_by_id(driver_id)
    print("Driver data:", driver)
    # return driver data
    return driver

@app.post("/driver/login", response_model=DriverLoginResponse)
async def driver_login(login_data: DriverLoginRequest):
    """
    Login for drivers. Only approved drivers can log in.
    """
    # Get driver from database
    driver = driver_module.get_driver_by_id(login_data.driver_id)
    print("Driver retrieved:", driver)
    if not driver:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid driver ID"
        )
        
    # Verify password
    if not pwd_context.verify(login_data.password, driver.driver_info.get("hashed_password")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid password"
        )
        
    # Check approval status
    if driver.approval_status != "APPROVED":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Driver account is {driver.approval_status.lower()}. Please wait for admin approval."
        )

    # Create access token
    token_data = {
        "sub": driver.driver_id,
        "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    }
    token = create_jwt_token(token_data)
        
    return DriverLoginResponse(
        success=True,
        token=token,
        driver_id=driver.driver_id,
        message="Login successful",
        driver_info={
            "name": driver.name,
            "email": driver.email,
            "phone": driver.phone,
            "region_id": driver.region_id,
            "status": driver.status,
            "approval_status": driver.approval_status,
            "avatar_url": driver.avatar_url
        }
    )

def create_jwt_token(data: dict) -> str:
    """Create a JWT token with the given data"""
    secret = os.getenv("JWT_SECRET", "your-secret-key")  # Use environment variable in production
    encoded_jwt = jwt.encode(data, secret, algorithm="HS256")
    return encoded_jwt

async def get_current_driver_id(
    token: str = Depends(oauth2_scheme)
) -> str:
    """Validate JWT token and return driver_id"""
    try:
        secret = os.getenv("JWT_SECRET", "your-secret-key")
        payload = jwt.decode(token, secret, algorithms=["HS256"])
        if payload.get("type") != "driver":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token type"
            )
        return payload.get("sub")
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token"
        )


def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(hours=24)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt




# Driver Session Management Endpoints
class DriverSessionStart(BaseModel):
    driver_id: str
    region_id: str

@app.post("/driver/session/start")
async def start_driver_session(session_data: DriverSessionStart):
    """Start a new working session for a driver"""
    print("driverId: ", session_data.driver_id, "regionId: ", session_data.region_id)
    try:
        # Check if driver already has an active session
        active_session = driver_module.get_active_session(session_data.driver_id)
        if not active_session:
            # Create new session if no active session exists
            session_id = driver_module.start_driver_session(session_data.driver_id, session_data.region_id)
            return {"session_id": session_id, "status": "ACTIVE"}
        else:
            # Return existing session if one exists
            return {"session_id": active_session.session_id, "status": "ACTIVE"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class DriverSessionEnd(BaseModel):
    driver_id: str

@app.post("/driver/session/end/{session_id}")
async def end_driver_session(session_id: str, session_data: DriverSessionEnd):
    """End a driver's working session"""
    try:
        success = driver_module.end_driver_session(session_id)
        if not success:
            raise HTTPException(
                status_code=404,
                detail="Session not found or already ended"
            )
        return {"message": "Session ended successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/driver/sessions")
async def get_driver_sessions(driver_id: str, start_date: datetime, end_date: datetime):
    """Get all sessions for a driver in a date range"""
    try:
        sessions = driver_module.get_driver_sessions(driver_id, start_date, end_date)
        return {"sessions": [session.dict() for session in sessions]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Delivery Log Endpoints
@app.post("/driver/delivery/log")
async def create_delivery_log(delivery_log: DeliveryLog, driver_id: str):
    """Create a new delivery log entry"""
    try:
        if delivery_log.driver_id != driver_id:
            raise HTTPException(
                status_code=403,
                detail="Driver ID mismatch"
            )
        
        log_id = driver_module.create_delivery_log(delivery_log)
        return {"log_id": log_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/driver/delivery/log/{log_id}/status")
async def update_delivery_status(log_id: str, status: str, delivery_time: datetime):
    """Update the status of a delivery"""
    try:
        success = driver_module.update_delivery_status(log_id, status, delivery_time)
        if not success:
            raise HTTPException(
                status_code=404,
                detail="Delivery log not found"
            )
        return {"message": "Delivery status updated successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/driver/delivery/logs")
async def get_delivery_logs(driver_id: str, start_date: datetime, end_date: datetime):
    """Get all delivery logs for a driver in a date range"""
    try:
        logs = driver_module.get_delivery_logs(driver_id, start_date, end_date)
        return {"logs": [log.dict() for log in logs]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Earnings Management Endpoints
@app.post("/driver/earnings/generate")
async def generate_earnings_report(driver_id: str, start_date: datetime, end_date: datetime):
    """Generate an earnings report for a driver"""
    try:
        earning_id = driver_module.generate_earnings_report(driver_id, start_date, end_date)
        return {"earning_id": earning_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/driver/earnings/{earning_id}/mark-paid")
async def mark_earnings_paid(earning_id: str, payment_reference: str):
    """Mark an earnings report as paid"""
    try:
        success = driver_module.mark_earnings_as_paid(earning_id, payment_reference)
        if not success:
            raise HTTPException(
                status_code=404,
                detail="Earnings report not found"
            )
        return {"message": "Earnings marked as paid successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/driver/earnings")
async def get_earnings_reports(driver_id: str, payment_status:str):
    """Get all earnings reports for a driver"""
    try:
        earnings = driver_module.get_earnings_reports(driver_id, payment_status)
        return {"earnings": [earning.dict() for earning in earnings]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# Admin Endpoints for Driver Management
@app.get("/admin/driver/{driver_id}/earnings")
async def admin_get_driver_earnings(driver_id: str, start_date: datetime, end_date: datetime):
    """Admin endpoint to get driver earnings"""
    try:
        # Get all sessions in the date range
        sessions = driver_module.get_driver_sessions(driver_id, start_date, end_date)
        
        # Get all delivery logs in the date range
        logs = driver_module.get_delivery_logs(driver_id, start_date, end_date)
        
        # Get all earnings reports in the date range
        earnings = driver_module.get_earnings_reports(driver_id)
        
        return {
            "sessions": [session.dict() for session in sessions],
            "delivery_logs": [log.dict() for log in logs],
            "earnings_reports": [earning.dict() for earning in earnings]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/admin/region/{region_id}/drivers/earnings")
async def admin_get_region_drivers_earnings(region_id: str, start_date: datetime, end_date: datetime):
    """Admin endpoint to get earnings for all drivers in a region"""
    try:
        # Get all sessions for the region in the date range
        sessions = driver_module.sessions_collection.find({
            "region_id": region_id,
            "start_time": {"$gte": start_date, "$lte": end_date}
        })
        
        # Group sessions by driver
        driver_sessions = {}
        for session in sessions:
            driver_id = session["driver_id"]
            if driver_id not in driver_sessions:
                driver_sessions[driver_id] = []
            driver_sessions[driver_id].append(DriverSession(**session))
        
        # Get earnings data for each driver
        region_earnings = []
        for driver_id in driver_sessions:
            earnings = driver_module.get_earnings_reports(driver_id)
            region_earnings.append({
                "driver_id": driver_id,
                "sessions": [session.dict() for session in driver_sessions[driver_id]],
                "earnings": [earning.dict() for earning in earnings]
            })
        
        return {"region_earnings": region_earnings}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Add a registration endpoint for new drivers
class DriverRegistrationRequest(BaseModel):
    name: str
    email: str
    phone: str
    password: str
    region_id: str
    driver_info: Optional[Dict] = None

@app.post("/driver/register", response_model=DriverLoginResponse)
async def register_driver(
    name: str = Form(...),
    email: str = Form(...),
    phone: str = Form(...),
    password: Optional[str] = Form(None),
    resume: UploadFile = File(None),
    avatar: UploadFile = File(None),
    driver_info: str = Form("{}"),
    driver_id: Optional[str] = Form(None)
):
    """
    Register a new driver with optional resume and avatar upload.
    The driver will be in PENDING status until approved by an admin.
    """
    try:
        # Parse driver info
        driver_info_dict = json.loads(driver_info)

        # Branch: update existing driver if driver_id is provided and exists
        if driver_id:
            existing = driver_module.get_driver_by_id(driver_id)
            if existing:
                # Handle uploads first to build URLs
                resume_url = None
                if resume:
                    resume_contents = await resume.read()
                    filename = f"resumes/{driver_id}_{resume.filename}"
                    os.makedirs("static/resumes", exist_ok=True)
                    with open(f"static/{filename}", "wb") as f:
                        f.write(resume_contents)
                    resume_url = f"/static/{filename}"

                avatar_url = None
                if avatar:
                    avatar_contents = await avatar.read()
                    filename = f"avatars/{driver_id}_{avatar.filename}"
                    os.makedirs("static/avatars", exist_ok=True)
                    with open(f"static/{filename}", "wb") as f:
                        f.write(avatar_contents)
                    avatar_url = f"/static/{filename}"

                # Extract address and vehicle info
                address = driver_info_dict.get('address') if 'address' in driver_info_dict else None
                driver_vehicle = driver_info_dict.get('driver_vehicle') if 'driver_vehicle' in driver_info_dict else None

                # Prepare update fields
                update_fields: Dict = {
                    "name": name,
                    "email": email,
                    "phone": phone,
                    "updated_at": datetime.now(),
                }
                if address is not None:
                    update_fields["address"] = address
                if driver_vehicle is not None:
                    update_fields["driver_vehicle"] = driver_vehicle
                if avatar_url is not None:
                    update_fields["avatar_url"] = avatar_url

                # Merge driver_info updates
                di_updates: Dict = {}
                if resume_url is not None:
                    di_updates["resume_url"] = resume_url
                # Only update password if provided and non-empty
                if password:
                    di_updates["hashed_password"] = pwd_context.hash(password)
                if di_updates:
                    update_fields["driver_info"] = di_updates

                try:
                    success = driver_module.update_driver(driver_id, update_fields)
                    if not success:
                        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Update failed")
                except ValueError as ve:
                    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(ve))

                # Create JWT token
                token_data = {
                    "sub": driver_id,
                    "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
                }
                token = create_jwt_token(token_data)

                return DriverLoginResponse(
                    driver_id=driver_id,
                    token=token
                )

        # Otherwise, create a new driver
        # Generate driver ID
        new_driver_id = str(uuid.uuid4())

        # Handle resume upload if provided
        resume_url = None
        if resume:
            resume_contents = await resume.read()
            filename = f"resumes/{new_driver_id}_{resume.filename}"
            os.makedirs("static/resumes", exist_ok=True)
            with open(f"static/{filename}", "wb") as f:
                f.write(resume_contents)
            resume_url = f"/static/{filename}"

        # Handle avatar upload if provided
        avatar_url = None
        if avatar:
            avatar_contents = await avatar.read()
            filename = f"avatars/{new_driver_id}_{avatar.filename}"
            os.makedirs("static/avatars", exist_ok=True)
            with open(f"static/{filename}", "wb") as f:
                f.write(avatar_contents)
            avatar_url = f"/static/{filename}"

        # Extract address from driver_info if available
        address = driver_info_dict.get('address') if 'address' in driver_info_dict else None
        driver_vehicle = driver_info_dict.get('driver_vehicle') if 'driver_vehicle' in driver_info_dict else None

        # Create driver data
        if not password:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Password is required")

        driver_data = {
            "driver_id": new_driver_id,
            "name": name,
            "email": email,
            "phone": phone,
            "address": address,
            "driver_vehicle": driver_vehicle,
            "avatar_url": avatar_url,
            "password": password,  # Store plaintext password - will be hashed by create_driver
            "driver_info": {
                **driver_info_dict,
                "resume_url": resume_url
            },
            "status": "PENDING",
            "approval_status": "PENDING",
            "timestamp": datetime.now()
        }

        # Register the driver
        created_driver_id = driver_module.create_driver(driver_data)
        if not created_driver_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Registration failed"
            )

        # Create JWT token
        token_data = {
            "sub": created_driver_id,
            "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        }
        token = create_jwt_token(token_data)

        return DriverLoginResponse(
            driver_id=created_driver_id,
            token=token
        )

    except json.JSONDecodeError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid driver info JSON"
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )

# Admin authentication middleware
async def get_current_admin(token: str = Depends(oauth2_scheme)) -> str:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        admin_id = payload.get("sub")
        if not admin_id or not payload.get("is_admin", False):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid admin credentials"
            )
        return admin_id
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin token"
        )

class AdminLoginRequest(BaseModel):
    username: str
    password: str

@app.post("/admin/login")
async def admin_login(login_data: AdminLoginRequest):
    # In a real application, you would validate against an admin database
    # For this example, we'll use a hardcoded admin
    if login_data.username == "admin" and login_data.password == "admin123":
        token_data = {
            "sub": "admin1",
            "is_admin": True,
            "exp": datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        }
        token = create_jwt_token(token_data)
        return {"access_token": token, "token_type": "bearer"}
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid admin credentials"
    )

@app.post("/admin/driver-action")
async def admin_driver_action(request: Request, admin_id: str = Depends(get_current_admin)):
    """
    Handle various driver actions (approve, reject) based on the action type in the request body.
    """
    try:
        data = await request.json()
        action = data.get("action")
        driver_id = data.get("driver_id")
        
        if not action or not driver_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing action or driver_id"
            )
            
        if action == "approve":
            region_id = data.get("region_id")
            if not region_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Missing region_id for approve action"
                )
                
            success = driver_module.approve_driver(driver_id, region_id, admin_id)
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Failed to approve driver"
                )
            return {"message": "Driver approved successfully"}
            
        elif action == "reject":
            reason = data.get("reason")
            if not reason:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Missing reason for reject action"
                )
                
            success = driver_module.reject_driver(driver_id, admin_id, reason)
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Failed to reject driver"
                )
            return {"message": "Driver rejected successfully"}
            
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unknown action: {action}"
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing driver action: {str(e)}"
        )

@app.get("/admin/regions")
async def get_all_regions(admin_id: str = Depends(get_current_admin)):
    try:        
        # Get all regions
        regions = region_db.list_regions()
        print(f"Regions: {regions}")
        # Convert regions to list of dicts
        regions_list = [
            {
                "name": region.name,
                "region_id": region.region_id,
                "controller": region.controller
            }
            for region in regions
        ]
        return regions_list
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching regions: {str(e)}"
        )

@app.get("/admin/test_db")
async def test_db_connection():
    try:
        # Test driver module connection
        collection_names = driver_module.db.list_collection_names()
        print(f"Available collections: {collection_names}")
        
        # Test if drivers collection exists and count documents
        count = driver_module.drivers_collection.count_documents({})
        print(f"Total documents in drivers collection: {count}")
        
        return {
            "status": "success",
            "collections": collection_names,
            "driver_count": count
        }
    except Exception as e:
        print(f"Database connection error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database connection error: {str(e)}"
        )

@app.get("/admin/drivers")
async def get_drivers(admin_id: str = Depends(get_current_admin)):
    """
    Get all drivers for admin dashboard.
    Client-side filtering will be applied in the frontend.
    """
    try:
        # Get all drivers as raw documents
        drivers = driver_module.get_all_drivers()
        print(f"Found {len(drivers)} drivers total")
        
        # Custom function to convert ObjectId to string
        def convert_objectid(obj):
            if isinstance(obj, dict):
                # Add debug info for ObjectId
                if '_id' in obj:
                    obj['object_id_debug'] = str(obj['_id'])
                return {k: convert_objectid(v) for k, v in obj.items()}
            elif isinstance(obj, list):
                return [convert_objectid(i) for i in obj]
            elif isinstance(obj, ObjectId):
                return str(obj)
            elif isinstance(obj, datetime):
                return obj.isoformat()
            else:
                return obj
        
        # Process each driver to convert ObjectId to string and add debugging info
        processed_drivers = []
        for driver in drivers:
            # Add debug info about address, avatar, and resume
            driver['debug_info'] = {
                'has_address': 'address' in driver,
                'has_avatar': 'avatar_url' in driver,
                'has_resume': 'resume_url' in driver or ('driver_info' in driver and 'resume_url' in driver['driver_info'])
            }
            processed_drivers.append(convert_objectid(driver))
        
        return processed_drivers
    except Exception as e:
        print(f"Error in get_drivers: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching drivers: {str(e)}"
        )

@app.delete("/admin/driver/{driver_id}")
async def delete_driver(driver_id: str, admin_id: str = Depends(get_current_admin)):
    """
    Delete a driver record from the database.
    """
    try:
        success = driver_module.delete_driver(driver_id)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Driver with ID {driver_id} not found"
            )
        return {"message": f"Driver with ID {driver_id} successfully deleted"}
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        print(f"Error deleting driver: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting driver: {str(e)}"
        )

# Region Controller Authentication
class ControllerLoginRequest(BaseModel):
    email: str
    password: str

class ControllerLoginResponse(BaseModel):
    controller_id: str
    name: str
    token: str
    region_id: str  # Primary region this controller is responsible for
    regions: List[str]

@app.post("/controller/login")
async def controller_login(login_data: ControllerLoginRequest):
    """
    Login for region controllers
    """
    controller = region_db.get_controller_by_email(login_data.email)
    print("Controller retrieved:", controller)

    return controller

async def get_current_controller(token: str = Depends(oauth2_scheme)) -> str:
    """Validate JWT token and return controller_id"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        controller_id = payload.get("sub")
        if not controller_id or not payload.get("is_controller", False):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid controller credentials"
            )
        return controller_id
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid controller token"
        )

@app.post("/controller/register")
async def register_controller(controller_data: dict):
    # Logging the controller data
    print("Received controller data:", controller_data)
    
    # Await the coroutine to get the actual result
    result = region_db.create_controller(controller_data)
    print("Controller registered successfully:", result)
    return {"controller_id": result}  # Return the result wrapped in a dict

# Controller endpoints for managing orders and drivers
@app.get("/controller/region/{region_id}/orders")
async def get_region_orders(
    region_id: str,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None
):
    """
    Get all orders for a specific region with optional filtering.
    """
    try:
        # Set default date range if not provided
        if not start_date:
            start_date = datetime.now() - timedelta(hours=24)
        if not end_date:
            end_date = datetime.now()
            
        # Get orders
        orders = order_module_db.get_packages_by_region(region_id, start_date, end_date)
        
        # Convert to dict for JSON response
        return [order.model_dump() for order in orders]
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching orders: {str(e)}"
        )

@app.get("/controller/region/{region_id}/drivers")
async def get_region_drivers(
    region_id: str,
    status: Optional[str] = None
):
    """
    Get all drivers in a specific region with optional status filtering.
    """
    try:
        drivers = driver_module.get_drivers_by_region(region_id)
        
        # Filter by status if provided
        if status:
            drivers = [driver for driver in drivers if driver.status == status]
            
        return drivers
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching drivers: {str(e)}"
        )

@app.post("/controller/order/{order_package_id}/emergency_reassign")
async def emergency_reassign_order(
    order_package_id: str,
    request: Request
):
    """
    Reassign an order due to driver emergency.
    This endpoint handles emergency situations where a driver needs to be replaced.
    It will:
    1. Mark the current driver as unavailable
    2. Find a new driver based on proximity to the emergency location
    3. Update pickup location to the emergency driver's current location
    4. Attempt to get a street address for the emergency location
    5. Assign the order to a new driver or notify that no driver is available
    """
    try:
        data = await request.json()
        print(f"Emergency reassignment request: {data}")
        
        # Extract data
        emergency_driver_id = data.get("emergency_driver_id")
        emergency_location = data.get("emergency_location")
        emergency_type = data.get("emergency_type", "driver_emergency")
        emergency_reason = data.get("emergency_reason", "Driver reported emergency")
        region_id = data.get("region_id")
        
        if not all([emergency_driver_id, emergency_location, region_id]):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing required fields: emergency_driver_id, emergency_location, or region_id"
            )
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order package not found"
            )
        
        # Check if order is a dictionary or an object
        if isinstance(order_package, dict):
            package_status = order_package.get("package_status")
            if package_status in ["DELIVERED", "CANCELLED"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot reassign order in {package_status} status"
                )
        else:
            if order_package.package_status in ["DELIVERED", "CANCELLED"]:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Cannot reassign order in {order_package.package_status} status"
                )
        
        # Normalise emergency location coordinates
        try:
            emergency_lat = float(emergency_location.get("lat"))
            emergency_lng = float(emergency_location.get("lng"))
        except (TypeError, ValueError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid emergency location coordinates"
            )

        emergency_geo = GeoLocation(lat=emergency_lat, lng=emergency_lng)
        emergency_location_payload = emergency_geo.model_dump()

        # Mark emergency driver as unavailable
        driver_key = f"driver:{region_id}:{emergency_driver_id}"
        await redis_client.hset(driver_key, "driver_status", "unavailable")
        await redis_client.hset(driver_key, "unavailable_reason", "emergency")
        await redis_client.hset(driver_key, "last_status_update", datetime.utcnow().isoformat())
        
        # Log the emergency in the order package
        order_module_db.log_emergency_reassignment(
            order_package_id,
            emergency_driver_id,
            emergency_type,
            emergency_reason,
            emergency_location_payload
        )
        
        # Try to get a street address for the emergency location
        emergency_address = "Unknown location"
        try:
            emergency_address = await reverse_geocode(emergency_lat, emergency_lng)
        except Exception as e:
            print(f"Error reverse geocoding emergency location: {e}")
            # Continue with the process even if geocoding fails
        
        # Find nearest available driver
        nearest_drivers = await find_nearest_driver(
            region_id,
            emergency_lng,
            emergency_lat,
            5.0  # radius_km
        )
        
        # Filter out the emergency driver and any drivers already rejected for this order
        rejected_drivers = data.get("rejected_drivers", [])
        if emergency_driver_id not in rejected_drivers:
            rejected_drivers.append(emergency_driver_id)
        
        available_driver = None
        for driver in nearest_drivers:
            driver_id_raw = driver[0]
            driver_id = driver_id_raw.decode('utf-8') if isinstance(driver_id_raw, bytes) else driver_id_raw
            
            if driver_id in rejected_drivers:
                continue
            
            # Check if driver is available
            driver_key = f"driver:{region_id}:{driver_id}"
            driver_data = await redis_client.hgetall(driver_key)
            if not driver_data:
                continue
            
            driver_data_decoded = {}
            for key, value in driver_data.items():
                key_str = key.decode('utf-8') if isinstance(key, bytes) else key
                value_str = value.decode('utf-8') if isinstance(value, bytes) else value
                driver_data_decoded[key_str] = value_str
            
            if driver_data_decoded.get("driver_status") == "available":
                available_driver = {
                    "driver_id": driver_id,
                    "distance": float(driver[1]),
                    "driver_info": json.loads(driver_data_decoded.get("driver_info", "{}")) if driver_data_decoded.get("driver_info") else {}
                }
                break
        
        result = {
            "success": False,
            "emergency_location": emergency_location_payload,
            "emergency_address": emergency_address,
            "order_package_id": order_package_id,
            "emergency_driver_id": emergency_driver_id
        }
        
        if available_driver:
            # Assign order to new driver
            new_driver_id = available_driver["driver_id"]
            new_driver_name = available_driver["driver_info"].get("name", "Unknown Driver")
            
            # Update order with emergency pickup location
            success = order_module_db.update_package_pickup_location(
                order_package_id,
                emergency_location_payload,
                emergency_address
            )
            
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Failed to update pickup location"
                )
            
            # Reflect updated pickup details locally for downstream usage
            if isinstance(order_package, dict):
                order_package["pickup_location"] = emergency_location_payload
                order_package["pickup_address"] = emergency_address
            else:
                try:
                    setattr(order_package, "pickup_location", emergency_geo)
                    setattr(order_package, "pickup_address", emergency_address)
                except Exception:
                    pass
            
            # Assign new driver
            success = order_module_db.assign_driver(
                order_package_id,
                new_driver_id,
                available_driver.get("driver_info", {})
            )
            if not success:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Failed to assign new driver"
                )
            
            # Log the reassignment
            order_module_db.log_emergency_driver_reassigned(
                order_package_id,
                emergency_driver_id,
                new_driver_id,
                new_driver_name
            )
            
            # Get updated order package for notification
            order_package = order_module_db.get_order_package(order_package_id)
            
            # Prepare notification for new driver - using emergency_reassignment message type
            # but structuring it like a regular order_assignment so the driver dashboard can handle it
            notification_data = {
                "message_type": "emergency_reassignment",
                "data": {
                    "order_package_id": order_package_id,
                    "driver_id": new_driver_id,
                    "pickup_location": emergency_location_payload,
                    "pickup_address": emergency_address,
                    "region_id": region_id,
                    "emergency_reassignment": True,
                    "previous_driver_id": emergency_driver_id,
                    "emergency_reason": emergency_reason,
                    "assignment_protocol": "emergency",  # Flag for special handling
                    "timestamp": datetime.utcnow().isoformat()
                }
            }
            
            # Add fields from order_package to match regular order_assignment format
            if isinstance(order_package, dict):
                notification_data["data"]["unique_id"] = order_package.get("unique_id", "")
                notification_data["data"]["order_id"] = order_package.get("order_id", "") or order_package.get("unique_id", "")
                notification_data["data"]["delivery_location"] = order_package.get("delivery_location")
                notification_data["data"]["business_id"] = order_package.get("business_id", "")
                notification_data["data"]["package_type"] = order_package.get("package_type", "DELIVERY")
                notification_data["data"]["delivery_charge"] = order_package.get("delivery_charge", 0)
                notification_data["data"]["order_total"] = order_package.get("order_total", 0)
                notification_data["data"]["delivery_address"] = order_package.get("delivery_address", "")
                notification_data["data"]["customer_name"] = order_package.get("customer_name", "")
                notification_data["data"]["customer_phone"] = order_package.get("customer_phone", "")
                notification_data["data"]["order_items"] = order_package.get("order_items", [])
                notification_data["data"]["pickup_location"] = emergency_location_payload
                notification_data["data"]["pickup_address"] = emergency_address
            else:
                notification_data["data"]["unique_id"] = getattr(order_package, "unique_id", "")
                notification_data["data"]["order_id"] = getattr(order_package, "order_id", "") or getattr(order_package, "unique_id", "")
                notification_data["data"]["delivery_location"] = getattr(order_package, "delivery_location", None)
                notification_data["data"]["business_id"] = getattr(order_package, "business_id", "")
                notification_data["data"]["package_type"] = getattr(order_package, "package_type", "DELIVERY")
                notification_data["data"]["delivery_charge"] = getattr(order_package, "delivery_charge", 0)
                notification_data["data"]["order_total"] = getattr(order_package, "order_total", 0)
                notification_data["data"]["delivery_address"] = getattr(order_package, "delivery_address", "")
                notification_data["data"]["customer_name"] = getattr(order_package, "customer_name", "")
                notification_data["data"]["customer_phone"] = getattr(order_package, "customer_phone", "")
                notification_data["data"]["order_items"] = getattr(order_package, "order_items", [])
                notification_data["data"]["pickup_location"] = emergency_location_payload
                notification_data["data"]["pickup_address"] = emergency_address
            
            # Send notification to new driver
            await redis_client.publish(f"driver_notifications:{new_driver_id}", json.dumps(notification_data))
            
            # Notify emergency driver that order has been reassigned
            emergency_notification = {
                "message_type": "emergency_order_removed",
                "data": {
                    "order_package_id": order_package_id,
                    "message": "Your order has been reassigned due to emergency"
                }
            }
            await redis_client.publish(f"driver_notifications:{emergency_driver_id}", json.dumps(emergency_notification))
            
            # Update result
            result["success"] = True
            result["new_driver"] = {
                "driver_id": new_driver_id,
                "name": new_driver_name,
                "distance": available_driver["distance"],
                "driver_info": available_driver["driver_info"]
            }
            result["message"] = f"Order successfully reassigned to {new_driver_name}"
        else:
            # No available driver found
            # Update order status to indicate pending reassignment
            order_module_db.update_package_status(order_package_id, "PENDING_ASSIGNMENT")
            order_module_db.log_no_driver_available(order_package_id, emergency_driver_id, "No available driver found for emergency reassignment")
            
            result["message"] = "No available driver found. Order marked for manual reassignment."
        
        return result
    except HTTPException:
        raise
    except Exception as e:
        import traceback
        print(f"Error in emergency_reassign_order: {e}")
        print(traceback.format_exc())
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error reassigning order: {str(e)}"
        )

@app.post("/controller/order/{order_package_id}/reassign")
async def reassign_order(
    order_package_id: str,
    request: Request
):
    """
    Reassign an order to a different driver.
    
    If auto_assign is true, the system will find the nearest available driver.
    Otherwise, a specific driver_id must be provided.
    """
    try:
        data = await request.json()
        new_driver_id = data.get("driver_id")  # For manual assignment
        auto_assign = data.get("auto_assign", False)
        region_id = data.get("region_id")
        
        # Handle rejected_by which could be a single ID or an array
        rejected_by_raw = data.get("rejected_by", [])
        rejected_drivers = []
        
        # Convert to list if it's a single value
        if isinstance(rejected_by_raw, list):
            rejected_drivers = rejected_by_raw
        elif rejected_by_raw:  # If it's a non-empty string/value
            rejected_drivers = [rejected_by_raw]
            
        print(f"Rejected driver IDs: {rejected_drivers}")
            
        # Get the order
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found"
            )
            
        # For auto assignment, find the nearest available driver
        if auto_assign:
            # Get region_id from order_package if not provided
            if not region_id:
                region_id = order_package.get("region_id") if isinstance(order_package, dict) else getattr(order_package, "region_id", None)
                
            # Get pickup_location from order_package
            pickup_location = None
            if isinstance(order_package, dict):
                pickup_location = order_package.get("pickup_location")
            else:
                pickup_location = getattr(order_package, "pickup_location", None)
                
            if not pickup_location:
                return {
                    "success": False,
                    "message": "Order has no pickup location for driver assignment"
                }
                
            # Find nearest available drivers
            nearest_drivers = await find_nearest_driver(region_id, pickup_location["lng"], pickup_location["lat"], 2.0)
            
            # Try to assign to a driver who hasn't rejected this order
            for driver in nearest_drivers:
                driver_id = driver[0]
                if isinstance(driver_id, bytes):
                    driver_id = driver_id.decode('utf-8')
                    
                if driver_id not in rejected_drivers:
                    # Check if driver is available
                    driver_key = f"driver:{region_id}:{driver_id}"
                    driver_data = await redis_client.hgetall(driver_key)
                    
                    # Get driver status
                    driver_status = None
                    for key, value in driver_data.items():
                        if isinstance(key, bytes) and key.decode('utf-8') == "driver_status":
                            driver_status = value.decode('utf-8') if isinstance(value, bytes) else value
                            break
                    
                    if driver_status == "available":
                        # Assign order to this driver
                        success = order_module_db.assign_driver(order_package_id, driver_id)
                        if success:
                            # Prepare notification data
                            notification_data = {
                                "message_type": "order_assignment",
                                "data": {
                                    "order_package_id": order_package_id,
                                    "driver_id": driver_id,
                                    "pickup_location": pickup_location,
                                    "region_id": region_id,
                                    "assignment_protocol": "auto"
                                }
                            }
                            
                            # Add fields based on order_package type
                            if isinstance(order_package, dict):
                                # It's a dictionary, use get()
                                notification_data["data"]["unique_id"] = order_package.get("unique_id", "")
                                notification_data["data"]["order_id"] = order_package.get("order_id", "")
                                notification_data["data"]["delivery_location"] = order_package.get("delivery_location")
                                notification_data["data"]["business_id"] = order_package.get("business_id", "")
                                notification_data["data"]["package_type"] = order_package.get("package_type", "DELIVERY")
                                
                                # Add optional fields if they exist in the dict
                                if "order_info" in order_package:
                                    notification_data["data"]["order_info"] = order_package["order_info"]
                                if "pickup_address" in order_package:
                                    notification_data["data"]["pickup_address"] = order_package["pickup_address"]
                                if "delivery_address" in order_package:
                                    notification_data["data"]["delivery_address"] = order_package["delivery_address"]
                                if "delivery_charge" in order_package:
                                    notification_data["data"]["delivery_charge"] = order_package["delivery_charge"]
                                if "order_total" in order_package:
                                    notification_data["data"]["order_total"] = order_package["order_total"]
                            else:
                                # It's an object, use getattr()
                                notification_data["data"]["unique_id"] = getattr(order_package, "unique_id", "")
                                notification_data["data"]["order_id"] = getattr(order_package, "order_id", "")
                                notification_data["data"]["delivery_location"] = getattr(order_package, "delivery_location", None)
                                notification_data["data"]["business_id"] = getattr(order_package, "business_id", "")
                                notification_data["data"]["package_type"] = getattr(order_package, "package_type", "DELIVERY")
                                
                                # Add optional fields if they exist as attributes
                                if hasattr(order_package, "order_info"):
                                    notification_data["data"]["order_info"] = order_package.order_info
                                if hasattr(order_package, "pickup_address"):
                                    notification_data["data"]["pickup_address"] = order_package.pickup_address
                                if hasattr(order_package, "delivery_address"):
                                    notification_data["data"]["delivery_address"] = order_package.delivery_address
                                if hasattr(order_package, "delivery_charge"):
                                    notification_data["data"]["delivery_charge"] = order_package.delivery_charge
                                if hasattr(order_package, "order_total"):
                                    notification_data["data"]["order_total"] = order_package.order_total
                                
                            # Send notification to driver
                            await redis_client.publish(f"driver_notifications:{driver_id}", json.dumps(notification_data))
                            return {"success": True, "message": f"Order reassigned to driver {driver_id}"}
            
            # If we get here, no available driver was found
            return {
                "success": False,
                "message": "No available drivers found for auto-assignment"
            }
        
        # For manual assignment
        elif new_driver_id:
            # Assign order to specified driver
            success = order_module_db.assign_driver(order_package_id, new_driver_id)
            if not success:
                return {
                    "success": False,
                    "message": f"Failed to assign driver {new_driver_id} to order {order_package_id}"
                }
                
            # Get pickup_location and region_id
            pickup_location = None
            if isinstance(order_package, dict):
                pickup_location = order_package.get("pickup_location")
                if not region_id:
                    region_id = order_package.get("region_id")
            else:
                pickup_location = getattr(order_package, "pickup_location", None)
                if not region_id:
                    region_id = getattr(order_package, "region_id", None)
            
            # Prepare notification data
            notification_data = {
                "message_type": "order_assignment",
                "data": {
                    "order_package_id": order_package_id,
                        "driver_id": new_driver_id,
                    "pickup_location": pickup_location,
                    "region_id": region_id,
                        "assignment_protocol": "manual"
                    }
            }

            # Add fields based on order_package type
            if isinstance(order_package, dict):
                # It's a dictionary, use get()
                notification_data["data"]["unique_id"] = order_package.get("unique_id", "")
                notification_data["data"]["order_id"] = order_package.get("order_id", "")
                notification_data["data"]["delivery_location"] = order_package.get("delivery_location")
                notification_data["data"]["business_id"] = order_package.get("business_id", "")
                notification_data["data"]["package_type"] = order_package.get("package_type", "DELIVERY")
                
                # Add optional fields if they exist in the dict
                if "order_info" in order_package:
                    notification_data["data"]["order_info"] = order_package["order_info"]
                if "pickup_address" in order_package:
                    notification_data["data"]["pickup_address"] = order_package["pickup_address"]
                if "delivery_address" in order_package:
                    notification_data["data"]["delivery_address"] = order_package["delivery_address"]
                if "delivery_charge" in order_package:
                    notification_data["data"]["delivery_charge"] = order_package["delivery_charge"]
                if "order_total" in order_package:
                    notification_data["data"]["order_total"] = order_package["order_total"]
            else:
                # It's an object, use getattr()
                notification_data["data"]["unique_id"] = getattr(order_package, "unique_id", "")
                notification_data["data"]["order_id"] = getattr(order_package, "order_id", "")
                notification_data["data"]["delivery_location"] = getattr(order_package, "delivery_location", None)
                notification_data["data"]["business_id"] = getattr(order_package, "business_id", "")
                notification_data["data"]["package_type"] = getattr(order_package, "package_type", "DELIVERY")
                
                # Add optional fields if they exist as attributes
                if hasattr(order_package, "order_info"):
                    notification_data["data"]["order_info"] = order_package.order_info
                if hasattr(order_package, "pickup_address"):
                    notification_data["data"]["pickup_address"] = order_package.pickup_address
                if hasattr(order_package, "delivery_address"):
                    notification_data["data"]["delivery_address"] = order_package.delivery_address
                if hasattr(order_package, "delivery_charge"):
                    notification_data["data"]["delivery_charge"] = order_package.delivery_charge
                if hasattr(order_package, "order_total"):
                    notification_data["data"]["order_total"] = order_package.order_total
                
            # Send notification to driver
            await redis_client.publish(f"driver_notifications:{new_driver_id}", json.dumps(notification_data))
            return {"success": True, "message": f"Order manually reassigned to driver {new_driver_id}"}

        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Either driver_id or auto_assign=true is required"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in reassign_order: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error reassigning order: {str(e)}"
        )
    
@app.post("/order/cancel")
async def cancel_order_endpoint(request: Request):
    """
    Cancel an order. Can be called by customer, controller, or restaurant.
    """
    try:
        data = await request.json()
        order_package_id = data.get("order_package_id")
        cancel_by = data.get("cancel_by")
        reason = data.get("cancellation_reason", "No reason provided")
        
        if not order_package_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Order package ID is required"
            )

        # Get order details
        order = order_module_db.get_order_package(order_package_id)
        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found"
            )

        refund_amount = None
        refund_percentage = None

        # Handle cancellation based on who cancelled
        if cancel_by == "customer":
            # Apply customer cancellation rules
            time_since_order = (datetime.now() - order.created_at).total_seconds() / 60
            order_total = order.total_amount
            print("time_since_order==>", time_since_order)
            # if the order is less than 5 minutes, refund 100%, when order has not been accepted by driver, refund 100%
            # if the order is less than 10 minutes, refund 75%, when order has not been accepted by driver, refund 75%
            # If order has been picked up by driver, time since order is less than 20 minutes, refund 20%,
            # If order has been picked up by driver, time since order is more than 20 minutes, refund 0%
            if time_since_order <= 5:
                refund_percentage = 100
                refund_amount = order_total
            elif time_since_order <= 10:
                refund_percentage = 75
                refund_amount = order_total * 0.75
            elif time_since_order <= 20:
                refund_percentage = 20
                refund_amount = order_total * 0.20
            else:
                refund_percentage = 0
                refund_amount = 0 # no refund for orders that are more than 20 minutes old

        elif cancel_by in ["controller", "restaurant"]:
            # Full refund for controller or restaurant cancellations
            refund_percentage = 100
            refund_amount = order.total_amount

        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid cancel_by value"
            )

        # Get payment transaction for refund processing
        payment_transaction = order_module_db.get_payment_transaction_by_order(order_package_id)
        if not payment_transaction:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Payment transaction not found"
            )

        # Process refund if applicable
        if refund_amount and refund_amount > 0:
            # Process refund through Stripe
            success, refund_data = await process_stripe_refund(
                payment_transaction.processor_transaction_id,
                refund_amount,
                reason or "Order cancelled by customer"
            )
            
            if success:
                # Get delivery transaction ID from order package
                delivery_transaction_id = order_package_id  # Use order_package_id as delivery_transaction_id
                
                # Create refund transaction record
                refund_transaction = RefundTransaction(
                    payment_transaction_id=payment_transaction.payment_transaction_id,
                    delivery_transaction_id=delivery_transaction_id,
                    order_package_id=order_package_id,
                    refund_amount=refund_amount,
                    refund_reason=reason or "Order cancelled by customer",
                    status="succeeded",
                    processor_refund_id=refund_data.get("id"),
                    notes=f"Processed by {cancel_by}",
                    processed_at=datetime.utcnow()
                )
                
                refund_id = order_module_db.create_refund_transaction(refund_transaction)
                
                # Update payment transaction status
                order_module_db.update_payment_transaction_status(
                    payment_transaction.payment_transaction_id,
                    "refunded",
                    refund_amount
                )
                
                # Create accounting entry for refund
                accounting_entry = AccountingEntry(
                    delivery_transaction_id=delivery_transaction_id,
                    payment_transaction_id=payment_transaction.payment_transaction_id,
                    debit_account="accounts_receivable",
                    credit_account="cash",
                    debit_amount=refund_amount,
                    credit_amount=refund_amount,
                    entry_type="refund",
                    description=f"Refund for cancelled order {order_package_id}: {reason}"
                )
                
                order_module_db.create_accounting_entry(accounting_entry)
            else:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Failed to process refund: {refund_data}"
                )

        # Update order status
        order.package_status = "CANCELLED"
        success = order_module_db.cancel_package(order_package_id, reason)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to cancel order"
            )

        # Log the cancellation
        order_module_db.log_package_cancelled(
            order_package_id, 
            reason,
            refund_amount,
            refund_percentage,
            cancel_by
        )

        # Add cancellation log entry to order package
        cancellation_log = {
            "log_id": str(uuid.uuid4()),
            "timestamp": datetime.utcnow().isoformat(),
            "event_source": cancel_by.upper(),
            "event_source_id": cancel_by,
            "event_source_name": f"{cancel_by.title()}",
            "order_status": "CANCELLED",
            "package_status": "CANCELLED",
            "event_notes": f"Order cancelled by {cancel_by}. Refund processed: ${refund_amount:.2f}" if refund_amount else f"Order cancelled by {cancel_by}",
            "event_metadata": {
                "cancellation_reason": reason,
                "refund_amount": refund_amount,
                "refund_percentage": refund_percentage,
                "cancelled_by": cancel_by,
                "customer_id": order.customer_id,
                "business_id": order.business_id,
                "region_id": order.region_id,
                "driver_id": order.driver_id
            }
        }
        
        # Add to order package log
        if not order.package_log:
            order.package_log = []
        order.package_log.append(cancellation_log)
        order_module_db.update_order_package(order_package_id, order)

        # Prepare notification message
        notification = {
            "message_type": "order_update",
            "data": {
                "order_package_id": order_package_id,
                "package_status": "CANCELLED",
                "cancellation_reason": reason,
                "cancelled_by": cancel_by,
                "refund_amount": refund_amount,
                "refund_percentage": refund_percentage,
                "customer_id": order.customer_id,
                "business_id": order.business_id,
                "region_id": order.region_id,
                "driver_id": order.driver_id
            }
        }

        business_id = order.business_id
        region_id = order.region_id
        driver_id = order.driver_id
        customer_id = order.customer_id
        
        # Publish update through Redis to restaurant dashboard (singular channel)
        await redis_client.publish(f"restaurant:{business_id}:order_update", json.dumps(notification))
        # Publish update through Redis to control center dashboard (singular channel)
        await redis_client.publish(f"{region_id}:order_update", json.dumps(notification))
        # Publish update through Redis to driver dashboard (consistent channel naming)
        if driver_id:
            await redis_client.publish(f"driver_notifications:{driver_id}", json.dumps(notification))
        # Publish update through Redis to customer dashboard
        print(f"Publishing to order_tracking:{order_package_id} - {notification}")
        await redis_client.publish(f"order_tracking:{order_package_id}", json.dumps(notification))

        return {
            "message": "Order cancelled successfully",
            "refund_amount": refund_amount,
            "refund_percentage": refund_percentage
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error cancelling order: {str(e)}"
        )


@app.post("/controller/order/{order_package_id}/cancel")
async def cancel_order(
    order_package_id: str,
    request: Request
):
    """
    Cancel an order.
    """
    try:
        data = await request.json()
        reason = data.get("reason", "Controller cancelled order")
        
        # Get the order
        print("order_package_id==>", order_package_id)
        order_package = order_module_db.get_order_package_object(order_package_id)  
        
        if not order_package:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found"
            )
        
        if order_package.package_status == "CANCELLED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order already cancelled"
            )
        if order_package.package_status == "DELIVERED":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Order already delivered"
            )
        # Update order status
        # No need to modify the order object here as cancel_package will handle it
        
        success = order_module_db.cancel_package(order_package_id, reason)
        if not success:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to cancel order"
            )
        
        # Log the order cancellation
        order_module_db.log_package_cancelled(order_package_id, reason, order_package.region_id, "controller", "controller")
            
        return {"message": "Order cancelled successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error cancelling order: {str(e)}"
        )

@app.post('/create_test_region')
async def create_test_region():
    try:
        # Create a test region for Flushing
        region_data = {
            "name": "Flushing_11354_A",
            "region_id": "Flushing_11354_A",
            "controller": "Flushing Controller",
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
        region = RegionModel(**region_data)
        region_id = region_db.create_region(region)
        return {"message": "Test region created successfully", "region_id": region_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

async def handle_new_order_response(data: dict, websocket: WebSocket):
    """Handle new order notifications and order responses after driver accept or reject the order"""
    region_id = data.get("region_id")
    driver_id = data.get("driver_id")
    business_id = data.get("business_id")
    order_package_id = data.get("order_package_id")
    response = data.get("response")  # 'accept' or 'reject' for responses

    if not region_id or not driver_id or not order_package_id:
        await websocket.send_text(json.dumps({"error": "Missing required fields"}))
        return

    # this is the driver in response to a new order, accept or reject the order, should 
    # notify the control center and restaurant, and update the order status and driver status if accepted
    if response:
        if response == "accept":
            # Update order status to accepted
            await redis_client.hset(
                f"order:{region_id}:{order_package_id}",
                mapping={
                    "status": "accepted",
                    "driver_id": driver_id,
                    "accepted_at": datetime.utcnow().isoformat()
                }
            )
            
            # Update driver status to on_pickup
            await redis_client.hset(
                f"driver:{region_id}:{driver_id}",
                mapping={
                    "status": "on_pickup",
                    "current_order": order_package_id
                }
            )

            # Notify control center
            await redis_client.publish(
                f"{region_id}:order_update",
                json.dumps({
                    "type": "order_accepted",
                    "data": {
                        "order_package_id": order_package_id,
                        "driver_id": driver_id,
                        "region_id": region_id
                    }
                })
            )

            # update order status to 'DRIVER_ASSIGNED' and send to the restaurant order_update channel
            await redis_client.publish(
                f"restaurant:{business_id}:order_update",
                json.dumps({
                    "message_type": "order_update",
                    "data": {
                        "order_package_id": order_package_id,
                        "package_status": "ASSIGNED",
                        "order_status": "DRIVER_ASSIGNED"
                    }
                })
            )

            # Send confirmation to driver
            await websocket.send_text(json.dumps({
                "type": "order_accepted",
                "data": {
                    "order_package_id": order_package_id,
                    "message": "Order accepted successfully"
                }
            }))

        elif response == "reject":
            # should reassign the order to the next driver
            # Update order status to rejected
            await redis_client.hset(
                f"order:{region_id}:{order_package_id}",
                mapping={
                    "status": "rejected",
                    "rejected_by": driver_id,
                    "rejected_at": datetime.utcnow().isoformat()
                }
            )

            # Notify control center
            await redis_client.publish(
                f"{region_id}:order_update",
                json.dumps({
                    "type": "order_rejected",
                    "data": {
                        "order_package_id": order_package_id,
                        "driver_id": driver_id,
                        "region_id": region_id
                    }
                })
            )

            # Send confirmation to driver
            await websocket.send_text(json.dumps({
                "type": "order_rejected",
                "data": {
                    "order_package_id": order_package_id,
                    "message": "Order rejected successfully"
                }
            }))

# Restaurant Connection Endpoints
@app.get("/restaurant/info/{business_id}")
async def get_restaurant_info(business_id: str):
    """Get restaurant information including business details and menu"""
    try:
        # Get restaurant info from database
        business_info = menu_model.get_business_info_by_business_id(business_id)
        if not business_info:
            raise HTTPException(status_code=404, detail="Restaurant not found")
        # business_info is a dictionary, return it directly
        return business_info
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/restaurant/orders/{business_id}")
async def get_restaurant_orders(business_id: str):
    """Get all current orders for a business."""
    try:
        # Get today's start and end time
        today = datetime.now()
        start_date = datetime(today.year, today.month, today.day, 0, 0, 0)
        end_date = datetime(today.year, today.month, today.day, 23, 59, 59)
        
        # Get orders from database
        orders = order_module_db.get_packages_by_business(
            business_id=business_id,
            start_date=start_date - timedelta(days=2),
            end_date=end_date
        )
        print("number of orders==>", len(orders))
        # Convert to list of dictionaries
        return [order.model_dump() for order in orders]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
# define active_restaurants as a global variable
active_restaurants = {}

# WebSocket endpoint for restaurant connection
@app.websocket("/ws/restaurant/{business_id}")
async def restaurant_websocket(websocket: WebSocket, business_id: str):
    """WebSocket endpoint for restaurant dashboard"""
    print(f"Restaurant WebSocket connection attempt for business_id: {business_id}")
    await websocket.accept()
    # Subscribe to Redis channels for this restaurant and region
    print(f"Restaurant {business_id} connected")
    pubsub = redis_client.pubsub()
    await pubsub.subscribe(f"restaurant:{business_id}:orders")
    await pubsub.subscribe(f"restaurant:{business_id}:drivers")
    await pubsub.subscribe(f"restaurant:{business_id}:order_update")
    print(f"Subscribed to channels for restaurant {business_id}")
    print("subscribed to channels==>", f"restaurant:{business_id}:orders", f"restaurant:{business_id}:drivers")
    
    try:
        # Get restaurant info to determine region
        restaurant = menu_model.get_business_info_by_business_id(business_id)
        print("restaurant business info==>", restaurant)
        if not restaurant:
            await websocket.close(code=4004, reason="Restaurant not found")
            return
            
        # Handle nested business_info structure
        business_info = restaurant.get("business_info", restaurant)
        
        region_id = business_info.get("region_id")
        # if region_id is not available, get the region_id from the region_db with its geo location
        if not region_id:
            geoPosition = business_info.get("geo_position")
            if geoPosition and geoPosition.get("lng") and geoPosition.get("lat"):
                region_id = region_db.find_region_by_geo_location(geoPosition.get("lng"), geoPosition.get("lat"))
                if region_id:
                    region_id = region_id.region_id
                print("region_id==>", region_id)
                # update business_info with region_id in the database
                business_info["region_id"] = region_id
                menu_model.update_business_info(business_id, business_info)
            else:
                print("Warning: No geo_position available for region lookup")
                region_id = "default_region"  # Fallback region
        
        print(f"Restaurant {business_id} WebSocket loop starting...")
        while True:
            # Check for Redis messages
            message = await pubsub.get_message(ignore_subscribe_messages=True)
            if message:
                print("Raw Redis message received:")
                channel = message["channel"].decode('utf-8')
                data = message["data"].decode('utf-8')
                print("received data from channel in handle redis messages==>", channel)
                print("Parsed message data:", json.loads(data))
                
                try:
                    message_data = json.loads(data)
                    message_type = message_data.get("message_type", "unknown")
                    
                    if channel == f"restaurant:{business_id}:orders":
                        print(f"Received order update for restaurant {business_id}")
                        # Handle order updates, usually new order notification
                        await websocket.send_json({
                            "message_type": "new_order",
                            "data": message_data.get("data", {})
                        })
                        print(f"Sent new_order message to restaurant {business_id} WebSocket")
                    elif channel == f"restaurant:{business_id}:drivers":    
                        print(f"Received driver update for restaurant {business_id}")
                        # Handle driver updates
                        await websocket.send_json({
                            "message_type": "driver_update",
                            "data": message_data.get("data", {})
                        })
                    elif channel == f"restaurant:{business_id}:order_update":
                        print(f"Received region order update for {business_id}")
                        # Handle region-wide order updates
                        await websocket.send_json({
                            "message_type": "order_update",
                            "data": message_data.get("data", {})
                        })
                except json.JSONDecodeError as e:
                    print(f"Error decoding message: {e}")
                    continue
                except Exception as e:
                    print(f"Error processing message: {e}")
                    continue
            
            # Check for WebSocket messages with timeout
            try:
                message = await asyncio.wait_for(websocket.receive_text(), timeout=0.1)
                print("received message from restaurant dashboard==>", message)
                message_data = json.loads(message)
                message_type = message_data.get("message_type", "unknown")
                print("message_type==>", message_type)
                if message_type == 'order_update':
                    await handle_order_update_response(message_data, region_id)
                    
            except asyncio.TimeoutError:
                # No WebSocket message, continue to check Redis
                continue
            except WebSocketDisconnect:
                print(f"Restaurant {business_id} disconnected")
                break
            except Exception as e:
                print(f"Error processing WebSocket message: {e}")
                continue
                
    except WebSocketDisconnect:
        print(f"Restaurant {business_id} disconnected")
    except Exception as e:
        print(f"Error in restaurant websocket: {e}")
        try:
            await websocket.close(code=1011, reason=str(e))
        except:
            pass
    finally:
        # Clean up pubsub connection
        try:
            await pubsub.unsubscribe(f"restaurant:{business_id}:orders")
            await pubsub.unsubscribe(f"restaurant:{business_id}:drivers")
            await pubsub.unsubscribe(f"restaurant:{business_id}:order_update")
            await pubsub.close()
        except Exception as e:
            print(f"Error cleaning up pubsub: {e}")

async def handle_order_update_response(message_data: dict, region_id: str):
    """Handle order update response from restaurant dashboard"""
    # update order status such as order received, ready time set, order ready for pickup, order picked up, order cancelled
    # message_data format: {
    #     "order_package_id": str,
    #     "order_status": str,  # Changed from "status" to "order_status"
    #     "timestamp": str
    #     "source": restaurant with business_id,
    #     "business_id": str,
    #     "event": str, # order_received, ready_time_set, order_ready_for_pickup, order_picked_up, order_cancelled
    # }
    # Do two things: 1. update order status in database, 2. notify relevant parties
    # 1. update order status in database
    print("message_data==>", message_data)
    data = message_data.get("data")
    order_package_id = data.get("order_package_id")
    business_id = data.get("business_id")
    event = data.get("event", "unknown")
    order_status = data.get("order_status")
    
    # Get restaurant info for logging
    restaurant_info = menu_model.get_business_info_by_business_id(business_id) if business_id else None
    restaurant_name = restaurant_info.get("business_info", {}).get("name", "Unknown Restaurant") if restaurant_info else "Unknown Restaurant"
    
    # Update restaurant order processing status
    success = order_module_db.update_order_status(order_package_id, order_status)  # Changed from "status" to "order_status"
    if not success:
        print(f"Failed to update order status for {order_package_id}")
        return
    
    # Log the restaurant order status update
    try:
        # Map event types to appropriate order status values
        event_status_mapping = {
            "order_received": "ORDER_RECEIVED",
            "order_accepted": "ACCEPTED",
            "ready_time_set": "IN_PROCESSING", 
            "order_ready_for_pickup": "READY",
            "order_picked_up": "COMPLETED",
            "order_cancelled": "CANCELLED",
            "order_status_update": order_status  # Use the actual status for generic updates
        }
        
        mapped_order_status = event_status_mapping.get(event, order_status)
        
        # Create log entry for restaurant update
        log_entry = OrderPackageLogEntry(
            event_source="RESTAURANT",
            event_source_id=business_id,
            event_source_name=restaurant_name,
            order_status=mapped_order_status,
            package_status=order_status,  # Keep original package status
            event_notes=f"Restaurant updated order status: {order_status} - {event}",
            event_metadata={
                "restaurant_event": event,
                "original_order_status": order_status,
                "timestamp": message_data.get("timestamp"),
                "source": "restaurant_dashboard"
            }
        )
        
        # Add the log entry to the order package
        order_module_db.add_package_log_entry(order_package_id, log_entry)
        print(f"Logged restaurant update for order {order_package_id}: {event} -> {order_status}")
        
    except Exception as e:
        print(f"Error logging restaurant update: {e}")
    
    # 2. notify relevant parties, controller dashboard and customer tracking dashboard
    # publish to controller dashboard
    await redis_client.publish(f"{region_id}:order_update", json.dumps(message_data))
    # publish to customer tracking dashboard
    print(f"Publishing to order_tracking:{order_package_id} - {message_data}")
    await redis_client.publish(f"order_tracking:{order_package_id}", json.dumps(message_data))
    # if driver is assigned, notify driver by publish to driver dashboard
    if message_data.get("driver_id"):
        driver_id = message_data.get("driver_id") 
        await redis_client.publish(f"driver_notifications:{driver_id}", json.dumps(message_data))

@app.post("/restaurant/order_details/{order_package_id}")
async def get_order_details(order_package_id: str):
    """Get order details for a given order_package_id"""
    order = order_module_db.get_order_package(order_package_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@app.get("/order/{order_package_id}/delivery_log")
async def get_delivery_log(order_package_id: str):
    """Get delivery log for a specific order package"""
    try:
        delivery_log = order_module_db.get_package_delivery_log(order_package_id)
        return {"delivery_log": [log.model_dump() for log in delivery_log]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/restaurant/order/{order_package_id}/preparation_time")
async def set_order_preparation_time(order_package_id: str, preparation_time: dict):
    """
    Set the preparation time for an order and schedule driver pickup
    preparation_time format: {
        "minutes": int,  # 15, 20, or 25 minutes
        "estimated_ready_time": datetime
    }
    """
    try:
        # Update order status and preparation time
        order = await order_module_db.get_order_package(order_package_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
            
        # Calculate estimated ready time
        ready_time = datetime.now() + timedelta(minutes=preparation_time["minutes"])
        
        # Update order status
        success = order_module_db.update_order_status(order_package_id, "IN_PROCESSING")
        if not success:
            raise HTTPException(status_code=500, detail="Failed to update order status")
        
        # Update additional fields
        await order_module_db.update_order_package(order_package_id, {
            "estimated_ready_time": ready_time,
            "preparation_time_minutes": preparation_time["minutes"]
        })
        
        # Schedule driver pickup
        pickup_time = ready_time - timedelta(minutes=5)  # Driver arrives 5 minutes before ready time
        
        # Publish to region channel for driver assignment
        await redis_client.publish(
            f"region:{order.region_id}:delivery_requests",
            json.dumps({
                "type": "scheduled_pickup",
                "data": {
                    "order_package_id": order_package_id,
                    "pickup_time": pickup_time.isoformat(),
                    "business_id": order.business_id,
                    "pickup_location": order.pickup_location
                }
            })
        )
        
        return {"status": "success", "estimated_ready_time": ready_time.isoformat()}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/driver/current_order/{driver_id}")
async def get_driver_current_order(driver_id: str):
    """
    Get all active orders assigned to a driver and previous delivered orders.
    This endpoint is used when the driver dashboard WebSocket connection is lost
    and needs to refresh the order data.
    """
    try:
        # Get all active orders for this driver from database
        # Active orders are those that are ASSIGNED, PICKED_UP, or ON_DELIVERY
        active_statuses = ["ASSIGNED", "PICKED_UP", "ON_DELIVERY"]
        active_orders = []
        
        for status in active_statuses:
            orders = order_module_db.get_driver_packages(
                driver_id=driver_id,
                status=status
            )
            active_orders.extend(orders)
        
        # Convert to list of dictionaries
        active_orders_list = []
        current_order = None  # For backward compatibility
        
        for order in active_orders:
            order_dict = order.model_dump()
            active_orders_list.append(order_dict)
            
            # Set the first active order as current_order for backward compatibility
            if current_order is None:
                current_order = order_dict
        
        # Get previous delivered orders for this driver
        # Get orders from the last 7 days that were delivered by this driver
        end_date = datetime.now()
        start_date = end_date - timedelta(days=7)
        
        delivered_orders = order_module_db.get_driver_packages(
            driver_id=driver_id,
            status="DELIVERED"
        )
        
        # Filter by date range and convert to list of dictionaries
        delivered_orders_list = []
        for order in delivered_orders:
            # Check if order is within the date range
            if start_date <= order.created_at <= end_date:
                order_dict = order.model_dump()
                # Skip active orders from the delivered list
                active_order_ids = [o["order_package_id"] for o in active_orders_list]
                if order_dict.get("order_package_id") not in active_order_ids:
                    delivered_orders_list.append(order_dict)
        
        return {
            "message": "Driver orders retrieved successfully",
            "current_order": current_order,  # First active order for backward compatibility
            "active_orders": active_orders_list,  # All active orders
            "delivered_orders": delivered_orders_list
        }
    except Exception as e:
        print(f"Error getting driver orders: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error retrieving driver orders: {str(e)}"
        )

@app.post("/driver/current_order/{driver_id}")
async def store_driver_current_order(driver_id: str, request: Request):
    """
    Store an active order assigned to a driver in Redis.
    This endpoint is used when a driver accepts an order.
    """
    try:
        data = await request.json()
        order_package_id = data.get("order_package_id")
        region_id = data.get("region_id")
        
        if not order_package_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing order_package_id"
            )
        
        # Store the active order in Redis using the correct key structure
        if region_id:
            # Add to active orders set
            active_orders_key = f"driver:{region_id}:{driver_id}:active_orders"
            await redis_client.sadd(active_orders_key, order_package_id)
            
            # Set expiration time of 90 minutes (5400 seconds) for the active orders key
            await redis_client.expire(active_orders_key, 5400)
            
            # Maintain backward compatibility with current_order field
            driver_key = f"driver:{region_id}:{driver_id}"
            await redis_client.hset(driver_key, "current_order", order_package_id)
        else:
            # Fallback to old key structure for backward compatibility
            driver_key = f"driver:{driver_id}"
            await redis_client.hset(driver_key, "current_order", order_package_id)
        
        return {"message": "Active order stored successfully", "order_package_id": order_package_id}
    except Exception as e:
        print(f"Error storing driver current order: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error storing current order: {str(e)}"
        )

@app.delete("/driver/current_order/{driver_id}")
async def clear_driver_current_order(driver_id: str, request: Request = None):
    """
    Clear an active order assigned to a driver from Redis.
    This endpoint is used when a driver rejects or delivers an order.
    """
    print(f"===> clear_driver_current_order: {driver_id}")
    print(f"===> request: {request}")
    try:
        order_package_id = None
        if request:
            try:
                data = await request.json()
                order_package_id = data.get("order_package_id")
                print(f"===> order_package_id: {order_package_id}")
            except:
                pass  # No JSON body provided
        
        # Try to clear from both key structures for safety
        # First, try the old key structure
        print(f"===> clear_driver_current_order: {driver_id}")
        await redis_client.hdel(f"driver:{driver_id}", "current_order")
        
        # Then try region-specific keys
        pattern = f"driver:*:{driver_id}"
        print(f"===> pattern: {pattern}")
        keys = await redis_client.keys(pattern)
        
        for key in keys:
            if order_package_id:
                # Remove specific order from active orders set
                active_orders_key = f"{key}:active_orders"
                print(f"===> active_orders_key: {active_orders_key}")
                
                # The key might be a byte string from Redis, need to decode it
                decoded_key = key.decode('utf-8') if isinstance(key, bytes) else key
                active_orders_key = f"{decoded_key}:active_orders"
                print(f"===> fixed active_orders_key: {active_orders_key}")
                
                await redis_client.srem(active_orders_key, order_package_id)
                
                # Update current_order field to next available order
                print(f"===> update current_order to next available order")
                remaining_orders = await redis_client.smembers(active_orders_key)
                print(f"===> remaining_orders: {remaining_orders}")
                if remaining_orders:
                    # Set current_order to the first remaining order
                    next_order = list(remaining_orders)[0]
                    if isinstance(next_order, bytes):
                        next_order = next_order.decode('utf-8')
                    await redis_client.hset(decoded_key, "current_order", next_order)
                else:
                    # No more orders, clear current_order
                    await redis_client.hdel(decoded_key, "current_order")
            else:
                # Clear all orders if no specific order provided
                # The key might be a byte string from Redis, need to decode it
                decoded_key = key.decode('utf-8') if isinstance(key, bytes) else key
                await redis_client.hdel(decoded_key, "current_order")
                
                # Delete the active orders set
                active_orders_key = f"{decoded_key}:active_orders"
                print(f"===> deleting active_orders_key: {active_orders_key}")
                await redis_client.delete(active_orders_key)
        
        return {"message": "Active order cleared successfully"}
    except Exception as e:
        print(f"Error clearing driver current order: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error clearing current order: {str(e)}"
        )


# ============================================================================
# SIMPLE ACCOUNTING ENDPOINTS
# ============================================================================

# Revenue Split Calculation Endpoint
@app.post("/accounting/calculate-revenue-split")
async def calculate_revenue_split(request: Request):
    """Calculate revenue split for an order"""
    try:
        data = await request.json()
        order_amount = data.get("order_amount", 0.0)
        delivery_fee = data.get("delivery_fee", 0.0)
        platform_commission_rate = data.get("platform_commission_rate", 0.15)
        driver_fee_rate = data.get("driver_fee_rate", 0.20)
        
        revenue_split = order_module_db.calculate_revenue_split(
            order_amount, delivery_fee, platform_commission_rate, driver_fee_rate
        )
        
        return revenue_split
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Driver Accounting Endpoints
@app.get("/driver/{driver_id}/accounting/daily")
async def get_driver_daily_report(driver_id: str, date: str):
    """Get driver daily summary"""
    try:
        report_date = datetime.fromisoformat(date)
        summary = order_module_db.get_driver_summary(driver_id, report_date)
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Restaurant Accounting Endpoints
@app.get("/restaurant/{business_id}/accounting/daily")
async def get_restaurant_daily_report(business_id: str, date: str):
    """Get restaurant daily summary"""
    try:
        report_date = datetime.fromisoformat(date)
        summary = order_module_db.get_restaurant_summary(business_id, report_date)
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Control Panel Accounting Endpoints
@app.get("/control/{region_id}/accounting/daily")
async def get_region_daily_report(region_id: str, date: str):
    """Get region daily summary"""
    try:
        report_date = datetime.fromisoformat(date)
        summary = order_module_db.get_region_summary(region_id, report_date)
        return summary
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# CRM API Endpoints
from .models import Customer

# Pydantic models for CRM requests
class CustomerCreateRequest(BaseModel):
    name: str
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[Dict] = None
    geo_location: Optional[Dict] = None  # {"lat": float, "lng": float}
    region_id: Optional[str] = None

class CustomerUpdateRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[Dict] = None
    geo_location: Optional[Dict] = None  # {"lat": float, "lng": float}
    region_id: Optional[str] = None

class OrderHistoryEntry(BaseModel):
    order_id: str
    business_id: str
    order_date: datetime
    total: float
    status: str

class SurveyResponseRequest(BaseModel):
    order_id: str
    rating: float
    comment: Optional[str] = None
    survey_type: str = "general"  # driver, restaurant, overall

@app.post("/crm/customer/create")
async def create_customer(request: CustomerCreateRequest):
    """Create a new customer record"""
    try:
        # Check if customer already exists by email or phone
        existing_customer = None
        if request.email:
            existing_customer = customer_module.get_customer_by_email(request.email)
        if not existing_customer and request.phone:
            existing_customer = customer_module.get_customer_by_phone(request.phone)
        
        if existing_customer:
            return {"success": False, "message": "Customer already exists", "customer_id": existing_customer["customer_id"]}
        
        customer_data = request.dict()
        
        # Convert geo_location dict to GeoLocation format if provided
        if customer_data.get("geo_location"):
            geo_data = customer_data["geo_location"]
            customer_data["geo_location"] = {
                "type": "Point",
                "coordinates": [geo_data["lng"], geo_data["lat"]]
            }
        
        customer_id = customer_module.create_customer(customer_data)
        
        return {"success": True, "customer_id": customer_id, "message": "Customer created successfully"}
    except Exception as e:
        return {"success": False, "message": f"Error creating customer: {str(e)}"}

@app.get("/crm/customer/{customer_id}")
async def get_customer(customer_id: str):
    """Get customer information by ID"""
    try:
        customer = customer_module.get_customer_by_id(customer_id)
        if not customer:
            return None
            
        # Convert ObjectId to string in customer data
        customer_dict = {}
        for key, value in customer.items():
            if key == '_id':
                customer_dict[key] = str(value)
            else:
                customer_dict[key] = value
                
        return customer_dict
    except Exception as e:
        return None
@app.get("/crm/customer/phone/{phone}")
async def get_customer_by_phone(phone: str):
    """Get customer information by phone"""
    try:
        customer = customer_module.get_customer_by_phone(phone)
        if not customer:
            return None
            
        # Convert ObjectId to string in customer data
        customer_dict = {}
        for key, value in customer.items():
            if key == '_id':
                customer_dict[key] = str(value)
            else:
                customer_dict[key] = value
                
        return customer_dict
    except Exception as e:
        return None
@app.get("/crm/customer/email/{email}")
async def get_customer_by_email(email: str):
    """Get customer information by email"""
    try:
        customer = customer_module.get_customer_by_email(email)
        if not customer:
            return None
            
        # Convert ObjectId to string in customer data
        customer_dict = {}
        for key, value in customer.items():
            if key == '_id':
                customer_dict[key] = str(value)
            else:
                customer_dict[key] = value
                
        return customer_dict
    except Exception as e:
        return None

@app.get("/crm/customer/phone/{phone}")
async def get_customer_by_phone(phone: str):
    """Get customer information by phone"""
    try:
        customer = customer_module.get_customer_by_phone(phone)
        if not customer:
            return None
            
        # Convert ObjectId to string in customer data
        customer_dict = {}
        for key, value in customer.items():
            if key == '_id':
                customer_dict[key] = str(value)
            else:
                customer_dict[key] = value
                
        return customer_dict
    except Exception as e:
        return None

@app.put("/crm/customer/{customer_id}")
async def update_customer(customer_id: str, request: CustomerUpdateRequest):
    """Update customer information"""
    try:
        update_data = {k: v for k, v in request.dict().items() if v is not None}
        
        # Convert geo_location dict to GeoLocation format if provided
        if update_data.get("geo_location"):
            geo_data = update_data["geo_location"]
            update_data["geo_location"] = {
                "type": "Point",
                "coordinates": [geo_data["lng"], geo_data["lat"]]
            }
        
        success = customer_module.update_customer(customer_id, update_data)
        
        if success:
            return {"success": True, "message": "Customer updated successfully"}
        else:
            return {"success": False, "message": "Customer not found or no changes made"}
    except Exception as e:
        return {"success": False, "message": f"Error updating customer: {str(e)}"}

@app.post("/crm/customer/{customer_id}/order")
async def add_customer_order(customer_id: str, order_package: OrderPackage):
    """Add an order to customer's order history"""
    try:
        # create order entry from order_data
        order_entry = {
            "order_package_id": order_package.order_package_id,
            "business_id": order_package.business_id,
            "order_date": datetime.now(),
            "total": order_package.order_total,
            "status": "completed",
            "package_status": order_package.package_status
        }
        
        success = customer_module.add_order_to_history(customer_id, order_entry)
        
        if success:
            return {"success": True, "message": "Order added to customer history"}
        else:
            return {"success": False, "message": "Customer not found"}
    except Exception as e:
        return {"success": False, "message": f"Error adding order to history: {str(e)}"}

@app.put("/crm/customer/{customer_id}/order/{order_package_id}/status")
async def update_customer_order_status(customer_id: str, order_package_id: str, package_status: str):
    """Update the package_status of an order in customer's order history"""
    try:
        success = customer_module.update_order_package_status(customer_id, order_package_id, package_status)
        
        if success:
            return {"success": True, "message": "Order package status updated successfully"}
        else:
            return {"success": False, "message": "Customer or order not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating order package status: {str(e)}"}


@app.post("/crm/customer/{customer_id}/survey")
async def add_customer_survey(customer_id: str, request: SurveyResponseRequest):
    """Add a survey response to customer's record"""
    try:
        survey_data = request.dict()
        success = customer_module.add_survey_response(customer_id, survey_data)
        
        if success:
            return {"success": True, "message": "Survey response added successfully"}
        else:
            return {"success": False, "message": "Customer not found"}
    except Exception as e:
        return {"success": False, "message": f"Error adding survey response: {str(e)}"}

@app.get("/crm/customer/{customer_id}/orders")
async def get_customer_orders(customer_id: str, limit: int = 50):
    """Get customer's order history"""
    try:
        orders = customer_module.get_customer_order_history(customer_id, limit)
        print("<====customer orders retrieved from database:===> ", orders)
        
        # Convert orders to JSON-serializable format
        serializable_orders = []
        for order in orders:
            # Convert ObjectId to string if it exists
            if "_id" in order:
                order["_id"] = str(order["_id"])
            
            # Convert datetime objects to ISO format strings
            if "order_date" in order and order["order_date"]:
                if hasattr(order["order_date"], "isoformat"):
                    order["order_date"] = order["order_date"].isoformat()
                elif isinstance(order["order_date"], str):
                    # Already a string, keep as is
                    pass
                else:
                    # Convert to string if it's some other datetime-like object
                    order["order_date"] = str(order["order_date"])            
            
            serializable_orders.append(order)
        
        print("<====serializable orders:===> ", serializable_orders)
        return serializable_orders
    except Exception as e:
        print(f"Error in get_customer_orders: {e}")
        return []

@app.get("/crm/customer/{customer_id}/surveys")
async def get_customer_surveys(customer_id: str, survey_type: Optional[str] = None):
    """Get customer's survey responses"""
    try:
        surveys = customer_module.get_customer_survey_responses(customer_id, survey_type)
        return {"success": True, "surveys": surveys}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving survey responses: {str(e)}"}

@app.get("/crm/customers/top")
async def get_top_customers(limit: int = 10, sort_by: str = "total_spent"):
    """Get top customers by spending or order count"""
    try:
        customers = customer_module.get_top_customers(limit, sort_by)
        return {"success": True, "customers": customers}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving top customers: {str(e)}"}

@app.get("/crm/business/{business_id}/customers")
async def get_business_customers(business_id: str, limit: int = 100):
    """Get customers who have ordered from a specific business"""
    try:
        customers = customer_module.get_customers_by_business(business_id, limit)
        return {"success": True, "customers": customers}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving business customers: {str(e)}"}

@app.get("/crm/customers/stats")
async def get_customer_stats():
    """Get overall customer statistics"""
    try:
        stats = customer_module.get_customer_summary_stats()
        return {"success": True, "stats": stats}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving customer stats: {str(e)}"}

@app.get("/crm/customers/search")
async def search_customers(search_term: str, limit: int = 50):
    """Search customers by name, email, or phone"""
    try:
        customers = customer_module.search_customers(search_term, limit)
        return {"success": True, "customers": customers}
    except Exception as e:
        return {"success": False, "message": f"Error searching customers: {str(e)}"}

@app.delete("/crm/customer/{customer_id}")
async def delete_customer(customer_id: str):
    """Delete a customer record"""
    try:
        success = customer_module.delete_customer(customer_id)
        
        if success:
            return {"success": True, "message": "Customer deleted successfully"}
        else:
            return {"success": False, "message": "Customer not found"}
    except Exception as e:
        return {"success": False, "message": f"Error deleting customer: {str(e)}"}

# Region-based CRM endpoints
@app.get("/crm/region/{region_id}/customers")
async def get_region_customers(region_id: str, limit: int = 100):
    """Get customers who primarily order from a specific region"""
    try:
        customers = customer_module.get_customers_by_region(region_id, limit)
        return {"success": True, "customers": customers}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving region customers: {str(e)}"}

@app.get("/crm/region/{region_id}/customers/stats")
async def get_region_customer_stats(region_id: str):
    """Get customer statistics for a specific region"""
    try:
        stats = customer_module.get_region_customer_stats(region_id)
        return {"success": True, "stats": stats}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving region customer stats: {str(e)}"}

@app.get("/crm/region/{region_id}/customers/top")
async def get_region_top_customers(region_id: str, limit: int = 10, sort_by: str = "total_spent"):
    """Get top customers in a specific region"""
    try:
        customers = customer_module.get_top_customers_by_region(region_id, limit, sort_by)
        return {"success": True, "customers": customers}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving region top customers: {str(e)}"}

@app.get("/crm/customers/nearby")
async def get_nearby_customers(lat: float, lng: float, max_distance: float = 5000):
    """Get customers within a certain distance from a location"""
    try:
        customers = customer_module.get_customers_by_geo_location(lat, lng, max_distance)
        return {"success": True, "customers": customers}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving nearby customers: {str(e)}"}

@app.put("/crm/customer/{customer_id}/region")
async def update_customer_region(customer_id: str, region_id: str):
    """Update customer's region assignment"""
    try:
        success = customer_module.update_customer_region(customer_id, region_id)
        if success:
            return {"success": True, "message": "Customer region updated successfully"}
        else:
            return {"success": False, "message": "Customer not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating customer region: {str(e)}"}

@app.put("/crm/customer/{customer_id}/location")
async def update_customer_location(customer_id: str, lat: float, lng: float):
    """Update customer's geo-location"""
    try:
        success = customer_module.update_customer_geo_location(customer_id, lat, lng)
        if success:
            return {"success": True, "message": "Customer location updated successfully"}
        else:
            return {"success": False, "message": "Customer not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating customer location: {str(e)}"}

# CRM Dashboard Route
@app.get("/crm/dashboard")
async def crm_dashboard(request: Request):
    """Serve the CRM customer dashboard"""
    return crm_templates.TemplateResponse("customer-dashboard.html", {"request": request})

@app.get("/crm/customer-dashboard.html")
async def crm_dashboard_html(request: Request):
    """Serve the CRM customer dashboard HTML file directly"""
    return crm_templates.TemplateResponse("customer-dashboard.html", {"request": request})

@app.post("/crm/driver/{driver_id}/update")
async def update_driver(driver_id: str, request: Request):
    """Update driver information"""
    try:
        data = await request.json()
        print("Updating driver:", data)
        
        # Update the driver information
        success = driver_module.update_driver_crm(driver_id, data)
        
        if success:
            # Get the updated driver data to return
            updated_driver = driver_module.get_driver_by_id(driver_id)
            if updated_driver:
                return {"success": True, "driver": updated_driver}
            else:
                return {"success": True, "message": "Driver updated but could not retrieve updated data"}
        else:
            return {"success": False, "message": "Failed to update driver information"}
    except Exception as e:
        print(f"Error updating driver: {e}")
        return {"success": False, "message": f"Error updating driver: {str(e)}"}

# Driver CRM API endpoints
@app.get("/crm/driver/{driver_id}")
async def get_driver(driver_id: str):
    """Get driver details"""
    try:
        driver = driver_module.get_driver_by_id(driver_id)
        if driver:
            # Convert Driver model to dict for JSON serialization
            driver_dict = driver.model_dump()
            return {"success": True, "driver": driver_dict}
        else:
            return {"success": False, "message": "Driver not found"}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving driver: {str(e)}"}

@app.get("/crm/driver/email/{email}")
async def get_driver_by_email(email: str):
    """Get driver by email"""
    try:
        driver = driver_module.get_driver_by_email(email)
        if driver:
            return {"success": True, "driver": driver}
        else:
            return {"success": False, "message": "Driver not found"}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving driver: {str(e)}"}

@app.get("/crm/driver/phone/{phone}")
async def get_driver_by_phone(phone: str):
    """Get driver by phone"""
    try:
        driver = driver_module.get_driver_by_phone(phone)
        if driver:
            return {"success": True, "driver": driver}
        else:
            return {"success": False, "message": "Driver not found"}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving driver: {str(e)}"}

@app.get("/crm/driver/{driver_id}/deliveries")
async def get_driver_deliveries(driver_id: str, limit: int = 50):
    """Get driver's delivery history"""
    try:
        deliveries = driver_module.get_driver_delivery_history(driver_id, limit)
        return {"success": True, "deliveries": deliveries}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving delivery history: {str(e)}"}

@app.get("/crm/driver/{driver_id}/earnings")
async def get_driver_earnings(driver_id: str, limit: int = 50):
    """Get driver's earnings history"""
    try:
        earnings = driver_module.get_driver_earnings_history(driver_id, limit)
        return {"success": True, "earnings": earnings}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving earnings history: {str(e)}"}

@app.get("/crm/drivers/top")
async def get_top_drivers(limit: int = 10, sort_by: str = "total_earnings"):
    """Get top drivers by earnings or delivery count"""
    try:
        drivers = driver_module.get_top_drivers(limit, sort_by)
        return {"success": True, "drivers": drivers}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving top drivers: {str(e)}"}

@app.get("/crm/region/{region_id}/drivers")
async def get_region_drivers(region_id: str, limit: int = 100):
    """Get drivers in a specific region"""
    try:
        drivers = driver_module.get_drivers_by_region_crm(region_id, limit)
        return {"success": True, "drivers": drivers}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving region drivers: {str(e)}"}

@app.get("/crm/drivers/stats")
async def get_driver_stats():
    """Get overall driver statistics"""
    try:
        stats = driver_module.get_driver_summary_stats()
        return {"success": True, "stats": stats}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving driver stats: {str(e)}"}

@app.get("/crm/drivers/search")
async def search_drivers(search_term: str, limit: int = 50):
    """Search drivers by name, email, or phone"""
    try:
        drivers = driver_module.search_drivers(search_term, limit)
        return {"success": True, "drivers": drivers}
    except Exception as e:
        return {"success": False, "message": f"Error searching drivers: {str(e)}"}

@app.put("/crm/driver/{driver_id}/toggle-status")
async def toggle_driver_status(driver_id: str):
    """Toggle driver active/inactive status"""
    try:
        success = driver_module.toggle_driver_status(driver_id)
        if success:
            return {"success": True, "message": "Driver status updated successfully"}
        else:
            return {"success": False, "message": "Driver not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating driver status: {str(e)}"}

@app.delete("/crm/driver/{driver_id}")
async def delete_driver(driver_id: str):
    """Delete a driver record"""
    try:
        success = driver_module.delete_driver(driver_id)
        
        if success:
            return {"success": True, "message": "Driver deleted successfully"}
        else:
            return {"success": False, "message": "Driver not found"}
    except Exception as e:
        return {"success": False, "message": f"Error deleting driver: {str(e)}"}

# Driver CRM Dashboard Routes
@app.get("/crm/driver-dashboard")
async def driver_crm_dashboard(request: Request):
    """Serve the CRM driver dashboard"""
    return crm_templates.TemplateResponse("driver-dashboard.html", {"request": request})

@app.get("/crm/driver-dashboard.html")
async def driver_crm_dashboard_html(request: Request):
    """Serve the CRM driver dashboard HTML file directly"""
    return crm_templates.TemplateResponse("driver-dashboard.html", {"request": request})

# Restaurant CRM API endpoints
@app.get("/crm/restaurant/{business_id}")
async def get_restaurant(business_id: str):
    """Get restaurant details"""
    try:
        restaurant = menu_model.get_restaurant_by_id(business_id)
        if restaurant:
            return {"success": True, "restaurant": restaurant}
        else:
            return {"success": False, "message": "Restaurant not found"}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving restaurant: {str(e)}"}

@app.get("/crm/restaurant/name/{name}")
async def get_restaurant_by_name(name: str):
    """Get restaurant by name"""
    try:
        restaurant = menu_model.get_restaurant_by_name(name)
        if restaurant:
            return {"success": True, "restaurant": restaurant}
        else:
            return {"success": False, "message": "Restaurant not found"}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving restaurant: {str(e)}"}

@app.get("/crm/restaurant/{business_id}/orders")
async def get_restaurant_orders(business_id: str):
    """Get restaurant's order history from OrderModule"""
    try:
        # Get orders from OrderModule
        orders = order_module_db.get_packages_by_business(business_id)
        order_list = []
        for order in orders:
            order_dict = order.model_dump()
            order_list.append(order_dict)
        return {"success": True, "orders": order_list}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving restaurant orders: {str(e)}"}

@app.get("/crm/restaurants/top")
async def get_top_restaurants(limit: int = 10, sort_by: str = "total_orders"):
    """Get top restaurants by orders or revenue"""
    try:
        restaurants = menu_model.get_top_restaurants(limit, sort_by)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving top restaurants: {str(e)}"}

@app.get("/crm/region/{region_id}/restaurants")
async def get_region_restaurants(region_id: str, limit: int = 100):
    """Get restaurants in a specific region"""
    try:
        restaurants = menu_model.get_restaurants_by_region(region_id, limit)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving region restaurants: {str(e)}"}

@app.get("/crm/restaurants/stats")
async def get_restaurant_stats():
    """Get overall restaurant statistics"""
    try:
        stats = menu_model.get_restaurant_summary_stats()
        return {"success": True, "stats": stats}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving restaurant stats: {str(e)}"}

@app.get("/crm/region/{region_id}/restaurants/stats")
async def get_restaurant_stats_by_region(region_id: str):
    """Get restaurant statistics for a specific region"""
    try:
        stats = menu_model.get_restaurant_summary_stats_by_region(region_id)
        return {"success": True, "stats": stats}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving restaurant stats: {str(e)}"}

@app.get("/crm/restaurants/search")
async def search_restaurants(search_term: str, limit: int = 50):
    """Search restaurants by name, food type, or address"""
    try:
        restaurants = menu_model.search_restaurants(search_term, limit)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error searching restaurants: {str(e)}"}

@app.get("/crm/restaurants/food-type/{food_type}")
async def get_restaurants_by_food_type(food_type: str, limit: int = 100):
    """Get restaurants by food type"""
    try:
        restaurants = menu_model.get_restaurants_by_food_type(food_type, limit)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving restaurants by food type: {str(e)}"}

@app.put("/crm/restaurant/{business_id}/toggle-status")
async def toggle_restaurant_status(business_id: str):
    """Toggle restaurant open/closed status"""
    try:
        success = menu_model.toggle_restaurant_status(business_id)
        if success:
            return {"success": True, "message": "Restaurant status updated successfully"}
        else:
            return {"success": False, "message": "Restaurant not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating restaurant status: {str(e)}"}

@app.get("/crm/restaurants/nearby")
async def get_nearby_restaurants(lat: float, lng: float, max_distance: float = 5000):
    """Get restaurants within a certain distance from a location"""
    try:
        restaurants = menu_model.get_restaurants_by_geo_location(lat, lng, max_distance)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving nearby restaurants: {str(e)}"}

@app.put("/crm/restaurant/{business_id}")
async def update_restaurant(business_id: str, update_data: Dict):
    """Update restaurant information"""
    try:
        success = menu_model.update_restaurant_crm(business_id, update_data)
        if success:
            return {"success": True, "message": "Restaurant updated successfully"}
        else:
            return {"success": False, "message": "Restaurant not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating restaurant: {str(e)}"}

# Restaurant CRM Dashboard Routes
@app.get("/crm/restaurant-dashboard")
async def restaurant_crm_dashboard(request: Request):
    """Serve the CRM restaurant dashboard"""
    return crm_templates.TemplateResponse("restaurant-dashboard.html", {"request": request})

@app.get("/crm/restaurant-dashboard.html")
async def restaurant_crm_dashboard_html(request: Request):
    """Serve the CRM restaurant dashboard HTML file directly"""
    return crm_templates.TemplateResponse("restaurant-dashboard.html", {"request": request})

# Additional CRM endpoints for restaurant dashboard
@app.get("/crm/region/{region_id}/restaurants/top")
async def get_region_top_restaurants(region_id: str, limit: int = 10, sort_by: str = "total_orders"):
    """Get top restaurants in a specific region"""
    try:
        restaurants = menu_model.get_top_restaurants_by_region(region_id, limit, sort_by)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error getting top restaurants for region {region_id}: {str(e)}"}

@app.get("/crm/region/{region_id}/restaurants/search")
async def search_region_restaurants(region_id: str, search_term: str = "", limit: int = 50):
    """Search restaurants in a specific region"""
    try:
        restaurants = menu_model.search_restaurants_by_region(region_id, search_term, limit)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error searching restaurants in region {region_id}: {str(e)}"}

@app.put("/crm/restaurant/{business_id}/region")
async def update_restaurant_region(business_id: str, region_id: str):
    """Update restaurant's region assignment"""
    try:
        success = menu_model.update_restaurant_region(business_id, region_id)
        if success:
            return {"success": True, "message": "Restaurant region updated successfully"}
        else:
            return {"success": False, "message": "Restaurant not found"}
    except Exception as e:
        return {"success": False, "message": f"Error updating restaurant region: {str(e)}"}

@app.get("/crm/restaurants/unassigned")
async def get_unassigned_restaurants(limit: int = 100):
    """Get restaurants that don't have a region assigned"""
    try:
        restaurants = menu_model.get_restaurants_without_region(limit)
        return {"success": True, "restaurants": restaurants}
    except Exception as e:
        return {"success": False, "message": f"Error getting unassigned restaurants: {str(e)}"}

# Order Management Endpoints
@app.get("/crm/order-management.html")
async def order_management_html(request: Request):
    """Serve the order management HTML file"""
    return crm_templates.TemplateResponse("order-management.html", {"request": request})

@app.get("/crm/orders")
async def get_all_orders(limit: int = 100):
    """Get all orders for management"""
    try:
        orders = order_module_db.get_all_packages(limit)
        order_list = []
        for order in orders:
            order_dict = order.model_dump()
            # Get payment transaction info
            payment_transaction = order_module_db.get_payment_transaction_by_order(order.order_package_id)
            if payment_transaction:
                order_dict["payment_transaction"] = payment_transaction.model_dump()
            order_list.append(order_dict)
        return {"success": True, "orders": order_list}
    except Exception as e:
        return {"success": False, "message": f"Error retrieving orders: {str(e)}"}

@app.get("/crm/orders/search")
async def search_orders(order_id: str = "", status: str = ""):
    """Search orders by ID or status"""
    try:
        if order_id:
            order = order_module_db.get_order_package(order_id)
            if order:
                order_dict = order.model_dump()
                payment_transaction = order_module_db.get_payment_transaction_by_order(order_id)
                if payment_transaction:
                    order_dict["payment_transaction"] = payment_transaction.model_dump()
                return {"success": True, "orders": [order_dict]}
            else:
                return {"success": True, "orders": []}
        elif status:
            orders = order_module_db.get_packages_by_status(status)
            order_list = []
            for order in orders:
                order_dict = order.model_dump()
                payment_transaction = order_module_db.get_payment_transaction_by_order(order.order_package_id)
                if payment_transaction:
                    order_dict["payment_transaction"] = payment_transaction.model_dump()
                order_list.append(order_dict)
            return {"success": True, "orders": order_list}
        else:
            return {"success": True, "orders": []}
    except Exception as e:
        return {"success": False, "message": f"Error searching orders: {str(e)}"}

@app.post("/crm/order/{order_package_id}/refund")
async def process_order_refund(order_package_id: str, request: Request):
    """Process refund for an order"""
    try:
        data = await request.json()
        refund_amount = data.get("refund_amount")
        refund_reason = data.get("refund_reason")
        notes = data.get("notes", "")
        
        if not refund_amount or refund_amount <= 0:
            return {"success": False, "message": "Invalid refund amount"}
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            return {"success": False, "message": "Order not found"}
        
        # Get payment transaction
        payment_transaction = order_module_db.get_payment_transaction_by_order(order_package_id)
        if not payment_transaction:
            return {"success": False, "message": "Payment transaction not found"}
        
        # Process refund through Stripe
        success, refund_data = await process_stripe_refund(
            payment_transaction.processor_transaction_id,
            refund_amount,
            refund_reason
        )
        
        if success:
            # Create refund transaction record
            refund_transaction = RefundTransaction(
                payment_transaction_id=payment_transaction.payment_transaction_id,
                delivery_transaction_id=order_package.order_package_id,
                order_package_id=order_package_id,
                refund_amount=refund_amount,
                refund_reason=refund_reason,
                status="succeeded",
                processor_refund_id=refund_data.get("id"),
                notes=notes,
                processed_at=datetime.utcnow()
            )
            
            refund_id = order_module_db.create_refund_transaction(refund_transaction)
            
            # Update payment transaction status
            order_module_db.update_payment_transaction_status(
                payment_transaction.payment_transaction_id,
                "refunded",
                refund_amount
            )
            
            # Create accounting entry for refund
            accounting_entry = AccountingEntry(
                delivery_transaction_id=order_package.order_package_id,
                payment_transaction_id=payment_transaction.payment_transaction_id,
                debit_account="accounts_receivable",
                credit_account="cash",
                debit_amount=refund_amount,
                credit_amount=refund_amount,
                entry_type="refund",
                description=f"Refund for order {order_package_id}: {refund_reason}"
            )
            
            order_module_db.create_accounting_entry(accounting_entry)
            
            return {"success": True, "message": "Refund processed successfully", "refund_id": refund_id}
        else:
            return {"success": False, "message": refund_data}
            
    except Exception as e:
        return {"success": False, "message": f"Error processing refund: {str(e)}"}

@app.post("/order/process-refund")
async def process_refund_for_cancellation(request: Request):
    """Process refund for order cancellation from control panel"""
    try:
        data = await request.json()
        order_package_id = data.get("order_package_id")
        customer_id = data.get("customer_id")
        refund_amount = data.get("refund_amount")
        cancellation_reason = data.get("cancellation_reason")
        controller_id = data.get("controller_id")
        business_id = data.get("business_id")
        
        if not order_package_id or not refund_amount or refund_amount <= 0:
            return {"success": False, "message": "Invalid request data"}
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            return {"success": False, "message": "Order not found"}
        
        # Get payment transaction
        payment_transaction = order_module_db.get_payment_transaction_by_order(order_package_id)
        if not payment_transaction:
            return {"success": False, "message": "Payment transaction not found"}
        
        # Get delivery transaction ID from order package
        delivery_transaction_id = order_package.order_package_id  # Use order_package_id as delivery_transaction_id
        
        # Process refund through Stripe
        success, refund_data = await process_stripe_refund(
            payment_transaction.processor_transaction_id,
            refund_amount,
            cancellation_reason or "Order cancelled by customer"
        )
        
        if success:
            # Create refund transaction record
            refund_transaction = RefundTransaction(
                payment_transaction_id=payment_transaction.payment_transaction_id,
                delivery_transaction_id=delivery_transaction_id,
                order_package_id=order_package_id,
                refund_amount=refund_amount,
                refund_reason=cancellation_reason or "Order cancelled by customer",
                status="succeeded",
                processor_refund_id=refund_data.get("id"),
                notes=f"Processed by controller {controller_id}",
                processed_at=datetime.utcnow()
            )
            
            refund_id = order_module_db.create_refund_transaction(refund_transaction)
            
            # Update payment transaction status
            order_module_db.update_payment_transaction_status(
                payment_transaction.payment_transaction_id,
                "refunded",
                refund_amount
            )
            
            # Create accounting entry for refund
            accounting_entry = AccountingEntry(
                delivery_transaction_id=delivery_transaction_id,
                payment_transaction_id=payment_transaction.payment_transaction_id,
                debit_account="accounts_receivable",
                credit_account="cash",
                debit_amount=refund_amount,
                credit_amount=refund_amount,
                entry_type="refund",
                description=f"Refund for cancelled order {order_package_id}: {cancellation_reason}"
            )
            
            order_module_db.create_accounting_entry(accounting_entry)
            
            # Update order status to cancelled
            order_module_db.update_order_package_status(order_package_id, "CANCELLED")
            
            # Add cancellation log entry
            cancellation_log = {
                "log_id": str(uuid.uuid4()),
                "timestamp": datetime.utcnow().isoformat(),
                "event_source": "CONTROLLER",
                "event_source_id": controller_id,
                "event_source_name": f"Controller {controller_id}",
                "order_status": "CANCELLED",
                "package_status": "CANCELLED",
                "event_notes": f"Order cancelled by customer. Refund processed: ${refund_amount:.2f}",
                "event_metadata": {
                    "cancellation_reason": cancellation_reason,
                    "refund_amount": refund_amount,
                    "controller_id": controller_id,
                    "customer_id": customer_id
                }
            }
            
            # Add to order package log
            if not order_package.package_log:
                order_package.package_log = []
            order_package.package_log.append(cancellation_log)
            order_module_db.update_order_package(order_package_id, order_package)
            
            return {
                "success": True, 
                "message": "Refund processed successfully", 
                "refund_id": refund_id,
                "refund_amount": refund_amount,
                "order_status": "CANCELLED"
            }
        else:
            return {"success": False, "message": refund_data}
            
    except Exception as e:
        return {"success": False, "message": f"Error processing refund: {str(e)}"}

@app.post("/process_payment/")
async def process_payment(request: Request):
    print("In process_payment")
    data = await request.json()
    print(f"Payment data: {data}")
    sender_id = data.get('sender_id')
    email = data.get('email')
    current_plan = data.get('plan')
    amount = data.get('amount')
    currency = data.get('currency')
    payment_method = data.get('payment_method')
    payment_method_id = data.get('payment_method_id')

    user = db_client.get_user_by_id(sender_id)
    
    if not user:
        raise HTTPException(status_code=404, detail="Customer not found.")

    print(f"found user email: {user['email']}")
    # if user email is none, use fake one
    if user['email'] is None:
        user['email'] = 'test@example.com'

    # For card payments, process with Stripe and set up for future recurring payments
    if payment_method == 'creditCard':
        if not payment_method_id:
            raise HTTPException(status_code=400, detail="Payment method ID is required for credit card payments.")

        # If the user doesn't have a Stripe customer ID, create one
        if not user.get('stripe_customer_id'):
            stripe_customer = stripe.Customer.create(email=user['email'])
            db_client.get_plan_subscribers_collection().update_one(
                {"sender_id": sender_id},
                {"$set": {"stripe_customer_id": stripe_customer.id}},
                upsert=True  # add this line
            )
            user['stripe_customer_id'] = stripe_customer.id
        
        # Attach payment method to the customer in Stripe
        stripe.PaymentMethod.attach(payment_method_id, customer=user['stripe_customer_id'])

        # Set as default payment method
        stripe.Customer.modify(
            user['stripe_customer_id'],
            invoice_settings={
                'default_payment_method': payment_method_id,
            }
        )

        # Create a PaymentIntent for the immediate payment
        intent = stripe.PaymentIntent.create(
            amount=int(amount * 100),  # Stripe accepts amounts in cents
            currency=currency,
            customer=user['stripe_customer_id'],
            payment_method=payment_method_id,
            confirm=True,
            automatic_payment_methods={
                'enabled': True,
                'allow_redirects': 'never'
            }
        )

        card_data = stripe.PaymentMethod.retrieve(payment_method_id)
        card_info = {
            "card_id": card_data.id,
            "last4": card_data.card.last4,
            "brand": card_data.card.brand,
            "exp_month": card_data.card.exp_month,
            "exp_year": card_data.card.exp_year
        }
        print(f"checking received Card info for debugging: {card_info}")
        # Record the payment in MongoDB
        payment_record = {
            "amount": amount,
            "currency": currency,
            "payment_date": datetime.now(),
            "payment_method": payment_method,
            "stripe_payment_id": intent.id,
            "current_plan": current_plan,
            "card_info": card_info
        }

        db_client.get_plan_subscribers_collection().update_one(
            {"sender_id": sender_id},
            {
                "$push": {"payment_history": payment_record}
            },
            upsert=True
        )

        return {"message": "Payment processed successfully with Stripe and card saved for future charges."}

    # For other payment methods (Apple Pay, Google Pay, PayPal), handle as one-time payments
    elif payment_method in ['ApplePay', 'GooglePay']:
        # Process the one-time payment using the respective API 
        # payment_method: 'ApplePay',
        # token: ev.token.id,  // Send the token ID to the backend
        # amount: selectedAmount,
        # currency: 'usd',
        # Create a PaymentMethod using the Apple Pay token
        apple_payment_method = stripe.PaymentMethod.create(
            type="card",
            card={
                "token": data['token']
            }
        )
        intent = stripe.PaymentIntent.create(
            amount=int(amount * 100),  # Stripe accepts amounts in cents
            currency=currency,
            customer=user['stripe_customer_id'],
            payment_method=apple_payment_method.id,
            confirm=True,
            automatic_payment_methods={
                'enabled': True,
                'allow_redirects': 'never'
            }
        )
        card_data = stripe.PaymentMethod.retrieve(apple_payment_method)
        card_info = {
            "card_id": card_data.id,
            "last4": card_data.card.last4,
            "brand": card_data.card.brand,
            "exp_month": card_data.card.exp_month,
            "exp_year": card_data.card.exp_year
        }

        # Record the payment in MongoDB
        payment_record = {
            "amount": amount,
            "currency": currency,
            "payment_date": datetime.now(),
            "payment_method": payment_method,
            "stripe_payment_id": intent.id,
            "current_plan": current_plan,
            "card_info": card_info
        }
        db_client.get_plan_subscribers_collection().update_one(
            {"sender_id": sender_id},
            {
                "$push": {"payment_history": payment_record}
            },
            upsert=True
        )

        return {"message": f"Payment processed successfully with {payment_method}."}    

    else:
        raise HTTPException(status_code=400, detail="Unsupported payment method.")


@app.post("/process_order_payment/")
async def process_order_payment(request: Request):
    print("In process_order_payment")
    data = await request.json()
    print(f"Order payment data: {data}")
    
    # Extract data from the new request structure
    customer_id = data.get('customer_id', '')
    email = data.get('email', '')
    name = data.get('name', '')
    phone = data.get('phone', '')
    address = data.get('address', '')
    amount = data.get('amount', 0)
    currency = data.get('currency', 'usd')
    payment_method = data.get('payment_method', '')
    payment_method_id = data.get('payment_method_id', '')
    token = data.get('token', '')
    order_data = data.get('order_data', {})
    delivery_charge = data.get('delivery_charge', 0)
    total_amount = data.get('total_amount', 0)

    try:
        # Handle customer creation/update in our database
        # Convert string address to dictionary format if needed
        address_dict = None
        if address and isinstance(address, str):
            address_dict = parse_address_to_dict(address)
        elif isinstance(address, dict):
            address_dict = address
        else:
            address_dict = None
            
        customer_data = {
            'name': name,
            'email': email,
            'phone': phone,
            'address': address_dict
        }
        
        # Create or update customer in our database
        db_customer_id = None
        
        # Priority 1: If customer_id is provided, check if customer exists by ID
        if customer_id:
            customer = customer_module.get_customer_by_id(customer_id)
            if customer:
                db_customer_id = customer_id
                # Update existing customer with new information
                customer_module.update_customer(customer_id, customer_data)
                print(f"Found existing customer by ID: {db_customer_id}")
                
        # Priority 2: If no customer found by ID, check by phone if provided
        if not db_customer_id and phone:
            existing_customer_by_phone = customer_module.get_customer_by_phone(phone)
            if existing_customer_by_phone:
                db_customer_id = existing_customer_by_phone['customer_id']
                # Update existing customer with new information
                customer_module.update_customer(db_customer_id, customer_data)
                print(f"Found existing customer by phone: {db_customer_id}")        
        # Priority 3: If no customer found by ID or phone, check by email if provided
        if not db_customer_id and email:
            existing_customer_by_email = customer_module.get_customer_by_email(email)
            if existing_customer_by_email:
                db_customer_id = existing_customer_by_email['customer_id']
                # Update existing customer with new information
                customer_module.update_customer(db_customer_id, customer_data)
                print(f"Found existing customer by email: {db_customer_id}")
        

        
        # Priority 4: If still no customer found, create a new one
        if not db_customer_id:
            try:
                db_customer_id = customer_module.create_customer(customer_data)
                print(f"Created new customer: {db_customer_id}")
            except Exception as e:
                # If creation fails due to duplicate key error, try to find the existing customer
                error_msg = str(e).lower()
                if "duplicate key error" in error_msg:
                    # Try to find existing customer by email
                    if email:
                        existing_customer_by_email = customer_module.get_customer_by_email(email)
                        if existing_customer_by_email:
                            db_customer_id = existing_customer_by_email['customer_id']
                            customer_module.update_customer(db_customer_id, customer_data)
                            print(f"Recovered existing customer by email after duplicate key error: {db_customer_id}")
                        else:
                            # Try to find existing customer by phone
                            if phone:
                                existing_customer_by_phone = customer_module.get_customer_by_phone(phone)
                                if existing_customer_by_phone:
                                    db_customer_id = existing_customer_by_phone['customer_id']
                                    customer_module.update_customer(db_customer_id, customer_data)
                                    print(f"Recovered existing customer by phone after duplicate key error: {db_customer_id}")
                                else:
                                    raise e
                            else:
                                raise e
                    else:
                        # Try to find existing customer by phone
                        if phone:
                            existing_customer_by_phone = customer_module.get_customer_by_phone(phone)
                            if existing_customer_by_phone:
                                db_customer_id = existing_customer_by_phone['customer_id']
                                customer_module.update_customer(db_customer_id, customer_data)
                                print(f"Recovered existing customer by phone after duplicate key error: {db_customer_id}")
                            else:
                                raise e
                        else:
                            raise e
                else:
                    raise e
        print(f"db_customer_id: {db_customer_id}")
        
        # Handle different payment methods
        if payment_method == 'creditCard':
            if not payment_method_id:
                raise HTTPException(status_code=400, detail="Payment method ID is required for credit card payments.")

            # Create or get Stripe customer
            customer_email = email if email else 'order@example.com'
            stripe_customer = stripe.Customer.create(
                email=customer_email,
                name=name,
                phone=phone,
                metadata={
                    'customer_id': db_customer_id,
                    'phone': phone
                }
            )
            
            # Attach payment method to customer
            stripe.PaymentMethod.attach(payment_method_id, customer=stripe_customer.id)

            # Create and confirm payment intent
            intent = stripe.PaymentIntent.create(
                amount=int(total_amount * 100),  # Convert to cents
                currency=currency,
                customer=stripe_customer.id,
                payment_method=payment_method_id,
                confirm=True,
                automatic_payment_methods={
                    'enabled': True,
                    'allow_redirects': 'never'
                },
                metadata={
                    'order_type': order_data.get('order', {}).get('order_type', ''),
                    'business_id': order_data.get('order', {}).get('business_id', ''),
                    'delivery_charge': str(delivery_charge),
                    'customer_name': name,
                    'customer_id': db_customer_id
                }
            )

            return {
                "success": True,
                "payment_intent_id": intent.id,
                "customer_id": db_customer_id,
                "message": "Order payment processed successfully"
            }

        elif payment_method in ['ApplePay', 'GooglePay']:
            if not token:
                raise HTTPException(status_code=400, detail="Token is required for Apple Pay/Google Pay payments.")

            # Create payment method from token
            payment_method_obj = stripe.PaymentMethod.create(
                type="card",
                card={"token": token}
            )

            # Create customer
            customer_email = email if email else 'order@example.com'
            stripe_customer = stripe.Customer.create(
                email=customer_email,
                name=name,
                phone=phone,
                metadata={
                    'customer_id': db_customer_id,
                    'phone': phone
                }
            )

            # Create and confirm payment intent
            intent = stripe.PaymentIntent.create(
                amount=int(total_amount * 100),  # Convert to cents
                currency=currency,
                customer=stripe_customer.id,
                payment_method=payment_method_obj.id,
                confirm=True,
                automatic_payment_methods={
                    'enabled': True,
                    'allow_redirects': 'never'
                },
                metadata={
                    'order_type': order_data.get('order', {}).get('order_type', ''),
                    'business_id': order_data.get('order', {}).get('business_id', ''),
                    'delivery_charge': str(delivery_charge),
                    'customer_name': name,
                    'customer_id': db_customer_id
                }
            )

            return {
                "success": True,
                "payment_intent_id": intent.id,
                "customer_id": db_customer_id,
                "message": f"Order payment processed successfully with {payment_method}"
            }

        else:
            raise HTTPException(status_code=400, detail="Unsupported payment method.")

    except stripe.error.StripeError as e:
        print(f"Stripe error: {e}")
        raise HTTPException(status_code=400, detail=f"Payment processing failed: {str(e)}")
    except Exception as e:
        print(f"General error: {e}")
        raise HTTPException(status_code=500, detail=f"Payment processing failed: {str(e)}")


@app.post("/order/restaurant-consent-cancellation")
async def restaurant_consent_cancellation(request: Request):
    """Handle restaurant consent for order cancellation"""
    try:
        data = await request.json()
        order_package_id = data.get("order_package_id")
        business_id = data.get("business_id")
        consent = data.get("consent", False)
        restaurant_notes = data.get("restaurant_notes", "")
        
        if not order_package_id or not business_id:
            return {"success": False, "message": "Invalid request data"}
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            return {"success": False, "message": "Order not found"}
        
        # Verify the order belongs to this business
        if order_package.business_id != business_id:
            return {"success": False, "message": "Order does not belong to this business"}
        
        if consent:
            # Add restaurant consent log entry
            consent_log = {
                "log_id": str(uuid.uuid4()),
                "timestamp": datetime.utcnow().isoformat(),
                "event_source": "RESTAURANT",
                "event_source_id": business_id,
                "event_source_name": f"Restaurant {business_id}",
                "order_status": "CANCELLED",
                "package_status": "CANCELLED",
                "event_notes": f"Restaurant consented to customer cancellation request",
                "event_metadata": {
                    "restaurant_consent": True,
                    "restaurant_notes": restaurant_notes,
                    "business_id": business_id
                }
            }
            
            # Add to order package log
            if not order_package.package_log:
                order_package.package_log = []
            order_package.package_log.append(consent_log)
            order_module_db.update_order_package(order_package_id, order_package)
            
            return {
                "success": True,
                "message": "Restaurant consent recorded successfully",
                "order_package_id": order_package_id,
                "business_id": business_id,
                "consent": True
            }
        else:
            return {
                "success": False,
                "message": "Restaurant did not consent to cancellation",
                "order_package_id": order_package_id,
                "business_id": business_id,
                "consent": False
            }
            
    except Exception as e:
        return {"success": False, "message": f"Error processing restaurant consent: {str(e)}"}

@app.post("/crm/order/{order_package_id}/void")
async def process_order_void(order_package_id: str, request: Request):
    """Void a payment transaction"""
    try:
        data = await request.json()
        void_reason = data.get("void_reason")
        notes = data.get("notes", "")
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            return {"success": False, "message": "Order not found"}
        
        # Get payment transaction
        payment_transaction = order_module_db.get_payment_transaction_by_order(order_package_id)
        if not payment_transaction:
            return {"success": False, "message": "Payment transaction not found"}
        
        # Process void through Stripe
        success, void_data = await process_stripe_void(
            payment_transaction.processor_transaction_id,
            void_reason
        )
        
        if success:
            # Update payment transaction status
            order_module_db.update_payment_transaction_status(
                payment_transaction.payment_transaction_id,
                "canceled",
                0
            )
            
            # Create accounting entry for void
            accounting_entry = AccountingEntry(
                delivery_transaction_id=order_package.order_package_id,
                payment_transaction_id=payment_transaction.payment_transaction_id,
                debit_account="accounts_receivable",
                credit_account="revenue",
                debit_amount=payment_transaction.amount,
                credit_amount=payment_transaction.amount,
                entry_type="void",
                description=f"Void for order {order_package_id}: {void_reason}"
            )
            
            order_module_db.create_accounting_entry(accounting_entry)
            
            return {"success": True, "message": "Transaction voided successfully"}
        else:
            return {"success": False, "message": void_data}
            
    except Exception as e:
        return {"success": False, "message": f"Error voiding transaction: {str(e)}"}

@app.post("/process_tip_payment/")
async def process_tip_payment(request: Request):
    """Process a tip payment using Stripe"""
    try:
        data = await request.json()
        
        # Extract data
        customer_id = data.get('customer_id', '')
        email = data.get('email', '')
        name = data.get('name', '')
        phone = data.get('phone', '')
        amount = data.get('amount', 0)
        currency = data.get('currency', 'usd')
        payment_method_id = data.get('payment_method_id', '')
        order_package_id = data.get('order_package_id', '')
        tip_reason = data.get('tip_reason', 'Additional tip')
        notes = data.get('notes', '')
        
        if not order_package_id:
            return JSONResponse(
                status_code=400,
                content={"detail": "Order package ID is required"}
            )
            
        if not payment_method_id:
            return JSONResponse(
                status_code=400,
                content={"detail": "Payment method ID is required"}
            )
            
        if not amount or amount <= 0:
            return JSONResponse(
                status_code=400,
                content={"detail": "Valid tip amount is required"}
            )
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            return JSONResponse(
                status_code=404,
                content={"detail": "Order not found"}
            )
            
        # Create or get Stripe customer
        customer_email = email if email else 'tip@example.com'
        stripe_customer = stripe.Customer.create(
            email=customer_email,
            name=name,
            phone=phone,
            metadata={
                'customer_id': customer_id,
                'order_id': order_package_id
            }
        )
        
        # Attach payment method to customer
        stripe.PaymentMethod.attach(payment_method_id, customer=stripe_customer.id)
        
        # Create and confirm payment intent
        intent = stripe.PaymentIntent.create(
            amount=int(amount * 100),  # Convert to cents
            currency=currency,
            customer=stripe_customer.id,
            payment_method=payment_method_id,
            confirm=True,
            description=f"Tip for order {order_package_id}",
            automatic_payment_methods={
                'enabled': True,
                'allow_redirects': 'never'
            },
            metadata={
                'order_package_id': order_package_id,
                'tip_reason': tip_reason,
                'customer_id': customer_id
            }
        )
        
        # Create payment transaction for the tip
        tip_payment = PaymentTransaction(
            delivery_transaction_id=order_package_id,
            order_package_id=order_package_id,
            payment_processor="stripe",
            processor_transaction_id=intent.id,
            payment_method="card",
            amount=amount,
            status="succeeded",
            processed_at=datetime.utcnow(),
            metadata={"tip_reason": tip_reason, "notes": notes}
        )
        
        tip_payment_id = order_module_db.create_payment_transaction(tip_payment)
        
        # Update the order package with the tip information
        order_module_db.update_order_package(
            order_package_id,
            {"additional_tip_added": True, "additional_tip_amount": amount}
        )
        
        return {
            "success": True,
            "payment_intent_id": intent.id,
            "tip_payment_id": tip_payment_id,
            "message": "Tip payment processed successfully"
        }
        
    except stripe.error.StripeError as e:
        return JSONResponse(
            status_code=400,
            content={"detail": f"Stripe error: {str(e)}"}
        )
    except Exception as e:
        print(f"Error processing tip payment: {e}")
        return JSONResponse(
            status_code=500,
            content={"detail": f"Error processing tip payment: {str(e)}"}
        )

@app.post("/crm/order/{order_package_id}/tip")
async def add_order_tip(order_package_id: str, request: Request):
    """Add additional tip to an order"""
    try:
        data = await request.json()
        tip_amount = data.get("tip_amount")
        tip_reason = data.get("tip_reason")
        notes = data.get("notes", "")
        payment_intent_id = data.get("payment_intent_id")  # Added to support new flow
        
        if not tip_amount or tip_amount <= 0:
            return {"success": False, "message": "Invalid tip amount"}
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            return {"success": False, "message": "Order not found"}
        
        # If payment_intent_id is provided, we've already processed the payment
        if payment_intent_id:
            # Create a success response with the payment intent ID
            tip_data = {"id": payment_intent_id}
            success = True
        else:
            # Legacy flow - get payment transaction and process through Stripe
            payment_transaction = order_module_db.get_payment_transaction_by_order(order_package_id)
            if not payment_transaction:
                return {"success": False, "message": "Payment transaction not found"}
            
            # Process tip through Stripe
            success, tip_data = await process_stripe_tip(
                payment_transaction.processor_transaction_id,
                tip_amount,
                tip_reason
            )
        
        if success:
            # Create new payment transaction for tip
            tip_payment = PaymentTransaction(
                delivery_transaction_id=order_package.order_package_id,
                order_package_id=order_package_id,
                original_payment_transaction_id=payment_transaction.payment_transaction_id,  # Reference original payment
                payment_processor="stripe",
                processor_transaction_id=tip_data.get("id"),
                payment_method="card",
                amount=tip_amount,
                status="succeeded",
                processed_at=datetime.utcnow(),
                metadata={"tip_reason": tip_reason, "notes": notes}
            )
            
            tip_payment_id = order_module_db.create_payment_transaction(tip_payment)
            
            # Create accounting entry for tip
            accounting_entry = AccountingEntry(
                delivery_transaction_id=order_package.order_package_id,
                payment_transaction_id=tip_payment_id,
                debit_account="cash",
                credit_account="revenue",
                debit_amount=tip_amount,
                credit_amount=tip_amount,
                entry_type="tip",
                description=f"Additional tip for order {order_package_id}: {tip_reason}"
            )
            
            order_module_db.create_accounting_entry(accounting_entry)
            
            return {"success": True, "message": "Tip added successfully", "tip_payment_id": tip_payment_id}
        else:
            return {"success": False, "message": tip_data}
            
    except Exception as e:
        return {"success": False, "message": f"Error adding tip: {str(e)}"}

async def process_stripe_refund(charge_id: str, amount: float, reason: str):
    """Process refund through Stripe using charge ID"""
    try:
        import stripe
        # Use the global Stripe API key that's already set
        
        refund = stripe.Refund.create(
            charge=charge_id,
            amount=int(amount * 100),  # Convert to cents
            reason=reason,
            metadata={"refund_reason": reason}
        )
        
        return True, refund
    except Exception as e:
        return False, str(e)

async def process_stripe_refund_from_payment_intent(payment_intent_id: str, amount: float, reason: str):
    """Process refund through Stripe using payment intent ID"""
    try:
        import stripe
        # Use the global Stripe API key that's already set
        
        # First, get the payment intent to find the charge
        payment_intent = stripe.PaymentIntent.retrieve(payment_intent_id)
        print(f"Payment intent retrieved: {payment_intent.id}, status: {payment_intent.status}")
        
        # Get the charges from the payment intent
        charges = stripe.Charge.list(payment_intent=payment_intent_id)
        print(f"Found {len(charges.data)} charges for payment intent")
        
        if charges.data:
            charge_id = charges.data[0].id
            print(f"Using charge ID: {charge_id}")
        else:
            return False, "No charge found in payment intent"
        
        # Create refund using the charge ID
        refund = stripe.Refund.create(
            charge=charge_id,
            amount=int(amount * 100),  # Convert to cents
            reason=reason,
            metadata={"refund_reason": reason}
        )
        
        return True, refund
    except Exception as e:
        print(f"Error in process_stripe_refund_from_payment_intent: {str(e)}")
        return False, str(e)

async def process_stripe_void(charge_id: str, reason: str):
    """Process void through Stripe"""
    try:
        import stripe
        # Use the global Stripe API key that's already set
        
        # For Stripe, we'll create a refund for the full amount
        refund = stripe.Refund.create(
            charge=charge_id,
            reason="requested_by_customer",
            metadata={"void_reason": reason}
        )
        
        return True, refund
    except Exception as e:
        return False, str(e)

async def process_stripe_tip(charge_id: str, amount: float, reason: str):
    """Process additional tip through Stripe"""
    try:
        import stripe
        # Use the global Stripe API key that's already set
        
        # Create a new charge for the tip
        charge = stripe.Charge.create(
            amount=int(amount * 100),  # Convert to cents
            currency="usd",
            source=charge_id,  # Use the same payment method
            description=f"Additional tip: {reason}",
            metadata={"tip_reason": reason}
        )
        
        return True, charge
    except Exception as e:
        return False, str(e)

# Fault Tolerance API Endpoints

@app.post("/order/{order_package_id}/cancel")
async def cancel_order_enhanced(order_package_id: str, request: Request):
    """Enhanced order cancellation with fault tolerance"""
    try:
        request_data = await request.json()
        cancellation_request = CancellationRequest(
            order_package_id=order_package_id,
            cancellation_reason=request_data.get("cancellation_reason", "Unknown"),
            cancelled_by=request_data.get("cancelled_by", "system"),
            cancellation_source=request_data.get("cancellation_source", "api"),
            refund_amount=request_data.get("refund_amount"),
            notes=request_data.get("notes")
        )
        
        # Process cancellation
        success = await cancellation_service.process_cancellation(order_package_id, cancellation_request)
        
        if success:
            # Process refund if needed
            cancellation_logs = order_module_db.get_cancellation_logs_by_order(order_package_id)
            if cancellation_logs:
                latest_cancellation = cancellation_logs[-1]
                await cancellation_service.process_refund_for_cancellation(order_package_id, latest_cancellation)
            
            return {"success": True, "message": "Order cancelled successfully"}
        else:
            raise HTTPException(status_code=400, detail="Failed to cancel order")
            
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"Error cancelling order: {e}")
        raise HTTPException(status_code=500, detail="Failed to cancel order")

@app.get("/order/{order_package_id}/cancellation-logs")
async def get_cancellation_logs(order_package_id: str):
    """Get cancellation logs for an order"""
    try:
        logs = order_module_db.get_cancellation_logs_by_order(order_package_id)
        return {"cancellation_logs": [log.model_dump() for log in logs]}
    except Exception as e:
        print(f"Error getting cancellation logs: {e}")
        raise HTTPException(status_code=500, detail="Failed to get cancellation logs")

@app.post("/order/{order_package_id}/emergency")
async def report_emergency(order_package_id: str, request: Request):
    """Report emergency during delivery"""
    try:
        request_data = await request.json()
        driver_id = request_data.get("driver_id")
        emergency_type = request_data.get("emergency_type", "unknown")
        emergency_location = request_data.get("emergency_location")
        
        if not driver_id or not emergency_location:
            raise HTTPException(status_code=400, detail="driver_id and emergency_location are required")
        
        # Create emergency event
        emergency_event = EmergencyEvent(
            order_package_id=order_package_id,
            driver_id=driver_id,
            emergency_type=emergency_type,
            emergency_location=GeoLocation(lat=emergency_location["lat"], lng=emergency_location["lng"]),
            response_protocol="immediate_reassign"
        )
        
        emergency_id = order_module_db.create_emergency_event(emergency_event)
        if emergency_id:
            # Handle emergency response
            await emergency_detection_service.handle_emergency_response(emergency_event)
            return {"success": True, "emergency_id": emergency_id, "message": "Emergency reported and response initiated"}
        else:
            raise HTTPException(status_code=500, detail="Failed to create emergency event")
            
    except Exception as e:
        print(f"Error reporting emergency: {e}")
        raise HTTPException(status_code=500, detail="Failed to report emergency")

@app.get("/order/{order_package_id}/emergency-events")
async def get_emergency_events(order_package_id: str):
    """Get emergency events for an order"""
    try:
        events = order_module_db.get_emergency_events_by_order(order_package_id)
        return {"emergency_events": [event.model_dump() for event in events]}
    except Exception as e:
        print(f"Error getting emergency events: {e}")
        raise HTTPException(status_code=500, detail="Failed to get emergency events")

@app.post("/order/{order_package_id}/emergency/{emergency_id}/resolve")
async def resolve_emergency(order_package_id: str, emergency_id: str, request: Request):
    """Resolve emergency event"""
    try:
        request_data = await request.json()
        resolution_notes = request_data.get("resolution_notes", "Emergency resolved")
        
        # Get emergency event
        events = order_module_db.get_emergency_events_by_order(order_package_id)
        emergency_event = next((event for event in events if event.emergency_id == emergency_id), None)
        
        if not emergency_event:
            raise HTTPException(status_code=404, detail="Emergency event not found")
        
        success = await emergency_detection_service.resolve_emergency(emergency_event, resolution_notes)
        
        if success:
            return {"success": True, "message": "Emergency resolved successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to resolve emergency")
            
    except Exception as e:
        print(f"Error resolving emergency: {e}")
        raise HTTPException(status_code=500, detail="Failed to resolve emergency")

@app.post("/order/{order_package_id}/delivery-verification")
async def create_delivery_verification(order_package_id: str, request: Request):
    """Create delivery verification record"""
    try:
        request_data = await request.json()
        driver_id = request_data.get("driver_id")
        delivery_location = request_data.get("delivery_location")
        delivery_notes = request_data.get("delivery_notes")
        
        if not driver_id or not delivery_location:
            raise HTTPException(status_code=400, detail="driver_id and delivery_location are required")
        
        geo_location = GeoLocation(lat=delivery_location["lat"], lng=delivery_location["lng"])
        
        verification = await delivery_verification_service.create_delivery_verification(
            order_package_id, driver_id, geo_location, delivery_notes
        )
        
        return {"success": True, "verification": verification.model_dump()}
        
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"Error creating delivery verification: {e}")
        raise HTTPException(status_code=500, detail="Failed to create delivery verification")

@app.post("/order/{order_package_id}/delivery-verification/proof")
async def add_delivery_proof(order_package_id: str, request: Request):
    """Add delivery proof (photo, signature)"""
    try:
        request_data = await request.json()
        proof_type = request_data.get("proof_type")  # "photo" or "signature"
        proof_data = request_data.get("proof_data")
        
        if not proof_type or not proof_data:
            raise HTTPException(status_code=400, detail="proof_type and proof_data are required")
        
        success = await delivery_verification_service.add_delivery_proof(order_package_id, proof_type, proof_data)
        
        if success:
            return {"success": True, "message": "Delivery proof added successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to add delivery proof")
            
    except Exception as e:
        print(f"Error adding delivery proof: {e}")
        raise HTTPException(status_code=500, detail="Failed to add delivery proof")

@app.post("/order/{order_package_id}/delivery-verification/confirm")
async def customer_confirm_delivery(order_package_id: str, request: Request):
    """Customer confirms delivery from their dashboard"""
    try:
        request_data = await request.json()
        customer_id = request_data.get("customer_id")
        message_type = request_data.get("message_type") 
        package_status = request_data.get("package_status")
        confirmed_by = request_data.get("confirmed_by")
        confirmation_time = request_data.get("confirmation_time")

        if not all([customer_id, message_type, confirmed_by, confirmation_time]):
            raise HTTPException(status_code=400, detail="Missing required fields")
        
        # publish order_update message to redis pubsub
        await redis_client.publish(f"order_update:{order_package_id}", json.dumps({
            "customer_id": customer_id,
            "message_type": message_type,
            "package_status": package_status,
            "confirmed_by": confirmed_by,
            "confirmation_time": confirmation_time
        }))

        success = await delivery_verification_service.customer_confirm_delivery(
            order_package_id,
            customer_id=customer_id,
            message_type=message_type,
            package_status=package_status,
            confirmed_by=confirmed_by, 
            confirmation_time=confirmation_time
        )

        if success:
            return {"success": True, "message": "Delivery confirmed successfully"}
        else:
            raise HTTPException(status_code=500, detail="Failed to confirm delivery")

    except Exception as e:
        print(f"Error confirming delivery: {e}")
        raise HTTPException(status_code=500, detail="Failed to confirm delivery")

@app.get("/order/{order_package_id}/delivery-verification/summary")
async def get_delivery_verification_summary(order_package_id: str):
    """Get delivery verification summary"""
    try:
        summary = await delivery_verification_service.get_delivery_verification_summary(order_package_id)
        return summary
    except Exception as e:
        print(f"Error getting delivery verification summary: {e}")
        raise HTTPException(status_code=500, detail="Failed to get delivery verification summary")

# Customer Dashboard Endpoints
@app.get("/order/{order_id}/details")
async def get_order_details(order_id: str):
    """Get detailed order information for customer dashboard"""
    print(f"Getting order details for order_id: {order_id}")
    order_package = order_module_db.get_order_package(order_id)
    # order_package is a dict, convert ObjectId to string
    if order_package and "_id" in order_package:
        order_package["_id"] = str(order_package["_id"])    
    if not order_package:
        raise HTTPException(status_code=404, detail="Order not found")        
    return order_package
   

@app.get("/customer-dashboard.html")
async def customer_dashboard_html(request: Request):
    """Serve customer dashboard HTML"""
    return templates.TemplateResponse("customer-dashboard.html", {"request": request})

async def get_customer_orders(customer_id: str):
    """Get customer orders for WebSocket initial data"""
    try:
        # This would typically query the database for customer orders
        # For now, return empty list

        return []
    except Exception as e:
        print(f"Error getting customer orders: {e}")
        return []

# Customer Phone Verification Endpoints
class PhoneVerificationRequest(BaseModel):
    phone_number: str

class CodeVerificationRequest(BaseModel):
    phone_number: str
    verification_code: str
    session_id: str

@app.post("/customer/send-verification")
async def send_verification_code(request: PhoneVerificationRequest):
    """Send verification code to customer phone number"""
    try:
        phone_number = request.phone_number
        
        # Validate phone number format
        if not phone_number or len(phone_number) < 10:
            raise HTTPException(status_code=400, detail="Invalid phone number format")
        
        # Generate 6-digit verification code
        import random
        verification_code = str(random.randint(100000, 999999))
        
        # Store verification session in Redis (or database)
        session_id = str(uuid.uuid4())
        verification_data = {
            "phone_number": phone_number,
            "code": verification_code,
            "created_at": datetime.utcnow().isoformat(),
            "expires_at": (datetime.utcnow() + timedelta(minutes=10)).isoformat()
        }
        print(f"Verification data: {verification_data}")
        
        # Store in Redis for 10 minutes
        await redis_client.setex(f"verification:{session_id}", 600, json.dumps(verification_data))
        
        # TODO: Integrate with Twilio to send SMS
        # For now, just log the code (in production, send via Twilio)
        print(f"Verification code for {phone_number}: {verification_code}")
        
        return {
            "success": True,
            "session_id": session_id,
            "message": "Verification code sent successfully"
        }
        
    except Exception as e:
        print(f"Error sending verification code: {e}")
        raise HTTPException(status_code=500, detail="Failed to send verification code")

@app.post("/customer/verify-code")
async def verify_phone_code(request: CodeVerificationRequest):
    """Verify phone code and return customer ID"""
    try:
        phone_number = request.phone_number
        verification_code = request.verification_code
        session_id = request.session_id
        print(f"Verifying code received: {verification_code} for session: {session_id}")
        
        # Get verification data from Redis
        verification_data_str = await redis_client.get(f"verification:{session_id}")
        if not verification_data_str:
            raise HTTPException(status_code=400, detail="Verification session expired or invalid")
        
        verification_data = json.loads(verification_data_str)
        
        # Check if code matches
        if verification_data["code"] != verification_code:
            raise HTTPException(status_code=400, detail="Invalid verification code")
        
        # Check if session is expired
        expires_at = datetime.fromisoformat(verification_data["expires_at"])
        print(f"Expires at: {expires_at}")
        if datetime.utcnow() > expires_at:
            await redis_client.delete(f"verification:{session_id}")
            raise HTTPException(status_code=400, detail="Verification code expired")
        
        # Find or create customer by phone number
        customer = customer_module.get_customer_by_phone(phone_number)
        print(f"Customer found with phone number: {phone_number} and customer: {customer}")
        # Clean up verification session
        await redis_client.delete(f"verification:{session_id}")
        
        return {
            "success": True,
            "customer_id": customer["customer_id"],
            "customer_info": customer,
            "message": "Phone verification successful"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error verifying code: {e}")
        raise HTTPException(status_code=500, detail="Failed to verify code")

# Survey endpoints
class SurveySubmissionRequest(BaseModel):
    """Request model for survey submission"""
    order_package_id: str
    customer_id: str
    driver_id: Optional[str] = None
    business_id: str
    target_type: str  # "DRIVER" or "RESTAURANT"
    rating: float  # 1-5 star rating
    comment: Optional[str] = None
    rating_categories: Optional[Dict[str, float]] = None
    is_anonymous: bool = False
    order_total: Optional[float] = None
    delivery_time: Optional[float] = None
    food_quality_score: Optional[float] = None
    delivery_service_score: Optional[float] = None

class SurveyResponse(BaseModel):
    """Response model for survey submission"""
    survey_id: str
    success: bool
    message: str
    survey_data: Optional[Dict] = None

@app.post("/survey/submit", response_model=SurveyResponse)
async def submit_survey(request: Request):
    """Submit a customer survey for driver or restaurant rating"""
    data = await request.json()
    print(f"Submitting survey data: {data}")
    try:
        # Validate rating range
        if not 1.0 <= data.get("rating", 0) <= 5.0:
            raise HTTPException(status_code=400, detail="Rating must be between 1.0 and 5.0")
        
        # Validate target type
        if data.get("target_type", "").upper() not in ["DRIVER", "RESTAURANT"]:
            raise HTTPException(status_code=400, detail="Target type must be DRIVER or RESTAURANT")
        
        # Check if survey already exists for this order and target
        # For anonymous surveys (customer_id is None), we'll allow multiple submissions
        customer_id_for_check = data.get("customer_id")
        if customer_id_for_check and order_module_db.check_survey_exists(data.get("order_package_id", ""), customer_id_for_check, data.get("target_type", "")):
            raise HTTPException(status_code=400, detail="Survey already submitted for this order and target")

        # Get order package details
        order_package = order_module_db.get_order_package(data.get("order_package_id", ""))
        print(f"Order package: {order_package}")    
        if not order_package:
            raise HTTPException(status_code=404, detail="Order package not found")
        
        # Extract customer_id from order package if not provided
        customer_id = data.get("customer_id")
        if not customer_id and order_package:
            # Try to get customer_id from order package customer_info
            if order_package.customer_info and isinstance(order_package.customer_info, dict):
                customer_id = order_package.customer_info.get("customer_id")
            # If still not found, try to get from order_info
            if not customer_id and order_package.order_info and isinstance(order_package.order_info, dict):
                customer_info = order_package.order_info.get("customer_info", {})
                if isinstance(customer_info, dict):
                    customer_id = customer_info.get("customer_id")
        
        # If customer_id is still None, use a default or allow anonymous survey
        if not customer_id:
            customer_id = None  # Allow anonymous surveys
        
        # Create survey object
        survey_data = {
            "order_package_id": data.get("order_package_id", ""),
            "customer_id": customer_id,
            "driver_id": data.get("driver_id", ""),
            "business_id": data.get("business_id", ""),
            "target_type": data.get("target_type", ""),
            "rating": data.get("rating", 0),
            "comment": data.get("comment", ""),
            "rating_categories": data.get("rating_categories", {}),
            "is_anonymous": data.get("is_anonymous", False),
            "order_total": data.get("order_total", 0),
            "delivery_time": data.get("delivery_time", 0),
            "food_quality_score": data.get("food_quality_score", 0),
            "delivery_service_score": data.get("delivery_service_score", 0),
            "survey_source": "CUSTOMER_DASHBOARD",
            "submitted_at": datetime.now()
        }

        print(f"Creating survey with data: {survey_data}")
        survey = Survey(**survey_data)
        survey_id = order_module_db.create_survey(survey)
        print(f"Survey created with ID: {survey_id}")
        
        if survey_id:
            return SurveyResponse(
                survey_id=survey_id,
                success=True,
                message="Survey submitted successfully",
                survey_data=survey.model_dump()
            )
        else:
            raise HTTPException(status_code=500, detail="Failed to create survey")
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error submitting survey: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/survey/order/{order_package_id}")
async def get_order_surveys(order_package_id: str):
    """Get all surveys for a specific order"""
    try:
        surveys = order_module_db.get_surveys_by_order(order_package_id)
        return {
            "order_package_id": order_package_id,
            "surveys": [survey.model_dump() for survey in surveys]
        }
    except Exception as e:
        print(f"Error getting order surveys: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/survey/customer/{customer_id}")
async def get_customer_surveys(customer_id: str, limit: int = 50):
    """Get all surveys submitted by a customer"""
    try:
        surveys = order_module_db.get_surveys_by_customer(customer_id, limit)
        return {
            "customer_id": customer_id,
            "surveys": [survey.model_dump() for survey in surveys]
        }
    except Exception as e:
        print(f"Error getting customer surveys: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/survey/driver/{driver_id}")
async def get_driver_surveys(driver_id: str, limit: int = 50):
    """Get all surveys for a specific driver"""
    try:
        surveys = order_module_db.get_driver_surveys(driver_id, limit)
        return {
            "driver_id": driver_id,
            "surveys": [survey.model_dump() for survey in surveys]
        }
    except Exception as e:
        print(f"Error getting driver surveys: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/survey/restaurant/{business_id}")
async def get_restaurant_surveys(business_id: str, limit: int = 50):
    """Get all surveys for a specific restaurant"""
    try:
        surveys = order_module_db.get_restaurant_surveys(business_id, limit)
        return {
            "business_id": business_id,
            "surveys": [survey.model_dump() for survey in surveys]
        }
    except Exception as e:
        print(f"Error getting restaurant surveys: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/survey/driver/{driver_id}/summary")
async def get_driver_rating_summary(driver_id: str):
    """Get rating summary for a driver"""
    try:
        summary = order_module_db.get_driver_rating_summary(driver_id)
        return summary.model_dump()
    except Exception as e:
        print(f"Error getting driver rating summary: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/survey/restaurant/{business_id}/summary")
async def get_restaurant_rating_summary(business_id: str):
    """Get rating summary for a restaurant"""
    try:
        summary = order_module_db.get_restaurant_rating_summary(business_id)
        return summary.model_dump()
    except Exception as e:
        print(f"Error getting restaurant rating summary: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/survey/{survey_id}")
async def get_survey_by_id(survey_id: str):
    """Get a specific survey by ID"""
    try:
        survey = order_module_db.get_survey_by_id(survey_id)
        if survey:
            return survey.model_dump()
        else:
            raise HTTPException(status_code=404, detail="Survey not found")
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error getting survey by ID: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/order/restaurant-initiate-cancellation")
async def restaurant_initiate_cancellation(request: Request):
    """Handle restaurant-initiated order cancellation"""
    try:
        data = await request.json()
        print(f"Restaurant cancellation data: {data}")
        order_package_id = data.get("order_package_id")
        business_id = data.get("business_id")
        region_id = data.get("region_id")
        cancellation_reason = data.get("cancellation_reason")
        order_total = data.get("order_total")
        time_since_order = data.get("time_since_order", 0)
        customer_id = data.get("customer_id")
        restaurant_notes = data.get("restaurant_notes", "")
        
        if not order_package_id or not business_id or not cancellation_reason:
            return {"success": False, "message": "Invalid request data"}
        
        # Get the order package
        order_package = order_module_db.get_order_package(order_package_id)
        if not order_package:
            return {"success": False, "message": "Order not found"}      
        
        # Calculate refund (full refund for restaurant-initiated cancellation)
        refund_amount = order_total
        refund_reason = f"Restaurant cancelled order: {cancellation_reason}"
        
        # Process refund through Stripe
        try:
            # From order_module_db, get the payment transaction for the order
            payment_transaction = order_module_db.get_payment_transaction_by_order_package_id(order_package_id)
            print(f"Payment transaction: {payment_transaction}")
            if not payment_transaction:
                return {"success": False, "message": "Payment transaction not found"}
            # Use processor_transaction_id (Stripe payment intent ID) instead of payment_transaction_id
            stripe_transaction_id = payment_transaction.processor_transaction_id
            print(f"Using Stripe transaction ID: {stripe_transaction_id}")
            
            # For Stripe refunds, we need to get the charge ID from the payment intent first
            # since we're passing a payment intent ID, not a charge ID
            # Use a valid Stripe refund reason
            stripe_refund_reason = "requested_by_customer"  # Valid Stripe refund reason
            
            # First, get the charge ID from the payment intent to check available refund amount
            import stripe
            payment_intent = stripe.PaymentIntent.retrieve(stripe_transaction_id)
            charges = stripe.Charge.list(payment_intent=stripe_transaction_id)
            
            if charges.data:
                charge = charges.data[0]  # Get the first charge
                total_charge_amount = charge.amount / 100  # Convert from cents to dollars
                already_refunded = charge.amount_refunded / 100  # Convert from cents to dollars
                remaining_refundable = total_charge_amount - already_refunded
                
                print(f"Charge total: ${total_charge_amount}")
                print(f"Already refunded: ${already_refunded}")
                print(f"Remaining refundable: ${remaining_refundable}")
                print(f"Requested refund: ${refund_amount}")
                
                # Use the smaller of the requested amount or available amount
                actual_refund_amount = min(refund_amount, remaining_refundable)
                if actual_refund_amount < refund_amount:
                    print(f"Adjusting refund amount from ${refund_amount} to ${actual_refund_amount}")
                    refund_amount = actual_refund_amount  # Update the refund amount for the rest of the process
            else:
                print("No charges found for payment intent")
            
            refund_success, refund_result = await process_stripe_refund_from_payment_intent(stripe_transaction_id, refund_amount, stripe_refund_reason)
            print(f"Refund success: {refund_success}")
            print(f"Refund result: {refund_result}")
            if not refund_success:
                return {"success": False, "message": f"Refund failed: {refund_result}"}
        except Exception as e:
            return {"success": False, "message": f"Error processing refund: {str(e)}"}
        
        # Create refund transaction record with Stripe data
        refund_transaction = RefundTransaction(
            refund_id=str(uuid.uuid4()),
            payment_transaction_id=payment_transaction.payment_transaction_id,
            delivery_transaction_id=order_package_id,  # Use order_package_id as delivery_transaction_id
            order_package_id=order_package_id,
            
            # Stripe refund fields
            stripe_refund_id=refund_result.get("id"),
            stripe_charge_id=refund_result.get("charge"),
            stripe_payment_intent_id=refund_result.get("payment_intent"),
            stripe_balance_transaction_id=refund_result.get("balance_transaction"),
            
            # Refund details
            refund_amount=refund_amount,
            refund_reason=refund_reason,
            stripe_reason=refund_result.get("reason"),
            currency=refund_result.get("currency", "usd"),
            
            # Status
            status="succeeded",
            processed_at=datetime.utcnow(),
            stripe_created=refund_result.get("created"),
            
            # Stripe metadata
            stripe_metadata=refund_result.get("metadata"),
            stripe_destination_details=refund_result.get("destination_details"),
            
            # Metadata
            notes=f"Restaurant-initiated cancellation: {cancellation_reason}"
        )
        
        # Create the refund transaction in the database
        refund_id = order_module_db.create_refund_transaction(refund_transaction)
        print(f"Refund transaction created with ID: {refund_id}")
        # Create accounting entry for refund
        accounting_entry = AccountingEntry(
            entry_id=str(uuid.uuid4()),
            delivery_transaction_id=order_package_id,  # Use order_package_id as delivery_transaction_id
            payment_transaction_id=payment_transaction.payment_transaction_id,
            debit_account="accounts_receivable",  # Debit accounts receivable (customer owes less)
            credit_account="revenue",  # Credit revenue (reduce revenue)
            debit_amount=refund_amount,  # Amount to debit from accounts receivable
            credit_amount=refund_amount,  # Amount to credit to revenue
            entry_type="refund",
            description=f"Restaurant-initiated cancellation refund: {cancellation_reason}",
            notes=restaurant_notes
        )
        result = order_module_db.create_accounting_entry(accounting_entry)
        print(f"Accounting entry created with ID: {result}")
        
        # Update order status to cancelled
        order_module_db.update_order_package(order_package_id, {
            "package_status": "CANCELLED",
            "order_status": "CANCELLED"
        })
        
        # Add cancellation log
        cancellation_log = OrderPackageLogEntry(
            log_id=str(uuid.uuid4()),
            timestamp=datetime.utcnow(),
            event_source="RESTAURANT",
            event_source_id=business_id,
            event_source_name="Restaurant Dashboard",
            order_status="ORDER_CANCELLED",
            package_status="CANCELLED",
            event_notes=f"Restaurant cancelled order: {cancellation_reason}",
            event_metadata={
                "cancellation_reason": cancellation_reason,
                "refund_amount": refund_amount,
                "restaurant_notes": restaurant_notes,
                "time_since_order": time_since_order
            }
        )
        result = order_module_db.add_package_log_entry(order_package_id, cancellation_log)
        print(f"Package log entry created with ID: {result}")
        
        # Notify control panel about restaurant cancellation
        control_panel_message = {
            "message_type": "restaurant_cancellation",
            "data": {
                "order_package_id": order_package_id,
                "business_id": business_id,
                "customer_id": customer_id,
                "region_id": region_id,
                "cancellation_reason": cancellation_reason,
                "refund_amount": refund_amount,
                "restaurant_notes": restaurant_notes,
                "time_since_order": time_since_order,
                "order_total": order_total,
                "package_status": "CANCELLED",
                "order_status": "CANCELLED",
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
        # Publish to control panel channel
        await redis_client.publish(f"{region_id}:order_update", json.dumps(control_panel_message))
        print(f"Control panel message published to {region_id}:order_update with result: {result}")
        # Notify customer about cancellation
        customer_message = {
            "message_type": "restaurant_cancellation_notification",
            "data": {
                "order_package_id": order_package_id,
                "business_id": business_id,
                "region_id": region_id,
                "customer_id": customer_id,
                "cancellation_reason": cancellation_reason,
                "refund_amount": refund_amount,
                "restaurant_notes": restaurant_notes,
                "order_total": order_total,
                "package_status": "CANCELLED",
                "order_status": "CANCELLED",
                "timestamp": datetime.utcnow().isoformat()
            }
        }
        
        # Publish to customer channel if customer_id is available
        await redis_client.publish(f"order_tracking:{order_package_id}", json.dumps(customer_message))
        
        return {
            "success": True,
            "message": "Order cancelled successfully",
            "refund_amount": refund_amount,
            "cancellation_reason": cancellation_reason
        }
        
    except Exception as e:
        return {"success": False, "message": f"Error processing restaurant cancellation: {str(e)}"}

# Helper functions for enhanced logistics
def calculate_package_size_from_order(order_items: List[Dict]) -> PackageSize:
    """Calculate package size based on order items"""
    total_weight = 0.0
    max_width = 10.0
    max_height = 10.0
    max_length = 10.0
    
    for item in order_items:
        # Estimate weight based on item type and quantity
        quantity = item.get("quantity", 1)
        item_weight = estimate_item_weight(item.get("name", ""), quantity)
        total_weight += item_weight
        
        # Estimate dimensions based on item type
        item_dimensions = estimate_item_dimensions(item.get("name", ""), quantity)
        max_width = max(max_width, item_dimensions["width"])
        max_height = max(max_height, item_dimensions["height"])
        max_length = max(max_length, item_dimensions["length"])
    
    return PackageSize(
        width=max_width,
        height=max_height,
        length=max_length,
        weight=max(total_weight, 1.0)  # Minimum 1kg
    )

def estimate_item_weight(item_name: str, quantity: int) -> float:
    """Estimate weight of an item based on its name"""
    item_name_lower = item_name.lower()
    
    # Weight estimates in kg
    if any(word in item_name_lower for word in ["drink", "beverage", "soda", "juice"]):
        return 0.5 * quantity
    elif any(word in item_name_lower for word in ["burger", "sandwich", "wrap"]):
        return 0.3 * quantity
    elif any(word in item_name_lower for word in ["pizza", "large"]):
        return 0.8 * quantity
    elif any(word in item_name_lower for word in ["salad", "small"]):
        return 0.2 * quantity
    elif any(word in item_name_lower for word in ["dessert", "cake", "ice cream"]):
        return 0.3 * quantity
    else:
        return 0.4 * quantity  # Default estimate

def estimate_item_dimensions(item_name: str, quantity: int) -> Dict[str, float]:
    """Estimate dimensions of an item based on its name"""
    item_name_lower = item_name.lower()
    
    # Dimension estimates in cm
    if any(word in item_name_lower for word in ["drink", "beverage", "soda", "juice"]):
        return {"width": 8.0, "height": 15.0, "length": 8.0}
    elif any(word in item_name_lower for word in ["burger", "sandwich", "wrap"]):
        return {"width": 12.0, "height": 8.0, "length": 12.0}
    elif any(word in item_name_lower for word in ["pizza", "large"]):
        return {"width": 35.0, "height": 5.0, "length": 35.0}
    elif any(word in item_name_lower for word in ["salad", "small"]):
        return {"width": 10.0, "height": 8.0, "length": 10.0}
    elif any(word in item_name_lower for word in ["dessert", "cake", "ice cream"]):
        return {"width": 10.0, "height": 10.0, "length": 10.0}
    else:
        return {"width": 12.0, "height": 8.0, "length": 12.0}  # Default estimate

def calculate_order_priority(order_dict: Dict) -> int:
    """Calculate order priority based on various factors"""
    priority = 0
    
    # Higher priority for premium customers
    customer_info = order_dict.get("customer_info", {})
    if customer_info.get("is_premium", False):
        priority += 3
    
    # Higher priority for larger orders
    total_amount = order_dict.get("total_amount", 0)
    if total_amount > 50:
        priority += 2
    elif total_amount > 25:
        priority += 1
    
    # Higher priority for urgent orders
    if order_dict.get("is_urgent", False):
        priority += 5
    
    # Higher priority for delivery vs pickup
    if order_dict.get("order_type") in ["delivery", "online_delivery"]:
        priority += 1
    
    return min(priority, 10)  # Cap at 10

def calculate_estimated_delivery_time(pickup_location: Dict, delivery_location: Dict, order_dict: Dict) -> Optional[datetime]:
    """Calculate estimated delivery time based on distance and order complexity"""
    try:
        # Calculate distance
        pickup_coords = (pickup_location["lat"], pickup_location["lng"])
        delivery_coords = (delivery_location["lat"], delivery_location["lng"])
        distance_km = geodesic(pickup_coords, delivery_coords).kilometers
        
        # Base delivery time: 30 minutes for preparation + travel time
        base_time = 30  # minutes
        
        # Add travel time (assuming 20 km/h average speed in city)
        travel_time = (distance_km / 20) * 60  # Convert to minutes
        
        # Add time based on order complexity
        order_items = order_dict.get("order_items", [])
        preparation_time = len(order_items) * 2  # 2 minutes per item
        
        total_minutes = base_time + travel_time + preparation_time
        
        # Return estimated delivery time
        return datetime.now() + timedelta(minutes=total_minutes)
    except Exception as e:
        print(f"Error calculating delivery time: {e}")
        return None

def calculate_estimated_pickup_time(order_dict: Dict) -> Optional[datetime]:
    """Calculate estimated pickup time based on order complexity"""
    try:
        # Base preparation time: 20 minutes
        base_time = 20  # minutes
        
        # Add time based on order complexity
        order_items = order_dict.get("order_items", [])
        preparation_time = len(order_items) * 2  # 2 minutes per item
        
        total_minutes = base_time + preparation_time
        
        # Return estimated pickup time
        return datetime.now() + timedelta(minutes=total_minutes)
    except Exception as e:
        print(f"Error calculating pickup time: {e}")
        return None
