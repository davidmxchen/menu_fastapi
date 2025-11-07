// js/menu-tree-view.js
class MenuTreeView extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._data = null;
      this.selectedNode = null;
    }
  
    static get styles() {
        return `
            ${/* Previous styles remain the same */''}
            .menu-node {
                padding: 5px;
                margin: 2px 0;
                cursor: pointer;
                user-select: none;
            }
            .menu-node.drop-above {
                border-top: 2px solid #007BFF;
            }
            .menu-node.drop-below {
                border-bottom: 2px solid #007BFF;
            }
            .node-children {
                margin-left: 20px;
            }
        `;
    }

    connectedCallback() {
        // Add styles
        const style = document.createElement('style');
        style.textContent = MenuTreeView.styles;
        this.shadowRoot.appendChild(style);
        
        this.loadData();
        this.setupDragAndDrop();
    }
  
    renderGroupCategoryAndItems(parentItem, level) {
      let html = '';
      
      if (parentItem.group_category?.length > 0) {
        html += parentItem.group_category.map(cat => this.renderItem(cat, level + 1)).join('');
      }
      
      if (parentItem.item?.length > 0) {
        html += parentItem.item.map(item => this.renderItem(item, level + 1)).join('');
      }
      
      return html;
    }
  
    renderItem(item, level = 0) {
      const hasChildren = (item.group_category?.length > 0) || (item.item?.length > 0);
          
      return `
        <div class="tree-item" data-id="${item.id || ''}" data-level="${level}">
          ${hasChildren ? 
            `<span class="expander">▶</span>` : 
            `<span class="expander">&nbsp;</span>`
          }
          <span class="item-content">${item.name?.en || 'New Item'}</span>
          ${hasChildren ? `
            <div class="children" style="display: none">
              ${this.renderGroupCategoryAndItems(item, level)}
            </div>
          ` : ''}
        </div>
      `;
    }
  
    connectedCallback() {
      this.loadData();
    }
  
    async loadData() {
        try {
            const response = await fetch('../static/resource/categories.json');
            this._data = await response.json();
            this.render();
            this.addEventListeners();
        } catch (error) {
            console.error('Error loading menu data:', error);
        }
    }
  
    initializeTree() {
        this.root = new MenuNode({ 
            name: { en: 'Root Menu', zh: '根菜单' },
            type: 'root'
        });

        // Convert loaded data into tree structure
        if (this._data && this._data.category) {
            this._data.category.forEach(categoryData => {
                const categoryNode = new MenuNode(categoryData);
                categoryNode.level = 0;
                this.root.addChild(categoryNode);

                // Add items if they exist
                if (categoryData.item) {
                    categoryData.item.forEach(itemData => {
                        const itemNode = new MenuNode(itemData);
                        itemNode.level = 1;
                        categoryNode.addChild(itemNode);
                    });
                }
            });
        }
    }

    set data(value) {
      this._data = value;
      this.render();
    }
  
    render() {
        // Create container for tree
        const container = document.createElement('div');
        container.className = 'tree-container';

        if (this._data?.category) {
            this._data.category.forEach(category => {
                container.appendChild(this.createTreeItem(category, 0));
            });
        }

        // Clear and update shadow root
        while (this.shadowRoot.children.length > 1) { // Keep the style element
            this.shadowRoot.removeChild(this.shadowRoot.lastChild);
        }
        this.shadowRoot.appendChild(container);
    }

    createTreeItem(item, level) {
        const div = document.createElement('div');
        div.className = 'tree-item';
        div.draggable = true;
        div.dataset.level = level;
        div.dataset.id = item.id || '';

        const hasChildren = (item.group_category?.length > 0) || (item.item?.length > 0);
        
        div.innerHTML = `
            ${hasChildren ? 
                `<span class="expander">▶</span>` : 
                `<span class="expander">&nbsp;</span>`
            }
            <span class="item-content">${item.name?.en || 'New Item'}</span>
        `;

        if (hasChildren) {
            const childrenDiv = document.createElement('div');
            childrenDiv.className = 'children';
            childrenDiv.style.display = 'none';

            // Add group categories
            if (item.group_category?.length > 0) {
                item.group_category.forEach(cat => {
                    childrenDiv.appendChild(this.createTreeItem(cat, level + 1));
                });
            }

            // Add items
            if (item.item?.length > 0) {
                item.item.forEach(subItem => {
                    childrenDiv.appendChild(this.createTreeItem(subItem, level + 1));
                });
            }

            div.appendChild(childrenDiv);
        }

        return div;
    }

    setupDragAndDrop() {
        let draggedItem = null;

        this.shadowRoot.addEventListener('dragstart', (e) => {
            draggedItem = e.target.closest('.tree-item');
            e.dataTransfer.setData('text/plain', ''); // Required for Firefox
            e.dataTransfer.effectAllowed = 'move';
        });

        this.shadowRoot.addEventListener('dragover', (e) => {
            e.preventDefault();
            const targetItem = e.target.closest('.tree-item');
            if (!targetItem || targetItem === draggedItem) return;

            const rect = targetItem.getBoundingClientRect();
            const isOnTop = e.clientY < rect.top + rect.height / 2;
            
            targetItem.classList.remove('drop-above', 'drop-below');
            targetItem.classList.add(isOnTop ? 'drop-above' : 'drop-below');
        });

        this.shadowRoot.addEventListener('dragleave', (e) => {
            const targetItem = e.target.closest('.tree-item');
            if (targetItem) {
                targetItem.classList.remove('drop-above', 'drop-below');
            }
        });

        this.shadowRoot.addEventListener('drop', (e) => {
            e.preventDefault();
            const targetItem = e.target.closest('.tree-item');
            if (!targetItem || !draggedItem) return;

            // Remove drop indicators
            targetItem.classList.remove('drop-above', 'drop-below');

            // Get levels and data
            const draggedLevel = parseInt(draggedItem.dataset.level);
            const targetLevel = parseInt(targetItem.dataset.level);

            // Only allow dropping items at the same level
            if (draggedLevel === targetLevel) {
                this.moveItem(draggedItem, targetItem);
                this.render();
            }
        });
    }

    moveItem(draggedItem, targetItem) {
        const draggedId = draggedItem.dataset.id;
        const targetId = targetItem.dataset.id;
        const level = parseInt(draggedItem.dataset.level);

        if (level === 0) {
            // Moving categories
            const categories = this._data.category;
            const draggedIndex = categories.findIndex(cat => cat.id === draggedId);
            const targetIndex = categories.findIndex(cat => cat.id === targetId);
            
            if (draggedIndex !== -1 && targetIndex !== -1) {
                const [movedItem] = categories.splice(draggedIndex, 1);
                categories.splice(targetIndex, 0, movedItem);
            }
        }
        // Add handling for other levels if needed
    }

    setupEventListeners() {
        this.addEventListener('click', (e) => {
            const nodeElement = e.target.closest('.menu-node');
            if (!nodeElement) return;

            const node = this.findNode(nodeElement.dataset.id);
            if (!node) return;

            // Emit item-selected event with compatible structure
            const event = new CustomEvent('item-selected', {
                detail: {
                    data: node.data,
                    level: parseInt(nodeElement.dataset.level)
                }
            });
            this.dispatchEvent(event);
        });
    }
  
    addEventListeners() {
      this.shadowRoot.addEventListener('click', (e) => {
        const expander = e.target.closest('.expander');
        if (expander) {
          const treeItem = expander.closest('.tree-item');
          const children = treeItem.querySelector('.children');
          if (children) {
            const isExpanded = children.style.display !== 'none';
            children.style.display = isExpanded ? 'none' : 'block';
            expander.textContent = isExpanded ? '▶' : '▼';
          }
        }
  
        const itemContent = e.target.closest('.item-content');
        if (itemContent) {
          // Clear previous selection
          this.shadowRoot.querySelectorAll('.tree-item').forEach(el => 
            el.classList.remove('selected'));
          
          const treeItem = itemContent.closest('.tree-item');
          treeItem.classList.add('selected');
          
          // Find the data for this item
          const level = parseInt(treeItem.dataset.level);
          const itemName = itemContent.textContent;
          const itemData = this.findItemByName(this._data, itemName);
          
          // Dispatch event with selected item data
          this.dispatchEvent(new CustomEvent('item-selected', {
            detail: {
              data: itemData,
              level: level
            }
          }));
        }
      });
    }
  
    findItemByName(data, name) {
      if (!data) return null;
  
      // Check categories
      if (data.category) {
        for (const cat of data.category) {
          if (cat.name?.en === name) return cat;
          
          // Check group_category
          if (cat.group_category) {
            for (const group of cat.group_category) {
              if (group.name?.en === name) return group;
              
              // Check items in group
              if (group.item) {
                for (const item of group.item) {
                  if (item.name?.en === name) return item;
                }
              }
            }
          }
        }
      }
      return null;
    }
  }
  
  customElements.define('menu-tree-view', MenuTreeView);


  class MenuNode {
    constructor(data) {
        this.id = data.id || crypto.randomUUID();
        this.data = data;  // Store original data structure
        this.children = [];
        this.parent = null;
        this.level = 0;
    }

    addChild(childNode) {
        childNode.parent = this;
        childNode.level = this.level + 1;
        this.children.push(childNode);
        return childNode;
    }

    removeChild(childNode) {
        const index = this.children.indexOf(childNode);
        if (index !== -1) {
            this.children.splice(index, 1);
            childNode.parent = null;
        }
    }
}

