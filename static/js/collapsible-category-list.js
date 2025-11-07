// collapsible-category-list.js
class CollapsibleCategoryList extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this._data = [];
        this.languages = {default_language: "en", second_language: "zh"};
    }

    static get styles() {
        return `
            :host {
                display: block;
                font-family: Arial, sans-serif;
            }
            .category-list {
                margin-bottom: 16px;
            }
            .add-button {
                padding: 8px 16px;
                background-color: #2196F3;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-weight: bold;
                margin-top: 8px;
            }
            .add-button:hover {
                background-color: #0b7dda;
            }
            .empty-state {
                padding: 20px;
                text-align: center;
                color: #666;
                font-style: italic;
                background: #f0f0f0;
                border-radius: 4px;
                margin-bottom: 16px;
            }
            
            /* Make sure each category editor has proper spacing */
            collapsible-category-editor {
                display: block;
                margin-bottom: 10px;
            }
            
            /* Style for the last item to prevent extra margin at bottom */
            collapsible-category-editor:last-of-type {
                margin-bottom: 4px;
            }
        `;
    }

    updateLanguages(languages) {
        this.languages = languages; 
        const editors = this.shadowRoot.querySelectorAll('collapsible-category-editor');
        editors.forEach(editor => {
            if (editor.updateLanguages) {
                editor.updateLanguages(languages);
            }
        });
    }

    set data(value) {
        if (!value || !Array.isArray(value)) {
            this._data = [];
        } else {
            this._data = [...value];
        }
        this.render();
    }

    get data() {
        return this._data;
    }

    addCategory() {
        const newCategory = {
            name: { 
                [this.languages.default_language]: 'New Subcategory', 
                [this.languages.second_language]: '' 
            },
            description: { 
                [this.languages.default_language]: '', 
                [this.languages.second_language]: '' 
            },
            item: [],
            selection: [],
            control_attribute: {
                in_store_only: false,
                online_available: true
            }
        };
        
        this._data.push(newCategory);
        this.render();
        this.dispatchEvent(new CustomEvent('save-categories', {
            detail: { categories: this._data }
        }));
    }

    handleSaveCategory(e, index) {
        const category = e.detail.category;
        this._data[index] = category;
        this.dispatchEvent(new CustomEvent('save-categories', {
            detail: { categories: this._data }
        }));
    }

    handleDeleteCategory(index) {
        this._data.splice(index, 1);
        this.render();
        this.dispatchEvent(new CustomEvent('save-categories', {
            detail: { categories: this._data }
        }));
    }

    render() {
        this.shadowRoot.innerHTML = `
            <style>${CollapsibleCategoryList.styles}</style>
            <div class="category-list">
                ${this._data.length === 0 ? 
                    `<div class="empty-state">No subcategories. Add one to get started.</div>` : 
                    this._data.map((_, index) => 
                        `<collapsible-category-editor data-index="${index}"></collapsible-category-editor>`
                    ).join('')
                }
                <button class="add-button">+ Add New Subcategory</button>
            </div>
        `;

        // Add button click handler
        this.shadowRoot.querySelector('.add-button').addEventListener('click', () => this.addCategory());

        // Initialize category editors
        const editors = this.shadowRoot.querySelectorAll('collapsible-category-editor');
        editors.forEach((editor, i) => {
            const index = parseInt(editor.dataset.index);
            editor.data = this._data[index];
            
            // Only call updateLanguages if it exists
            if (editor.updateLanguages) {
                editor.updateLanguages(this.languages);
            }
            
            editor.addEventListener('save-category', (e) => this.handleSaveCategory(e, index));
            editor.addEventListener('delete-category', () => this.handleDeleteCategory(index));
        });
    }

    connectedCallback() {
        this.render();
    }
}

customElements.define('collapsible-category-list', CollapsibleCategoryList);
