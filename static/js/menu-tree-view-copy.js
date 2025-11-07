// menu-tree-view.js
class MenuTreeView extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._data = null;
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
                padding: 4px 8px;
                cursor: pointer;
                user-select: none;
                white-space: nowrap;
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
            }
            .expander {
                display: inline-block;
                width: 16px;
                text-align: center;
                cursor: pointer;
            }
            .item-content {
                display: inline-block;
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

    renderItems(items, level = 0) {
        if (!items) return '';
        return items.map(item => {
            const hasPrice = item.price ? `<span class="price">$${item.price}</span>` : '';
            return `
                <div class="tree-item" data-level="${level}">
                    <span class="expander">&nbsp;</span>
                    <span class="item-content">${item.name.en}${hasPrice}</span>
                </div>
            `;
        }).join('');
    }

    renderCategory(category, level = 0) {
        const hasGroupCategory = category.group_category && category.group_category.length > 0;
        // for group_category, handle list of categories
        if (hasGroupCategory) {

            return `
                <div class="tree-item" data-level="${level}">
                    <span class="expander">${hasGroupCategory ? '▶' : '&nbsp;'}</span>
                    <span class="item-content">${category.name.en}</span>
                    ${hasGroupCategory ? `
                        <div class="children" style="display: none">
                            ${category.group_category.map(cat => this.renderCategory(cat, level + 1)).join('')}
                        </div>
                    ` : ''}
                </div>
            `;
        }

        const hasItems = category.item && category.item.length > 0;
        
        return `
            <div class="tree-item" data-level="${level}">
                <span class="expander">${hasItems ? '▶' : '&nbsp;'}</span>
                <span class="item-content">${category.name.en}</span>
                ${hasItems ? `
                    <div class="children" style="display: none">
                        ${this.renderItems(category.item, level + 1)}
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

    set data(value) {
        this._data = value;
        this.render();
    }

    render() {
        if (!this._data) return;
        
        this.shadowRoot.innerHTML = `
            <style>${MenuTreeView.styles}</style>
            <div class="tree">
                ${this._data.category?.map(cat => this.renderCategory(cat)).join('') || ''}
            </div>
        `;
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
                const itemName = itemContent.textContent.replace(/\$\d+\.?\d*/, '').trim();
                console.log("on level: ", level);
                console.log("looking for data for item: ", itemName);
                const itemData = this.findItemByName(this._data, itemName);
                console.log("looking for data from: ", this._data);
                console.log("found data: ", itemData);
                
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
        if (!data || !data.category) return null;

        for (const category of data.category) {
            // Check if it's the category name
            if (category.name.en === name) return category;

            // Check items in the category
            if (category.item) {
                for (const item of category.item) {
                    if (item.name.en === name) return item;
                }
            }
        }
        return null;
    }
}

customElements.define('menu-tree-view', MenuTreeView);