class MenuTree {
    constructor(elementId) {
        this.root = new MenuNode({ 
            name: { en: 'Root Menu', zh: '根菜单' },
            type: 'root'
        });
        this.element = document.getElementById(elementId);
        this.selectedNode = null;
        this.init();
    }

    init() {
        this.render();
        this.setupEventListeners();
        this.setupDragAndDrop();
    }

    render() {
        const createNodeElement = (node) => {
            const div = document.createElement('div');
            div.className = 'menu-node';
            div.dataset.id = node.id;
            div.dataset.level = node.level;
            div.draggable = true;

            const content = document.createElement('div');
            content.className = 'node-content';
            
            const nameSpan = document.createElement('span');
            nameSpan.className = 'node-name';
            nameSpan.textContent = node.data.name?.en || 'Unnamed';
            
            const controls = document.createElement('div');
            controls.className = 'node-controls';
            
            if (node.children.length > 0) {
                const expandBtn = document.createElement('button');
                expandBtn.className = 'expand-btn';
                expandBtn.textContent = '+';
                controls.appendChild(expandBtn);
            }

            content.appendChild(nameSpan);
            content.appendChild(controls);
            div.appendChild(content);

            if (node.children.length > 0) {
                const childrenDiv = document.createElement('div');
                childrenDiv.className = 'node-children';
                node.children.forEach(child => {
                    childrenDiv.appendChild(createNodeElement(child));
                });
                div.appendChild(childrenDiv);
            }

            return div;
        };

        this.element.innerHTML = '';
        this.element.appendChild(createNodeElement(this.root));
    }

