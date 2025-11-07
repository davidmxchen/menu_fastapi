// generic-tree-view.js
class GenericTreeView extends HTMLElement {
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
            .key {
                color: #881391;
            }
            .string { color: #268bd2; }
            .number { color: #859900; }
            .boolean { color: #cb4b16; }
            .null { color: #93a1a1; }
            .tree-item.selected .key,
            .tree-item.selected .string,
            .tree-item.selected .number,
            .tree-item.selected .boolean,
            .tree-item.selected .null {
                color: white;
            }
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

    generateId() {
        return '_' + Math.random().toString(36).substr(2, 9);
    }

    set data(value) {
        this._data = value;
        this.render();
        this.addEventListeners();
    }

    formatValue(value) {
        if (value === null) return '<span class="null">null</span>';
        if (typeof value === 'string') return `<span class="string">"${value}"</span>`;
        if (typeof value === 'number') return `<span class="number">${value}</span>`;
        if (typeof value === 'boolean') return `<span class="boolean">${value}</span>`;
        return value;
    }

    renderNode(key, value, level = 0) {
        const nodeId = this.generateId();
        this._nodeMap.set(nodeId, { key, value });

        if (Array.isArray(value)) {
            const hasChildren = value.length > 0;
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="expander ${!hasChildren ? 'hidden' : ''}">▶</span>
                    <span class="item-content">
                        ${key ? `<span class="key">${key}</span>: ` : ''}[${value.length}]
                    </span>
                    <div class="children">
                        ${value.map((item, index) => 
                            this.renderNode(index, item, level + 1)
                        ).join('')}
                    </div>
                </div>
            `;
        } else if (value && typeof value === 'object') {
            const entries = Object.entries(value);
            const hasChildren = entries.length > 0;
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="expander ${!hasChildren ? 'hidden' : ''}">▶</span>
                    <span class="item-content">
                        ${key ? `<span class="key">${key}</span>: ` : ''}{${entries.length}}
                    </span>
                    <div class="children">
                        ${entries.map(([k, v]) => 
                            this.renderNode(k, v, level + 1)
                        ).join('')}
                    </div>
                </div>
            `;
        } else {
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="expander hidden">▶</span>
                    <span class="item-content">
                        ${key ? `<span class="key">${key}</span>: ` : ''}${this.formatValue(value)}
                    </span>
                </div>
            `;
        }
    }

    render() {
        if (this._data === null) return;
        this._nodeMap.clear();
        
        this.shadowRoot.innerHTML = `
            <style>${GenericTreeView.styles}</style>
            <div class="tree">
                ${this.renderNode(null, this._data)}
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
                const nodeData = this._nodeMap.get(nodeId);
                const level = parseInt(treeItem.dataset.level);
                
                if (nodeData) {
                    this.dispatchEvent(new CustomEvent('node-selected', {
                        detail: {
                            key: nodeData.key,
                            value: nodeData.value,
                            level: level
                        }
                    }));
                }
            }
        });
    }
}

customElements.define('generic-tree-view', GenericTreeView);