// menu-tree-view.js
class MenuTreeView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._data = null;
        this._nodeMap = new Map();
    }

    static get styles() {
        return `
            :host {
                display: block;
                height: 100%;
                overflow: auto;
                font-family: Arial, sans-serif;
            }
            .tree-item {
                padding: 8px 10px;
                cursor: pointer;
                user-select: none;
                white-space: nowrap;
                border-radius: 8px;
                background-color: silver;
                margin: 4px 0;
            }
            .tree-item:hover {
                background-color: #e9f5ff;
            }
            .tree-item.selected {
                background-color: #007BFF;
                color: white;
            }
            .children {
                margin-left: 20px;
                display: none;
            }
            .children.expanded {
                display: block;
            }
            .expander {
                display: inline-block;
                width: 16px;
                text-align: center;
                cursor: pointer;
                font-family: monospace;
            }
            .expander.hidden {
                visibility: hidden;
            }
            .item-content {
                display: inline-block;
                padding-left: 4px;
            }
            .price {
                margin-left: 8px;
                color: #666;
            }
            .tree-item.selected .price {
                color: #fff;
            }
        `;
    }

    generateId() {
        return '_' + Math.random().toString(36).substr(2, 9);
    }

    renderItems(items, level) {
        if (!items?.length) return '';
        return items.map(item => {
            const nodeId = this.generateId();
            this._nodeMap.set(nodeId, item);
            const hasPrice = item.price ? `<span class="price">$${item.price}</span>` : '';
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="expander hidden">▶</span>
                    <span class="item-content">${item.name?.en || ''}</span>
                    ${hasPrice}
                </div>
            `;
        }).join('');
    }

    renderGroupCategories(groupCategories, level) {
        if (!groupCategories?.length) return '';
        return groupCategories.map(groupCat => {
            const nodeId = this.generateId();
            this._nodeMap.set(nodeId, groupCat);
            const hasItems = groupCat.item?.length > 0;
            const hasCategories = groupCat.category?.length > 0;
            
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="expander ${(!hasItems && !hasCategories) ? 'hidden' : ''}">▶</span>
                    <span class="item-content">${groupCat.name?.en || 'Group Category'}</span>
                    <div class="children">
                        ${this.renderCategories(groupCat.category, level + 1)}
                        ${this.renderItems(groupCat.item, level + 1)}
                    </div>
                </div>
            `;
        }).join('');
    }

    renderCategories(categories, level = 0) {
        if (!categories || !Array.isArray(categories) || categories.length === 0) {
            return '<div class="empty-message">No categories found</div>';
        }
        
        return categories.map(category => {
            const nodeId = this.generateId();
            this._nodeMap.set(nodeId, category);
            
            // Determine what type of category we have
            const hasGroupCategories = category.group_category && Array.isArray(category.group_category) && category.group_category.length > 0;
            const hasModifierCategories = category.modifier_category && Array.isArray(category.modifier_category) && category.modifier_category.length > 0;
            const hasItems = category.item && Array.isArray(category.item) && category.item.length > 0;
            
            // Choose appropriate icon based on category type
            let icon = '📋'; // Default for regular categories
            if (hasGroupCategories) {
                icon = '📁'; // Group categories
            } else if (hasModifierCategories) {
                icon = '🔧'; // Modifier categories
            }
            
            const label = category.name?.en || category.name?.[this.languageSettings?.default_language] || 'Unnamed Category';
            
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <div class="tree-item-header">
                        <span class="expander ${(hasItems || hasGroupCategories || hasModifierCategories) ? '' : 'hidden'}">▶</span>
                        <span class="item-icon">${icon}</span>
                        <span class="item-content">${label}</span>
                    </div>
                    <div class="children">
                        ${hasGroupCategories ? this.renderGroupCategories(category.group_category, level + 1) : ''}
                        ${hasModifierCategories ? this.renderModifierCategories(category.modifier_category, level + 1) : ''}
                        ${hasItems ? this.renderItems(category.item, level + 1) : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    renderModifierCategories(modifierCategories, level) {
        if (!modifierCategories || !modifierCategories.length) return '';
        
        return modifierCategories.map(category => {
            const nodeId = this.generateId();
            this._nodeMap.set(nodeId, category);
            
            const hasItems = category.item && category.item.length > 0;
            const label = category.name?.en || category.name?.[this.languageSettings?.default_language] || 'Unnamed Category';
            
            return `
                <div class="tree-item modifier-category" data-level="${level}" data-node-id="${nodeId}">
                    <div class="tree-item-header">
                        <span class="expander ${hasItems ? '' : 'hidden'}">▶</span>
                        <span class="item-icon">🔄</span>
                        <span class="item-content">${label}</span>
                    </div>
                    <div class="children">
                        ${hasItems ? this.renderItems(category.item, level + 1) : ''}
                    </div>
                </div>
            `;
        }).join('');
    }

    set data(value) {
        this._data = value;
        this.render();
        this.addEventListeners();
    }

    render() {
        if (!this._data) return;
        this._nodeMap.clear();
        
        this.shadowRoot.innerHTML = `
            <style>${MenuTreeView.styles}</style>
            <div class="tree">
                ${this.renderCategories(this._data.category)}
            </div>
        `;
    }

    toggleChildren(expander) {
        const treeItem = expander.closest('.tree-item');
        const children = treeItem.querySelector('.children');
        if (children) {
            const isExpanded = children.classList.contains('expanded');
            children.classList.toggle('expanded');
            expander.textContent = isExpanded ? '▶' : '▼';
        }
    }

    addEventListeners() {
        this.shadowRoot.addEventListener('click', (e) => {
            const expander = e.target.closest('.expander');
            if (expander && !expander.classList.contains('hidden')) {
                e.stopPropagation();
                this.toggleChildren(expander);
            }

            const itemContent = e.target.closest('.item-content');
            if (itemContent) {
                e.stopPropagation();
                this.shadowRoot.querySelectorAll('.tree-item').forEach(el => 
                    el.classList.remove('selected'));
                
                const treeItem = itemContent.closest('.tree-item');
                treeItem.classList.add('selected');
                
                const nodeId = treeItem.dataset.nodeId;
                const itemData = this._nodeMap.get(nodeId);
                const level = parseInt(treeItem.dataset.level);
                
                if (itemData) {
                    this.dispatchEvent(new CustomEvent('item-selected', {
                        detail: {
                            data: itemData,
                            level: level
                        }
                    }));
                }
            }
        });
    }

    /**
     * Refreshes the tree view without losing expanded state
     * This method triggers a re-render but preserves which categories are expanded
     */
    refreshView() {
        // Store the current expanded state
        const expandedItems = this.shadowRoot.querySelectorAll('.children.expanded');
        const expandedParents = Array.from(expandedItems).map(el => el.closest('.tree-item').dataset.nodeId);
        
        // Store the currently selected item
        const selectedItem = this.shadowRoot.querySelector('.tree-item.selected');
        const selectedNodeId = selectedItem ? selectedItem.dataset.nodeId : null;
        
        // Re-render the tree
        this.render();
        
        // Restore the expanded state
        expandedParents.forEach(nodeId => {
            const item = this.shadowRoot.querySelector(`.tree-item[data-node-id="${nodeId}"]`);
            if (item) {
                const expander = item.querySelector('.expander');
                const children = item.querySelector('.children');
                if (expander && children) {
                    children.classList.add('expanded');
                    expander.textContent = '▼';
                }
            }
        });
        
        // Restore the selected state
        if (selectedNodeId) {
            const item = this.shadowRoot.querySelector(`.tree-item[data-node-id="${selectedNodeId}"]`);
            if (item) {
                item.classList.add('selected');
            }
        }
    }

}

customElements.define('menu-tree-view', MenuTreeView);