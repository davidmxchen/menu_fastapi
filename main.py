# Restaurant Connection Endpoints
@app.get("/restaurant/info/{business_id}")
async def get_restaurant_info(business_id: str):
    """Get restaurant information including business details and menu"""
    try:
        # Get restaurant info from database
        restaurant = await get_restaurant_by_id(business_id)
        if not restaurant:
            raise HTTPException(status_code=404, detail="Restaurant not found")
        
        return {
            "name": restaurant.name,
            "address": restaurant.address,
            "latitude": restaurant.latitude,
            "longitude": restaurant.longitude,
            "phone": restaurant.phone,
            "menu": restaurant.menu
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/restaurant/orders/{business_id}")
async def get_restaurant_orders(business_id: str):
    """Get all orders for a restaurant"""
    try:
        # Get orders from database
        orders = await get_restaurant_orders(business_id)
        return {"orders": orders}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/restaurant/order/{order_id}")
async def get_order_details(order_id: str):
    """Get detailed information about a specific order"""
    try:
        # Get order details from database
        order = await get_order_by_id(order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")
        
        return order
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/restaurant/order/{order_id}/status")
async def update_order_status(order_id: str, status_update: dict):
    """Update the status of an order"""
    try:
        # Update order status in database
        success = await update_order_status_db(order_id, status_update["status"])
        if not success:
            raise HTTPException(status_code=404, detail="Order not found")
        
        # Notify relevant parties through WebSocket
        await notify_order_status_update(order_id, status_update["status"])
        
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/restaurant/stats/{business_id}")
async def get_restaurant_stats(business_id: str):
    """Get restaurant statistics for the current day"""
    try:
        # Get stats from database
        stats = await get_restaurant_stats_db(business_id)
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# WebSocket endpoint for restaurant connection
@app.websocket("/ws/restaurant/{business_id}")
async def restaurant_websocket(websocket: WebSocket, business_id: str):
    """WebSocket connection for real-time restaurant updates"""
    await websocket.accept()
    try:
        # Add restaurant to active connections
        active_restaurants[business_id] = websocket
        
        while True:
            # Receive messages from restaurant
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Handle different message types
            if message["type"] == "order_status_update":
                # Update order status and notify relevant parties
                await handle_restaurant_order_update(message["data"])
            elif message["type"] == "delivery_request":
                # Handle delivery request and assign driver
                await handle_delivery_request(message["data"])
            
    except WebSocketDisconnect:
        # Remove restaurant from active connections
        active_restaurants.pop(business_id, None)
    except Exception as e:
        print(f"Error in restaurant WebSocket: {str(e)}")
        await websocket.close()

# Helper functions for restaurant endpoints
async def get_restaurant_by_id(business_id: str):
    """Get restaurant information from database"""
    # Implement database query
    pass

async def get_restaurant_orders(business_id: str):
    """Get all orders for a restaurant from database"""
    # Implement database query
    pass

async def get_order_by_id(order_id: str):
    """Get order details from database"""
    # Implement database query
    pass

async def update_order_status_db(order_id: str, status: str):
    """Update order status in database"""
    # Implement database update
    pass

async def get_restaurant_stats_db(business_id: str):
    """Get restaurant statistics from database"""
    # Implement database query
    pass

async def notify_order_status_update(order_id: str, status: str):
    """Notify relevant parties about order status update"""
    # Get order details
    order = await get_order_by_id(order_id)
    if not order:
        return
    
    # Notify customer
    if order["customer_id"] in active_customers:
        await active_customers[order["customer_id"]].send_json({
            "type": "order_status_update",
            "data": {
                "order_id": order_id,
                "status": status
            }
        })
    
    # Notify driver if assigned
    if order.get("driver_id") and order["driver_id"] in active_drivers:
        await active_drivers[order["driver_id"]].send_json({
            "type": "order_status_update",
            "data": {
                "order_id": order_id,
                "status": status
            }
        })

async def handle_restaurant_order_update(data: dict):
    """Handle order status update from restaurant"""
    # Update order status
    success = await update_order_status_db(data["order_id"], data["status"])
    if not success:
        return
    
    # Notify relevant parties
    await notify_order_status_update(data["order_id"], data["status"])

async def handle_delivery_request(data: dict):
    """Handle delivery request from restaurant"""
    # Find available driver
    driver = await find_available_driver(data["region_id"])
    if not driver:
        # Notify restaurant that no driver is available
        if data["business_id"] in active_restaurants:
            await active_restaurants[data["business_id"]].send_json({
                "type": "delivery_response",
                "data": {
                    "order_id": data["order_id"],
                    "status": "no_driver_available"
                }
            })
        return
    
    # Assign driver to order
    success = await assign_driver_to_order(data["order_id"], driver["driver_id"])
    if not success:
        return
    
    # Notify driver
    if driver["driver_id"] in active_drivers:
        await active_drivers[driver["driver_id"]].send_json({
            "type": "new_delivery",
            "data": {
                "order_id": data["order_id"],
                "pickup_location": data["pickup_location"],
                "delivery_location": data["delivery_location"]
            }
        })
    
    # Notify restaurant
    if data["business_id"] in active_restaurants:
        await active_restaurants[data["business_id"]].send_json({
            "type": "delivery_response",
            "data": {
                "order_id": data["order_id"],
                "status": "driver_assigned",
                "driver_id": driver["driver_id"],
                "driver_name": driver["name"]
            }
        }) 