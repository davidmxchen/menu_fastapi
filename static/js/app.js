// Menu Editor JavaScript

// Sample menu JSON structure
let menuData = {
    categories: [
      {
        name: "Appetizers",
        items: [
          { name: "Spring Rolls", description: "Crispy rolls with veggies", price: 5.99, type: "small" },
          { name: "Garlic Bread", description: "Toasted bread with garlic butter", price: 3.99, type: "small" },
        ],
      },
      {
        name: "Soups",
        items: [
          { name: "Tomato Soup", description: "Rich tomato soup", price: 4.99, type: "large" },
        ],
      },
    ],
  };
  
  // Initialize the tree view
  function initializeTreeView() {
    const menuTree = document.getElementById("menuTree");
  
    // Clear existing tree structure
    menuTree.innerHTML = "";
  
    // Populate tree with categories and items
    menuData.categories.forEach((category, categoryIndex) => {
      const categoryNode = document.createElement("li");
      categoryNode.textContent = category.name;
      categoryNode.setAttribute("data-index", categoryIndex);
  
      const itemList = document.createElement("ul");
      category.items.forEach((item, itemIndex) => {
        const itemNode = document.createElement("li");
        itemNode.textContent = item.name;
        itemNode.setAttribute("data-category-index", categoryIndex);
        itemNode.setAttribute("data-item-index", itemIndex);
        itemNode.addEventListener("click", () => loadItemToEditor(categoryIndex, itemIndex));
        itemList.appendChild(itemNode);
      });
  
      categoryNode.appendChild(itemList);
      menuTree.appendChild(categoryNode);
  
      // Add click listener to load category for editing
      categoryNode.addEventListener("click", (e) => {
        e.stopPropagation(); // Prevent click from propagating to child nodes
        loadCategoryToEditor(categoryIndex);
      });
    });
  }
  
  // Load category data into the editor
  function loadCategoryToEditor(categoryIndex) {
    const category = menuData.categories[categoryIndex];
    const editorForm = document.getElementById("editorForm");
  
    // Populate the form fields for categories
    editorForm.innerHTML = `
      <div class="form-group">
        <label for="categoryName">Category Name:</label>
        <input type="text" id="categoryName" value="${category.name}">
      </div>
      <button type="button" onclick="saveCategory(${categoryIndex})">Save Category</button>
    `;
  }
  
  // Load item data into the editor
  function loadItemToEditor(categoryIndex, itemIndex) {
    const item = menuData.categories[categoryIndex].items[itemIndex];
    const editorForm = document.getElementById("editorForm");
  
    // Populate the form fields for items
    editorForm.innerHTML = `
      <div class="form-group">
        <label for="itemName">Item Name:</label>
        <input type="text" id="itemName" value="${item.name}">
      </div>
      <div class="form-group">
        <label for="itemDescription">Description:</label>
        <textarea id="itemDescription">${item.description}</textarea>
      </div>
      <div class="form-group">
        <label for="itemPrice">Price:</label>
        <input type="number" id="itemPrice" value="${item.price}" step="0.01">
      </div>
      <div class="form-group">
        <label for="itemType">Type:</label>
        <select id="itemType">
          <option value="small" ${item.type === "small" ? "selected" : ""}>Small</option>
          <option value="large" ${item.type === "large" ? "selected" : ""}>Large</option>
          <option value="rare" ${item.type === "rare" ? "selected" : ""}>Rare</option>
          <option value="medium" ${item.type === "medium" ? "selected" : ""}>Medium</option>
          <option value="wellDone" ${item.type === "wellDone" ? "selected" : ""}>Well Done</option>
        </select>
      </div>
      <button type="button" onclick="saveItem(${categoryIndex}, ${itemIndex})">Save Item</button>
    `;
  }
  
  // Save category edits
  function saveCategory(categoryIndex) {
    const categoryName = document.getElementById("categoryName").value;
    menuData.categories[categoryIndex].name = categoryName;
    initializeTreeView();
  }
  
  // Save item edits
  function saveItem(categoryIndex, itemIndex) {
    const itemName = document.getElementById("itemName").value;
    const itemDescription = document.getElementById("itemDescription").value;
    const itemPrice = parseFloat(document.getElementById("itemPrice").value);
    const itemType = document.getElementById("itemType").value;
  
    const item = menuData.categories[categoryIndex].items[itemIndex];
    item.name = itemName;
    item.description = itemDescription;
    item.price = itemPrice;
    item.type = itemType;
  
    initializeTreeView();
  }
  
  // Add a new category
  document.getElementById("addCategoryButton").addEventListener("click", () => {
    const newCategory = { name: "New Category", items: [] };
    menuData.categories.push(newCategory);
    initializeTreeView();
  });
  
  // Initialize the app
  initializeTreeView();
  