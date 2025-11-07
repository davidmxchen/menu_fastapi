/**
 * Item Element Handler - Utility module to help with item saving and deletion
 * 
 * This file provides functions to properly find and update items within a 
 * menu structure when the item editor saves or deletes items.
 */

/**
 * Finds the parent category of an item within the menu structure
 * @param {Array} categories - The array of categories to search in
 * @param {Object} item - The item to find
 * @returns {Object|null} The parent category or null if not found
 */
function findParentCategory(categories, item) {
  if (!categories || !Array.isArray(categories)) return null;
  
  for (const category of categories) {
    // Check if this is a regular category with items
    if (category.item && Array.isArray(category.item)) {
      // Check if the item is in this category
      const foundItem = category.item.find(catItem => {
        // Direct reference comparison
        if (catItem === item) return true;
        
        // ID comparison if available
        if (catItem.id && item.id && catItem.id === item.id) return true;
        
        // Name comparison (primary way items are identified in this app)
        if (catItem.name && item.name) {
          // Check English name (most common identifier)
          if (catItem.name.en && item.name.en && catItem.name.en === item.name.en) {
            // If price also matches, we're very confident it's the same item
            if (catItem.price === item.price) {
              return true;
            }
            // If there's just one item with this name in the category, it's probably the one
            const sameNameItems = category.item.filter(i => 
              i.name.en === item.name.en
            );
            if (sameNameItems.length === 1) {
              return true;
            }
          }
          
          // Check other language keys as well
          for (const langKey in catItem.name) {
            if (catItem.name[langKey] && item.name[langKey] && 
                catItem.name[langKey] === item.name[langKey]) {
              return true;
            }
          }
        }
        
        // JSON string comparison as last resort
        try {
          const catItemStr = JSON.stringify(catItem);
          const itemStr = JSON.stringify(item);
          return catItemStr === itemStr;
        } catch (e) {
          console.log("JSON stringify comparison failed:", e);
          return false;
        }
      });
      
      if (foundItem) {
        return category;
      }
    }
    
    // Check if this is a group category
    if (category.group_category && Array.isArray(category.group_category)) {
      // Recursively search in subcategories
      const result = findParentCategory(category.group_category, item);
      if (result) {
        return result;
      }
    }
  }
  
  return null; // Item not found in any category
}

/**
 * Updates an item within the menu structure
 * @param {Object} menuData - The menu data structure
 * @param {Object} oldItem - The original item before update
 * @param {Object} newItem - The updated item data
 * @returns {boolean} True if update was successful
 */
function updateItem(menuData, oldItem, newItem) {
  if (!menuData || !menuData.category || !Array.isArray(menuData.category)) {
    console.error("Invalid menu data structure");
    return false;
  }
  
  const parentCategory = findParentCategory(menuData.category, oldItem);
  
  if (!parentCategory) {
    console.error("Could not find parent category for item:", oldItem);
    return false;
  }
  
  // Find the index of this item in the parent category's items array
  const itemIndex = parentCategory.item.findIndex(item => 
    item === oldItem || 
    (item.id && oldItem.id && item.id === oldItem.id) ||
    (JSON.stringify(item) === JSON.stringify(oldItem))
  );
  
  if (itemIndex === -1) {
    console.error("Could not find item in parent category:", oldItem);
    return false;
  }
  
  // Update the item in the parent category
  parentCategory.item[itemIndex] = newItem;
  console.log("Item updated successfully in category:", parentCategory.name);
  return true;
}

/**
 * Improved delete function with better logging and more robust item matching
 */
function deleteItem(menuData, item) {
  console.log("Attempting to delete item:", item);
  
  if (!menuData || !menuData.category || !Array.isArray(menuData.category)) {
    console.error("Invalid menu data structure:", menuData);
    return false;
  }
  
  const parentCategory = findParentCategory(menuData.category, item);
  
  if (!parentCategory) {
    console.error("Could not find parent category for item:", item);
    // Let's add a more thorough search for debugging
    console.error("Full menu data to search in:", menuData.category);
    return false;
  }
  
  console.log("Found parent category:", parentCategory);
  
  if (!parentCategory.item || !Array.isArray(parentCategory.item)) {
    console.error("Parent category has no items array:", parentCategory);
    return false;
  }
  
  // Log all items in the parent category for debugging
  console.log("Items in parent category:", parentCategory.item);
  
  // First, try to find by direct reference
  let itemIndex = parentCategory.item.findIndex(catItem => catItem === item);
  
  // If that fails, try finding by matching properties
  if (itemIndex === -1) {
    itemIndex = parentCategory.item.findIndex(catItem => {
      // Try multiple comparison strategies
      
      // Check by ID if available
      if (catItem.id && item.id && catItem.id === item.id) return true;
      
      // Check by name match
      if (catItem.name && item.name) {
        // Check each language key
        const nameKeys = Object.keys(catItem.name);
        for (const key of nameKeys) {
          if (catItem.name[key] && item.name[key] && 
              catItem.name[key] === item.name[key]) {
            return true;
          }
        }
      }
      
      // Check by price as additional factor
      if (catItem.price !== undefined && item.price !== undefined && 
          catItem.price === item.price) {
        return true;
      }
      
      // Last resort: stringify and compare (excluding functions)
      try {
        const catItemStr = JSON.stringify(catItem);
        const itemStr = JSON.stringify(item);
        if (catItemStr === itemStr) return true;
      } catch (e) {
        console.log("JSON stringify comparison failed:", e);
      }
      
      return false;
    });
  }
  
  if (itemIndex === -1) {
    console.error("Could not find item in parent category items:", item);
    return false;
  }
  
  console.log(`Found item at index ${itemIndex}, removing...`);
  
  // Remove the item from the parent category
  parentCategory.item.splice(itemIndex, 1);
  console.log("Item deleted successfully from category:", parentCategory.name);
  return true;
}
