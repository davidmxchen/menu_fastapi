from langchain_openai import ChatOpenAI
from langchain.prompts import ChatPromptTemplate
from dotenv import load_dotenv
import os

load_dotenv()

openai_api_key = os.environ.get("OPENAI_API_KEY")

print("OpenAI API key loaded:", openai_api_key)

# Prompt template for processing the image
prompt_template = """
You are given an image to process. Your task is to extract structured data from the image in JSON format.
Image: {image}. Given a menu image as uploaded here, I want you to read all text from image and produce a JSON data from the image menu, 
Items and category of this menu is arranged in column(s), read text from menu image column by column from left to right. 
Menu start with Category, each category has items, the category are on the middle with upper case words, if there is smaller line under the category,
it's the description of the category. Menu item are line by line, some menu item occupy two line. the menu item start with item name in Chinese, 
then item name in English, then price for the price of the item such as Pt. or Qt., the dot lines between name and price can be ignored, 
if only one price under Pt. or Qt. the item has only one size with the price, Some item has smaller text underneath,
that the description of the item. After read the text from image, you are to produce json data format like this 
[ {{ "category":"soup", "description": "", "item":[{{"name": {{"zh": "Chinese character name", "en": "Wonton Soup"}}, "description":"item desc", 
"price": {{"Pt":"3.25", "Qt": "5.95"}} }}, {{...}},...]}} ...], the JSON structure is a list of category, the category contains category name 
and description, each category contains a list of menu items, each item JSON has name in English(en) and Chinese(zh) format,
description, size and price with size.
"""
prompt = ChatPromptTemplate.from_template(prompt_template)

# Initialize ChatOpenAI
llm = ChatOpenAI(
    openai_api_key=openai_api_key,
    temperature=0
)

# Process image
async def process_image_openai(image_bytes):
    chain = prompt | llm
    result = await chain.ainvoke({"image": image_bytes})
    return result.content

# Export the function
__all__ = ['process_image_openai']
