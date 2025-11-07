class ModifierCategoryEditor extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.languageSettings = {
            default_language: 'en',
            second_language: 'zh'
        };
        this._data = {
            name: { en: 'Modifiers', zh: '修改' },
            description: { en: '', zh: '' },
            control_attribute: {
                in_store_only: false,
                online_available: true
            },
            selection: [],
            modifier_category: []
        };
        this.expanded = {
            selection: false,
            categories: {}
        };
    }

    static get styles() {
        return `
            :host {
                display: block;
                font-family: Arial, sans-serif;
                padding: 16px;
                background-color: #f5f5f5;
                border-radius: 8px;
                border: 1px solid #ddd;
            }

            h2 {
                color: #2c3e50;
                border-bottom: 2px solid #eee;
                padding-bottom: 10px;
            }

            .section {
                margin: 16px 0;
                padding: 16px;
                background: white;
                border-radius: 8px;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }

            .section-title {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 12px;
                font-weight: bold;
                font-size: 16px;
            }

            .toggle-btn {
                background: #4CAF50;
                color: white;
                border: none;
                padding: 6px 12px;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
            }

            .toggle-btn:hover {
                background: #45a049;
            }

            .input-group {
                margin-bottom: 12px;
            }

            label {
                display: block;
                margin-bottom: 4px;
                font-weight: bold;
            }

            .inline-inputs {
                display: flex;
                gap: 8px;
            }

            input, textarea {
                width: 100%;
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                box-sizing: border-box;
            }

            .control-attributes {
                display: flex;
                gap: 16px;
                margin-bottom: 16px;
            }

            .checkbox-group {
                display: flex;
                gap: 16px;
            }

            .checkbox-label {
                display: flex;
                align-items: center;
                cursor: pointer;
            }

            .checkbox-label input {
                margin-right: 8px;
                width: auto;
            }

            .category-list {
                margin-top: 12px;
            }

            .category-item {
                background: #fffffa;
                border: 2px solid #ddd;
                border-radius: 4px;
                margin-bottom: 8px;
            }

            .category-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                cursor: pointer;
                background:rgb(165, 233, 168);
                padding: 12px;
                font-size: 20px;
                font-weight: bold;
                border-radius: 4px;
            }

            .category-content {
                padding: 12px;
                margin-top: 12px;
                border-top: 1px solid #eee;
                display: none;
            }

            .category-content.expanded {
                display: block;
            }

            .actions {
                display: flex;
                justify-content: space-between;
                margin-top: 20px;
            }

            button {
                padding: 8px 16px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                color: white;
            }

            .save-btn {
                background-color: #4CAF50;
            }

            .save-btn:hover {
                background-color: #45a049;
            }

            .delete-btn {
                background-color: #f44336;
            }

            .delete-btn:hover {
                background-color: #d32f2f;
            }

            .add-btn {
                background-color: #2196F3;
                margin-top: 8px;
            }

            .add-btn:hover {
                background-color: #0b7dda;
            }
        `;
    }

    set data(value) {
        if (!value) return;
        this._data = value;
        this.render();
        this.initializeSubComponents();
    }

    get data() {
        return this._data;
    }

    updateLanguages(langSettings) {
        if (!langSettings) return;
        
        // Store old language settings for data conversion
        const oldDefault = this.languageSettings.default_language;
        const oldSecond = this.languageSettings.second_language;
        
        // Update language settings
        this.languageSettings = langSettings;
        
        // Update name and description
        ['name', 'description'].forEach(field => {
            if (this._data[field]) {
                const newData = {};
                newData[langSettings.default_language] = this._data[field][oldDefault] || '';
                newData[langSettings.second_language] = this._data[field][oldSecond] || '';
                this._data[field] = newData;
            }
        });
        
        // Update selection items
        if (this._data.selection && Array.isArray(this._data.selection)) {
            this._data.selection.forEach(item => {
                if (item.name) {
                    const newName = {};
                    newName[langSettings.default_language] = item.name[oldDefault] || '';
                    newName[langSettings.second_language] = item.name[oldSecond] || '';
                    item.name = newName;
                }
            });
        }
        
        // Update modifier categories
        if (this._data.modifier_category && Array.isArray(this._data.modifier_category)) {
            this._data.modifier_category.forEach(category => {
                if (category.name) {
                    const newName = {};
                    newName[langSettings.default_language] = category.name[oldDefault] || '';
                    newName[langSettings.second_language] = category.name[oldSecond] || '';
                    category.name = newName;
                }
                
                if (category.description) {
                    const newDesc = {};
                    newDesc[langSettings.default_language] = category.description[oldDefault] || '';
                    newDesc[langSettings.second_language] = category.description[oldSecond] || '';
                    category.description = newDesc;
                }
                
                // Update items within the category
                if (category.item && Array.isArray(category.item)) {
                    category.item.forEach(item => {
                        if (item.name) {
                            const newName = {};
                            newName[langSettings.default_language] = item.name[oldDefault] || '';
                            newName[langSettings.second_language] = item.name[oldSecond] || '';
                            item.name = newName;
                        }
                    });
                }
            });
        }
        
        this.render();
        this.initializeSubComponents();
    }

    initializeSubComponents() {
        // Initialize selection editor if necessary
        if (this.expanded.selection) {
            const selectionEditor = this.shadowRoot.querySelector('#selection-editor');
            if (selectionEditor) {
                selectionEditor.data = this._data.selection || [];
                selectionEditor.updateLanguages(this.languageSettings);
            }
        }
        
        // Initialize category item editors as needed
        Object.keys(this.expanded.categories).forEach(categoryIndex => {
            if (this.expanded.categories[categoryIndex]) {
                const itemList = this.shadowRoot.querySelector(`#category-items-${categoryIndex}`);
                if (itemList && this._data.modifier_category[categoryIndex]) {
                    itemList.data = this._data.modifier_category[categoryIndex].item || [];
                    itemList.updateLanguages(this.languageSettings);
                }
            }
        });
    }

    toggleSelectionEditor() {
        this.expanded.selection = !this.expanded.selection;
        this.render();
        this.initializeSubComponents();
    }

    toggleCategoryContent(index) {
        this.expanded.categories[index] = !this.expanded.categories[index];
        this.render();
        this.initializeSubComponents();
    }

    handleInputChange(event, field) {
        const lang = event.target.dataset.lang;
        if (!this._data[field]) {
            this._data[field] = {};
        }
        this._data[field][lang] = event.target.value;
    }

    handleSelectionSave(e) {
        this._data.selection = e.detail.selection;
    }

    handleCategoryItemsSave(e, categoryIndex) {
        if (this._data.modifier_category[categoryIndex]) {
            this._data.modifier_category[categoryIndex].item = e.detail.items;
        }
    }

    handleCategoryInputChange(event, categoryIndex, field) {
        const lang = event.target.dataset.lang;
        if (!this._data.modifier_category[categoryIndex][field]) {
            this._data.modifier_category[categoryIndex][field] = {};
        }
        this._data.modifier_category[categoryIndex][field][lang] = event.target.value;
    }

    handleControlAttributeChange(event, categoryIndex = null) {
        const field = event.target.dataset.field;
        const value = event.target.checked;
        
        if (categoryIndex === null) {
            // Main control attributes
            if (!this._data.control_attribute) {
                this._data.control_attribute = {};
            }
            this._data.control_attribute[field] = value;
        } else {
            // Category control attributes
            if (!this._data.modifier_category[categoryIndex].control_attribute) {
                this._data.modifier_category[categoryIndex].control_attribute = {};
            }
            this._data.modifier_category[categoryIndex].control_attribute[field] = value;
        }
    }

    addModifierCategory() {
        const defaultLang = this.languageSettings.default_language;
        const secondLang = this.languageSettings.second_language;
        
        const newCategory = {
            name: { 
                [defaultLang]: 'New Modifier Category', 
                [secondLang]: '' 
            },
            description: { 
                [defaultLang]: '', 
                [secondLang]: '' 
            },
            control_attribute: {
                in_store_only: false,
                online_available: true
            },
            item: []
        };
        
        if (!Array.isArray(this._data.modifier_category)) {
            this._data.modifier_category = [];
        }
        
        this._data.modifier_category.push(newCategory);
        this.render();
    }

    deleteModifierCategory(index) {
        if (confirm('Are you sure you want to delete this modifier category?')) {
            this._data.modifier_category.splice(index, 1);
            // Also remove from expanded state tracking
            delete this.expanded.categories[index];
            this.render();
        }
    }

    saveModifierCategory() {
        this.dispatchEvent(new CustomEvent('save-modifier-category', {
            detail: { modifierCategory: this._data },
            bubbles: true,
            composed: true
        }));
    }

    deleteAllModifiers() {
        if (confirm('Are you sure you want to delete this entire modifier category?')) {
            this.dispatchEvent(new CustomEvent('delete-modifier-category', {
                detail: { modifierCategory: this._data },
                bubbles: true,
                composed: true
            }));
        }
    }

    render() {
        const defaultLang = this.languageSettings.default_language;
        const secondLang = this.languageSettings.second_language;

        this.shadowRoot.innerHTML = `
            <style>${ModifierCategoryEditor.styles}</style>
            <div class="container">
                <h2>Modifier Category Editor</h2>
                
                <div class="input-group">
                    <label>Category Name</label>
                    <div class="inline-inputs">
                        <input 
                            type="text" 
                            placeholder="${defaultLang.toUpperCase()}"
                            value="${this._data.name[defaultLang] || ''}"
                            data-field="name"
                            data-lang="${defaultLang}"
                        />
                        <input 
                            type="text"
                            placeholder="${secondLang.toUpperCase()}"
                            value="${secondLang && this._data.name[secondLang] ? this._data.name[secondLang] : ''}"
                            data-field="name"
                            data-lang="${secondLang}"
                        />
                    </div>
                </div>
                
                <div class="input-group">
                    <label>Description</label>
                    <div class="inline-inputs">
                        <textarea 
                            placeholder="${defaultLang.toUpperCase()}"
                            data-field="description"
                            data-lang="${defaultLang}"
                        >${this._data.description[defaultLang] || ''}</textarea>
                        <textarea 
                            placeholder="${secondLang.toUpperCase()}"
                            data-field="description"
                            data-lang="${secondLang}"
                        >${secondLang && this._data.description[secondLang] ? this._data.description[secondLang] : ''}</textarea>
                    </div>
                </div>
                
                <div class="control-attributes">
                    <div class="checkbox-group">
                        <label class="checkbox-label">
                            <input 
                                type="checkbox" 
                                data-field="in_store_only" 
                                ${this._data.control_attribute?.in_store_only ? 'checked' : ''}
                            >
                            In-store Only
                        </label>
                        
                        <label class="checkbox-label">
                            <input 
                                type="checkbox" 
                                data-field="online_available" 
                                ${this._data.control_attribute?.online_available !== false ? 'checked' : ''}
                            >
                            Online Available
                        </label>
                    </div>
                </div>
                
                <div class="section">
                    <div class="section-title">
                        <span>Modifier Selection Prefixes</span>
                        <button class="toggle-btn" id="toggle-selection">
                            ${this.expanded.selection ? 'Hide' : 'Show'} Selection Editor
                        </button>
                    </div>
                    
                    ${this.expanded.selection ? `
                        <div id="selection-container">
                            <selection-element-editor id="selection-editor"></selection-element-editor>
                        </div>
                    ` : `
                        <p>This section contains modifiers like "Extra", "No", "More", "Less", etc.</p>
                    `}
                </div>
                
                <div class="section">
                    <div class="section-title">
                        <span>Modifier Categories</span>
                        <button class="add-btn" id="add-category">Add Category</button>
                    </div>
                    
                    <div class="category-list">
                        ${this._data.modifier_category?.map((category, index) => `
                            <div class="category-item" id="category-${index}">
                                <div class="category-header" data-index="${index}">
                                    <span>${category.name[defaultLang] || 'Category ' + (index + 1)}</span>
                                    <span>${this.expanded.categories[index] ? '▼' : '▶'}</span>
                                </div>
                                
                                <div class="category-content ${this.expanded.categories[index] ? 'expanded' : ''}">
                                    <div class="input-group">
                                        <label>Category Name</label>
                                        <div class="inline-inputs">
                                            <input 
                                                type="text" 
                                                placeholder="${defaultLang.toUpperCase()}"
                                                value="${category.name[defaultLang] || ''}"
                                                data-category="${index}"
                                                data-field="name"
                                                data-lang="${defaultLang}"
                                            />
                                            <input 
                                                type="text"
                                                placeholder="${secondLang.toUpperCase()}"
                                                value="${secondLang && category.name[secondLang] ? category.name[secondLang] : ''}"
                                                data-category="${index}"
                                                data-field="name"
                                                data-lang="${secondLang}"
                                            />
                                        </div>
                                    </div>
                                    
                                    <div class="input-group">
                                        <label>Description</label>
                                        <div class="inline-inputs">
                                            <textarea 
                                                placeholder="${defaultLang.toUpperCase()}"
                                                data-category="${index}"
                                                data-field="description"
                                                data-lang="${defaultLang}"
                                            >${category.description[defaultLang] || ''}</textarea>
                                            <textarea 
                                                placeholder="${secondLang.toUpperCase()}"
                                                data-category="${index}"
                                                data-field="description"
                                                data-lang="${secondLang}"
                                            >${secondLang && category.description[secondLang] ? category.description[secondLang] : ''}</textarea>
                                        </div>
                                    </div>
                                    
                                    <div class="control-attributes">
                                        <div class="checkbox-group">
                                            <label class="checkbox-label">
                                                <input 
                                                    type="checkbox" 
                                                    data-category="${index}"
                                                    data-field="in_store_only" 
                                                    ${category.control_attribute?.in_store_only ? 'checked' : ''}
                                                >
                                                In-store Only
                                            </label>
                                            
                                            <label class="checkbox-label">
                                                <input 
                                                    type="checkbox" 
                                                    data-category="${index}"
                                                    data-field="online_available" 
                                                    ${category.control_attribute?.online_available !== false ? 'checked' : ''}
                                                >
                                                Online Available
                                            </label>
                                        </div>
                                    </div>
                                    
                                    <div class="items-container">
                                        <h4>Category Items</h4>
                                        <collapsible-item-list id="category-items-${index}" data-category="${index}"></collapsible-item-list>
                                    </div>
                                    
                                    <button class="delete-btn delete-category-btn" data-index="${index}">Delete Category</button>
                                </div>
                            </div>
                        `).join('') || '<p>No modifier categories added yet</p>'}
                    </div>
                </div>
                
                <div class="actions">
                    <button class="delete-btn" id="delete-all">Delete Entire Modifier Category</button>
                    <button class="save-btn" id="save-all">Save Modifier Category</button>
                </div>
            </div>
        `;

        this.addEventListeners();
    }

    addEventListeners() {
        // Main inputs
        this.shadowRoot.querySelectorAll('input[data-field], textarea[data-field]').forEach(input => {
            if (!input.hasAttribute('data-category')) {
                input.addEventListener('input', (e) => {
                    const field = e.target.dataset.field;
                    this.handleInputChange(e, field);
                });
            }
        });
        
        // Toggle selection editor
        const toggleSelectionBtn = this.shadowRoot.getElementById('toggle-selection');
        if (toggleSelectionBtn) {
            toggleSelectionBtn.addEventListener('click', () => this.toggleSelectionEditor());
        }
        
        // Selection editor save
        if (this.expanded.selection) {
            const selectionEditor = this.shadowRoot.querySelector('#selection-editor');
            if (selectionEditor) {
                selectionEditor.data = this._data.selection || [];
                selectionEditor.updateLanguages(this.languageSettings);
                selectionEditor.addEventListener('save-selection', this.handleSelectionSave.bind(this));
            }
        }
        
        // Category toggle
        this.shadowRoot.querySelectorAll('.category-header').forEach(header => {
            header.addEventListener('click', (e) => {
                const index = parseInt(e.currentTarget.dataset.index);
                this.toggleCategoryContent(index);
            });
        });
        
        // Category inputs
        this.shadowRoot.querySelectorAll('input[data-category], textarea[data-category]').forEach(input => {
            input.addEventListener('input', (e) => {
                const categoryIndex = parseInt(e.target.dataset.category);
                const field = e.target.dataset.field;
                this.handleCategoryInputChange(e, categoryIndex, field);
            });
        });
        
        // Category control attributes
        this.shadowRoot.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const categoryIndex = e.target.hasAttribute('data-category') ? 
                    parseInt(e.target.dataset.category) : null;
                this.handleControlAttributeChange(e, categoryIndex);
            });
        });
        
        // Category item lists
        Object.keys(this.expanded.categories).forEach(categoryIndex => {
            if (this.expanded.categories[categoryIndex]) {
                const itemList = this.shadowRoot.querySelector(`#category-items-${categoryIndex}`);
                if (itemList && this._data.modifier_category[categoryIndex]) {
                    itemList.data = this._data.modifier_category[categoryIndex].item || [];
                    itemList.updateLanguages(this.languageSettings);
                    itemList.addEventListener('save-items', (e) => {
                        this.handleCategoryItemsSave(e, parseInt(categoryIndex));
                    });
                }
            }
        });
        
        // Add category button
        const addCategoryBtn = this.shadowRoot.getElementById('add-category');
        if (addCategoryBtn) {
            addCategoryBtn.addEventListener('click', () => this.addModifierCategory());
        }
        
        // Delete category buttons
        this.shadowRoot.querySelectorAll('.delete-category-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(e.target.dataset.index);
                this.deleteModifierCategory(index);
            });
        });
        
        // Save button
        const saveBtn = this.shadowRoot.getElementById('save-all');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveModifierCategory());
        }
        
        // Delete all button
        const deleteBtn = this.shadowRoot.getElementById('delete-all');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => this.deleteAllModifiers());
        }
    }
}

customElements.define('modifier-category-editor', ModifierCategoryEditor);
