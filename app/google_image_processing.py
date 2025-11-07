from google.cloud import vision
import json

# Initialize Google Vision client
client = vision.ImageAnnotatorClient()

async def process_image_google(image_bytes):
    # Load image for processing
    image = vision.Image(content=image_bytes)

    # Perform text detection
    response = client.text_detection(image=image)
    annotations = response.text_annotations

    if not annotations:
        return {"error": "No text detected"}

    # Extract the detected text
    raw_text = annotations[0].description

    # Custom parsing logic based on the provided instruction
    # Assuming text is split column by column, with categories, descriptions, and items identified
    categories = []
    current_category = None

    for line in raw_text.split("\n"):
        if line.isupper():  # Category name
            if current_category:
                categories.append(current_category)
            current_category = {"category": line, "description": "", "items": []}
        elif current_category and not current_category["description"]:  # Category description
            current_category["description"] = line
        elif current_category:  # Menu item
            parts = line.split(" ")
            if len(parts) > 2:
                item_name_zh = parts[0]
                item_name_en = parts[1]
                item_price = parts[2:]
                current_category["items"].append({
                    "name": {"zh": item_name_zh, "en": item_name_en},
                    "description": "",
                    "price": {size: price for size, price in zip(["Pt", "Qt"], item_price)}
                })
    if current_category:
        categories.append(current_category)

    # Convert to JSON
    json_result = json.dumps(categories, ensure_ascii=False, indent=2)
    return json_result

# Export the function
__all__ = ['process_image_google']
