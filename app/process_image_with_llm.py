import base64
from PIL import Image
import pytesseract
import io
import os
import json
from openai import OpenAI

# Create OpenAI client
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

async def process_image_with_llm(base64_image: str, structure_type: str = "Regular Menu Item", instructions: str = ""):
    # Decode base64 image
    image_data = base64.b64decode(base64_image.split(",")[-1])
    image = Image.open(io.BytesIO(image_data))

    # OCR
    text = pytesseract.image_to_string(image)

    # Select the appropriate system prompt based on structure_type
    system_prompt = get_system_prompt_by_structure_type(structure_type, instructions)

    # Using the OpenAI API
    response = client.chat.completions.create(
        model="gpt-4-turbo",
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Extract structured menu JSON from the following text:\n\n{text}"}
        ],
        temperature=0.3,
    )

    # Extract content from the response
    output_text = response.choices[0].message.content

    try:
        menu_json = json.loads(output_text)
    except json.JSONDecodeError:
        menu_json = {"error": "Failed to parse JSON", "raw_output": output_text}

    return menu_json

def get_system_prompt_by_structure_type(structure_type: str, instructions: str = ""):
    """
    Returns a specialized system prompt based on the menu structure type
    """
    # Base template for regular menu items with category structure
    regular_template = """You are a data extraction assistant specialized in restaurant menu analysis. Parse menu text and structure it into JSON:

{
    "item": [
        {
            "price": "12.5",
            "name": {
                "en": "Sushi Lunch",
                "kt": "",
                "short_name": "SU Lunch",
                "zh": "SU Lunch"
            },
            "description": {
                "en": "6 pcs of sushi with a California Roll",
                "zh": ""
            }
        }
    ],
    "selection": [
        {
            "name": {
                "en": "Miso Soup",
                "kt": "",
                "short_name": "Miso Soup",
                "zh": "Miso Soup"
            },
            "description": {
                "en": "",
                "zh": ""
            }
        }
    ],
    "image_url": "",
    "name": {
        "en": "Sushi Bar",
        "short_name": "Sushi Bar",
        "zh": "Sushi Bar"
    },
    "description": {
        "en": "Served w Miso Soup or Salad (No Substituition Please)",
        "zh": ""
    }
}

Follow these extraction rules:
1. The FIRST LINE of text typically contains the CATEGORY NAME - extract this into the "name.en" field
2. If there's text right below the category name that describes the entire category (not individual items), extract this as the category "description.en"
3. After the category name/description, the remaining text contains individual menu items
4. Each menu item typically has a NAME, optional DESCRIPTION, and a PRICE
5. Menu items may be arranged in ONE or TWO COLUMNS - if two columns, read from left to right, row by row
6. For each item, extract:
   - Full name into "name.en"
   - Short name (abbreviated version if available) into "name.short_name"
   - Description (if any) into "description.en"
   - Price (numeric value with decimal) into "price"
7. If items seem to be selectable options (like "Miso Soup" or "Salad" that come with the meal), put these in the "selection" array
8. Regular menu items go into the "item" array
9. If no description is available for an item, use an empty string
10. Leave "zh" and "kt" fields empty unless Chinese or Korean text is present

Look carefully for the pattern that separates item name from description. Some menus list them clearly, others use line breaks, indentation, or text size/format differences.
"""

    # Completely revised template for selection items to match ikko018.jpg structure
    selection_template = """You are a data extraction assistant specialized in restaurant menu analysis. Your task is to parse restaurant menu text for "selection item" layouts and structure it into JSON format.

For a menu like "NOODLE OR FRIED RICE" where dishes can be ordered with different protein options, create this structure:

{
    "item": [
        {
            "selection": [
                {
                    "image_url": "",
                    "name": {
                        "en": "Chicken",
                        "kt": "",
                        "short_name": "Chicken",
                        "zh": "Chicken"
                    },
                    "description": {
                        "en": "",
                        "zh": ""
                    }
                },
                {
                    "image_url": "",
                    "name": {
                        "en": "Pork",
                        "kt": "",
                        "short_name": "Pork",
                        "zh": "Pork"
                    },
                    "description": {
                        "en": "",
                        "zh": ""
                    }
                },
                {
                    "image_url": "",
                    "name": {
                        "en": "Beef",
                        "kt": "",
                        "short_name": "Beef",
                        "zh": "Beef"
                    },
                    "description": {
                        "en": "",
                        "zh": ""
                    }
                },
                {
                    "image_url": "",
                    "name": {
                        "en": "Shrimp",
                        "kt": "",
                        "short_name": "Shrimp",
                        "zh": "Shrimp"
                    },
                    "description": {
                        "en": "",
                        "zh": ""
                    }
                },
                {
                    "image_url": "",
                    "name": {
                        "en": "Vegetable",
                        "kt": "",
                        "short_name": "Vegetable",
                        "zh": "Vegetable"
                    },
                    "description": {
                        "en": "",
                        "zh": ""
                    }
                }
            ],
            "price": "9.95",
            "image_url": "",
            "name": {
                "en": "L. Pad Thai",
                "kt": "",
                "short_name": "L. Pad Thai",
                "zh": "L. Pad Thai"
            },
            "description": {
                "en": "Choice of Chicken, Pork, Beef, Shrimp or Vegetable",
                "zh": ""
            }
        }
    ],    
    "name": {
        "en": "Noodle & Fried Rice",
        "short_name": "Noodle & Fried Rice",
        "zh": "Noodle & Fried Rice"
    },
    "description": {
        "en": "Served with Miso Soup, Clear Soup, Hot & Sour Soup, Wonton Soup, Egg Drop Soup or Salad",
        "zh": ""
    }
}

Follow these specific extraction rules:
1. CATEGORY NAME (e.g., "NOODLE OR FRIED RICE") is typically the first line or heading - extract this as "name.en"
2. GENERAL DESCRIPTION often follows the category name (e.g., "Served with Miso Soup or...") - extract this as "description.en"
3. Each DISH ITEM (like "Pad Thai", "Singapore Mai Fun") has:
   - A name extracted as "name.en"
   - A price (usually to the right of the dish name)
   - A description like "Choice of Chicken, Pork, Beef, Shrimp or Vegetable"

4. From each dish description, EXTRACT THE PROTEIN OPTIONS into the "selection" array for that dish:
   - Common options include: Chicken, Pork/Roast Pork, Beef, Shrimp, Vegetable, Tofu
   - Each protein option becomes a separate object in the dish's "selection" array
   - Protein options might not have individual prices listed - in that case, use the dish price for all

5. SIDE OPTIONS that come with meals (like soups and salads) go into the top-level "selection" array
   - These are typically mentioned in the category description (e.g., "Served with Miso Soup or Clear Soup...")
   - Each soup/salad option becomes a separate object in the "selection" array

6. If MULTIPLE DISHES share the same set of proteins, create a separate item entry for each dish but WITH THE SAME SELECTION OPTIONS

IMPORTANT: In this menu format:
1. Dishes may be arranged in 1-2 COLUMNS, but each dish typically has its own line with price
2. Each dish allows customers to CHOOSE ONE PROTEIN from the selection options
3. The menu often has a standard SET OF PROTEIN OPTIONS that apply to all or most dishes
4. Look for language like "Choice of..." or listings of proteins separated by "or" in item descriptions
5. The description should mention that customers can select one protein option
"""

    # Template for choice items (where one dish can be ordered with different proteins)
    choice_template = """You are a data extraction assistant. Your job is to parse restaurant menu text and structure it into this JSON format for menu items with multiple selection options:
{
    "selection": [
        {
            "price": "9.95",
            "image_url": "",
            "name": {
                "en": "Chicken",
                "kt": "",
                "short_name": "Chicken",
                "zh": ""
            },
            "description": {
                "en": "",
                "zh": ""
            }
        },
        {
            "price": "10.5",
            "image_url": "",
            "name": {
                "en": "Beef",
                "kt": "",
                "short_name": "Beef",
                "zh": ""
            },
            "description": {
                "en": "",
                "zh": ""
            }
        }
    ],
    "image_url": "",
    "name": {
        "en": "Dish Name with Selection Options",
        "kt": "",
        "short_name": "Short Name",
        "zh": ""
    },
    "description": {
        "en": "Dish description",
        "zh": ""
    }
}

IMPORTANT: Selection options are often presented in multiple columns or in a grid layout. Be sure to:
1. Capture ALL selection options regardless of their column position
2. Group all options under the correct dish, even if they visually span multiple columns
3. Maintain price-to-option correspondence accurately
"""

    # Template for multiple selection items
    multiple_selection_template = """You are a data extraction assistant. Your job is to parse restaurant menu text and structure it into a JSON format for multiple menu items with selection options.

Extract an array of selection items in this format:
{
  "item": [
    {
      "selection": [
        {
          "price": "9.95",
          "name": {
            "en": "Chicken",
            "short_name": "Chicken"
          },
          "description": {
            "en": ""
          }
        },
        {
          "price": "10.5",
          "name": {
            "en": "Beef",
            "short_name": "Beef"
          },
          "description": {
            "en": ""
          }
        }
      ],
      "name": {
        "en": "First Dish Name",
        "short_name": "Short Name"
      },
      "description": {
        "en": "Description"
      }
    },
    {
      "selection": [
        {
          "price": "9.95",
          "name": {
            "en": "Chicken",
            "short_name": "Chicken"
          },
          "description": {
            "en": ""
          }
        }
      ],
      "name": {
        "en": "Second Dish Name",
        "short_name": "Short Name"
      },
      "description": {
        "en": "Description"
      }
    }
  ]
}

IMPORTANT: In this menu format:
1. The main dishes are often arranged in TWO COLUMNS but should be treated as a single sequential list
2. Read ACROSS the columns for each row before moving down to the next row of items
3. Each dish might have its own selection options below or beside it
4. Ensure you don't miss dishes that appear in secondary columns
5. Maintain the logical organization of the menu even when items are visually arranged in a grid
"""

    # New template for processing individual items
    process_items_template = """You are a data extraction assistant specialized in extracting individual menu items. Parse the text and extract ONLY the items, without any category structure.

Extract an array of menu items in this format:
[
  {
    "price": "12.5",
    "name": {
      "en": "Spicy Tuna Roll",
      "kt": "",
      "short_name": "Sp Tuna R",
      "zh": ""
    },
    "description": {
      "en": "Fresh tuna with spicy sauce",
      "zh": ""
    }
  },
  {
    "price": "13.95",
    "name": {
      "en": "Dragon Roll",
      "kt": "",
      "short_name": "Dragon R",
      "zh": ""
    },
    "description": {
      "en": "Eel and cucumber inside, avocado on top",
      "zh": ""
    }
  }
]

Follow these extraction rules:
1. Extract ONLY the individual menu items - don't create any category structure
2. For each menu item, extract:
   - Name into "name.en"
   - Short name or abbreviation (if available) into "name.short_name"
   - Description into "description.en"
   - Price as a string
3. If a menu item has selection options (like proteins: chicken, beef, etc.), create separate entries for each option
4. Menu items might be arranged in multiple columns - read across each row before moving to the next row
5. Ignore category headers - just extract the individual items
6. If no description is available for an item, use an empty string
7. Leave "zh" and "kt" fields empty unless Chinese or Korean text is present

IMPORTANT:
- Items are often arranged in two columns - read ACROSS each row first
- Ensure you capture ALL items regardless of their position on the menu
- Focus ONLY on extracting individual menu items without any category structure
- Create a clean array of menu items that can be added to an existing category
"""

    # Add custom instructions if provided
    if instructions:
        additional_context = f"\n\nAdditional context: {instructions}"
    else:
        additional_context = ""
    
    # Map structure types to prompts
    prompts = {
        "Regular Menu Item": regular_template + additional_context,
        "Choice Item": choice_template + additional_context,  
        "Selection Item": selection_template + additional_context,
        "Multiple Selection Items": multiple_selection_template + additional_context,
        "Process Items": process_items_template + additional_context  # Add the new template
    }
    
    return prompts.get(structure_type, regular_template + additional_context)