    setupEventListeners() {
        this.element.addEventListener('click', (e) => {
            const nodeElement = e.target.closest('.menu-node');
            if (!nodeElement) return;

            const node = this.findNode(nodeElement.dataset.id);
            if (!node) return;

            if (e.target.classList.contains('expand-btn')) {
                const childrenContainer = nodeElement.querySelector('.node-children');
                if (childrenContainer) {
                    const isExpanded = childrenContainer.style.display !== 'none';
                    childrenContainer.style.display = isExpanded ? 'none' : 'block';
                    e.target.textContent = isExpanded ? '+' : '-';
                }
            } else {
                this.selectedNode = node;
                // Emit item-selected event with compatible structure
                const event = new CustomEvent('item-selected', {
                    detail: {
                        data: node.data,
                        level: node.level
                    }
                });
                this.element.dispatchEvent(event);
            }
        });
    }

    setupDragAndDrop() {
        let dragNode = null;

        this.element.addEventListener('dragstart', (e) => {
            const nodeElement = e.target.closest('.menu-node');
            if (!nodeElement) return;
            
            dragNode = this.findNode(nodeElement.dataset.id);
            e.dataTransfer.setData('text/plain', dragNode.id);
            e.dataTransfer.effectAllowed = 'move';
        });

        this.element.addEventListener('dragover', (e) => {
            e.preventDefault();
            const nodeElement = e.target.closest('.menu-node');
            if (!nodeElement) return;

            const rect = nodeElement.getBoundingClientRect();
            const isOnTop = e.clientY < rect.top + rect.height / 2;
            
            nodeElement.classList.remove('drop-above', 'drop-below');
            nodeElement.classList.add(isOnTop ? 'drop-above' : 'drop-below');
        });

        this.element.addEventListener('dragleave', (e) => {
            const nodeElement = e.target.closest('.menu-node');
            if (nodeElement) {
                nodeElement.classList.remove('drop-above', 'drop-below');
            }
        });

        this.element.addEventListener('drop', (e) => {
            e.preventDefault();
            const nodeElement = e.target.closest('.menu-node');
            if (!nodeElement || !dragNode) return;

            const targetNode = this.findNode(nodeElement.dataset.id);
            if (!targetNode || targetNode === dragNode) return;

            const rect = nodeElement.getBoundingClientRect();
            const isOnTop = e.clientY < rect.top + rect.height / 2;

            // Remove from old position
            if (dragNode.parent) {
                dragNode.parent.removeChild(dragNode);
            }

            // Add to new position
            if (isOnTop) {
                targetNode.parent.addChild(dragNode);
            } else {
                targetNode.addChild(dragNode);
            }

            this.render();
            nodeElement.classList.remove('drop-above', 'drop-below');
        });
    }

    findNode(nodeId, currentNode = this.root) {
        if (currentNode.id === nodeId) return currentNode;
        
        for (let child of currentNode.children) {
            const found = this.findNode(nodeId, child);
            if (found) return found;
        }
        return null;
    }

    // Save current tree state
    save() {
        const serializeNode = (node) => {
            return {
                id: node.id,
                data: node.data,
                children: node.children.map(child => serializeNode(child))
            };
        };

        return JSON.stringify(serializeNode(this.root));
    }

    // Load tree state
    load(jsonState) {
        try {
            const data = JSON.parse(jsonState);
            
            const deserializeNode = (nodeData, parent = null) => {
                const node = new MenuNode(nodeData.data);
                node.id = nodeData.id;
                node.parent = parent;
                node.children = nodeData.children.map(childData => 
                    deserializeNode(childData, node)
                );
                return node;
            };

            this.root = deserializeNode(data);
            this.render();
            return true;
        } catch (error) {
            console.error('Error loading tree state:', error);
            return false;
        }
    }

    // Validate node data
    validateNode(node) {
        const required = ['name', 'type'];
        const errors = [];

        required.forEach(field => {
            if (!node.data[field]) {
                errors.push(`Missing required field: ${field}`);
            }
        });

        if (node.data.name && (!node.data.name.en || !node.data.name.zh)) {
            errors.push('Name must have both English and Chinese versions');
        }

        return errors;
    }
}

