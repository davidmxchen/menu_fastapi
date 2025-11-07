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
                font-family: monospace;
                font-size: 14px;
                line-height: 1.4;
            }
            .tree-item {
                cursor: pointer;
                user-select: none;
                white-space: nowrap;
                padding: 2px 0;
            }
            .tree-item:hover {
                background-color: #e9f5ff;
            }
            .tree-item.selected {
                background-color: #007BFF;
                color: white;
            }
            .children {
                display: block;
            }
            .children.collapsed {
                display: none;
            }
            .tree-line {
                display: inline-block;
                padding-left: 4px;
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
            .clickable {
                cursor: pointer;
                display: inline-block;
                padding: 2px 4px;
                margin: -2px 0;
            }
            .clickable:hover {
                background-color: rgba(0, 0, 0, 0.05);
                border-radius: 3px;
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
        //return '_' + Math.random().toString(36).substr(2, 9);
        return '_' + Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => byte.toString(36)).join('');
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

    getTreeChar(isLast) {
        return isLast ? "└── " : "├── ";
    }

    renderNode(key, value, level = 0, isLast = true, parentPrefix = "") {
        const nodeId = this.generateId();
        this._nodeMap.set(nodeId, { key, value });

        let prefix = parentPrefix;
        if (level > 0) {
            prefix += isLast ? "    " : "│   ";
        }

        if (Array.isArray(value)) {
            const hasChildren = value.length > 0;
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="tree-line">${prefix}${level > 0 ? this.getTreeChar(isLast) : ""}</span>
                    <span class="clickable">
                        ${key ? `<span class="key">${key}</span>: ` : ''}[${value.length}]
                    </span>
                    <div class="children">
                        ${value.map((item, index) => 
                            this.renderNode(index, item, level + 1, index === value.length - 1, prefix)
                        ).join('')}
                    </div>
                </div>
            `;
        } else if (value && typeof value === 'object') {
            const entries = Object.entries(value);
            const hasChildren = entries.length > 0;
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="tree-line">${prefix}${level > 0 ? this.getTreeChar(isLast) : ""}</span>
                    <span class="clickable">
                        ${key ? `<span class="key">${key}</span>: ` : ''}{${entries.length}}
                    </span>
                    <div class="children">
                        ${entries.map(([k, v], index) => 
                            this.renderNode(k, v, level + 1, index === entries.length - 1, prefix)
                        ).join('')}
                    </div>
                </div>
            `;
        } else {
            return `
                <div class="tree-item" data-level="${level}" data-node-id="${nodeId}">
                    <span class="tree-line">${prefix}${level > 0 ? this.getTreeChar(isLast) : ""}</span>
                    <span class="clickable">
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

    toggleChildren(treeItem) {
        const children = treeItem.querySelector('.children');
        if (children) {
            children.classList.toggle('collapsed');
        }
    }

    addEventListeners() {
        this.shadowRoot.addEventListener('click', (e) => {
            const clickable = e.target.closest('.clickable');
            if (clickable) {
                e.stopPropagation();
                
                const treeItem = clickable.closest('.tree-item');
                
                // Handle selection
                this.shadowRoot.querySelectorAll('.tree-item').forEach(el => 
                    el.classList.remove('selected'));
                treeItem.classList.add('selected');

                // Toggle children if they exist
                this.toggleChildren(treeItem);
                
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