class CategoryElementEditor extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        // Simplified language settings
        this.languages = {
            default_language: "en",
            second_language: "zh"
        };
        // category data
        this._data = {
            name: { en: 'New Category', zh: '' },
            description: { en: '', zh: '' },
            control_attribute: {
                in_store_only: false,
                online_available: true
            },
            item: [],
            selection: [],
            modifier: [],
            languages: {
                default_language: "en",
                second_language: "zh"
            }
        };
        this.hasAvailableHours = false; // Track if available hours are enabled
        this.hasSelections = false; // Track if selections are enabled
        this.hasModifiers = false; // Track if modifiers are enabled
    }

    static get styles() {
        return `
            :host {
                display: block;
                padding: 16px;
                border: 1px solid #ddd;
                border-radius: 4px;
                background-color: #f5f5f5;
            }
            .form-group {
                margin-bottom: 16px;
            }
            .inline-inputs {
                display: flex;
                gap: 8px;
            }
            .inline-inputs input {
                flex: 1;
            }
            label {
                display: block;
                font-weight: bold;
                margin-bottom: 4px;
            }
            input, select {
                width: 100%;
                padding: 8px;
                border: 1px solid #ddd;
                border-radius: 4px;
                box-sizing: border-box;
                font-size: 14px;
            }
            .section {
                margin-top: 20px;
                padding: 16px;
                background: white;
                border-radius: 4px;
                box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            }
            .section-title {
                font-size: 16px;
                font-weight: bold;
                margin-bottom: 16px;
                color: #444;
            }
            .action-buttons {
                display: flex;
                gap: 8px;
                margin-top: 16px;
            }
            .delete-category, .save-category {
                flex: 1;
                background-color: #dc3545;
                color: white;
                border: none;
                padding: 12px;
                border-radius: 8px;
                font-size: 18px;
                cursor: pointer;
                margin-top: 16px;
            }
            .save-category {
                background-color: #6200ee;
            }
            .checkbox-group {
                display: flex;
                gap: 16px;
                margin-bottom: 12px;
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
            .toggle-hours-btn {
                background-color: #4CAF50;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 4px;
                cursor: pointer;
                margin-bottom: 12px;
                font-weight: bold;
            }
            .remove-hours-btn {
                background-color: #f44336;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 4px;
                cursor: pointer;
                margin-bottom: 12px;
                font-weight: bold;
            }
            .toggle-selections-btn {
                background-color: #4CAF50;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 4px;
                cursor: pointer;
                margin-bottom: 12px;
                font-weight: bold;
            }
            .remove-selections-btn {
                background-color: #f44336;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 4px;
                cursor: pointer;
                margin-bottom: 12px;
                font-weight: bold;
            }
            .toggle-modifiers-btn {
                background-color: #4CAF50;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 4px;
                cursor: pointer;
                margin-bottom: 12px;
                font-weight: bold;
            }
            .remove-modifiers-btn {
                background-color: #f44336;
                color: white;
                border: none;
                padding: 8px 12px;
                border-radius: 4px;
                cursor: pointer;
                margin-bottom: 12px;
                font-weight: bold;
            }
        `;
    }

    getLanguages() {
        return this.languages || { default_language: "en", second_language: "zh" };
    }

    updateLanguages(langData) {
        const oldDefault = this.languages.default_language;
        const oldSecond = this.languages.second_language;
        console.log('updating languages:', langData);
        this.languages = langData;

        // Update data with new language keys
        const fieldsToUpdate = ['name', 'description'];
        fieldsToUpdate.forEach(field => {
            const newData = {};
            newData[langData.default_language] = this._data[field][oldDefault] || '';
            newData[langData.second_language] = this._data[field][oldSecond] || '';
            this._data[field] = newData;
        });       
        
        const value = this._data;
        // update this editor's prototype
        this._data = {
            
            name: {
                [this.languages.default_language]: value.name?.[this.languages.default_language] || '',
                [this.languages.second_language]: value.name?.[this.languages.second_language] || ''
            },
            description: {
                [this.languages.default_language]: value.description?.[this.languages.default_language] || '',
                [this.languages.second_language]: value.description?.[this.languages.second_language] || ''
            },
            control_attribute: value.control_attribute || {
                in_store_only: false,
                online_available: true
            },
            item: value.item || [],
            selection: value.selection || [],
            modifier: value.modifier || [],
            choice: value.choice || null,
        };
        
        this.render();
        // Update child components
        this.updateChildComponents();       

    }

    updateChildComponents() {
        const selectionEditor = this.shadowRoot.querySelector('selection-element-editor');
        if (selectionEditor) {
            selectionEditor.data = this._data.selection;
            selectionEditor.updateLanguages(this.languages);
        }

        const itemList = this.shadowRoot.querySelector('collapsible-item-list');
        if (itemList) {
            itemList.data = this._data.item;
            itemList.updateLanguages(this.languages);
        }

        const modifierEditor = this.shadowRoot.querySelector('modifier-element-editor');
        if (modifierEditor) {
            modifierEditor.data = this._data.modifier;
            modifierEditor.updateLanguages(this.languages);
        }
    }

    set data(value) {
        if (!value) return;
        console.log('setting category data:', value);
        this._data = value;
        
        // Check if available_hour exists in the data
        this.hasAvailableHours = !!(this._data.control_attribute && this._data.control_attribute.available_hour);
        
        // Check if selection exists in the data
        this.hasSelections = !!(this._data.selection && Array.isArray(this._data.selection));

        // Check if modifier exists in the data
        this.hasModifiers = !!(this._data.modifier && Array.isArray(this._data.modifier));
        
        console.log('start rendering category data is now:', this._data);
        this.render();
        this.initializeSubComponents();
    }

    get data() {
        return this._data;
    }

    initializeSubComponents() {
        if (!this._data) return;

        // Initialize selection editor if there's selection data
        if (this._data.selection) {
            const selectionEditor = this.shadowRoot.querySelector('selection-element-editor');
            if (selectionEditor) {
                selectionEditor.data = this._data.selection;
                selectionEditor.updateLanguages(this.languages);
            }
        }

        // Initialize collapsible item list if there are items
        if (this._data.item) {
            const itemList = this.shadowRoot.querySelector('collapsible-item-list');
            if (itemList) {
                itemList.data = this._data.item;
                itemList.updateLanguages(this.languages);
            }
        }

        // Initialize modifier editor if modifiers are enabled
        if (this.hasModifiers) {
            const modifierEditor = this.shadowRoot.querySelector('#modifier-editor');
            if (modifierEditor) {
                modifierEditor.data = this._data.modifier || [];
                modifierEditor.updateLanguages(this.languages);

                modifierEditor.addEventListener('save-modifier', (e) => {
                    this._data.modifier = e.detail.modifier;
                    console.log('Updated modifiers:', this._data.modifier);
                });
            }
        }
    }

    handleInputChange(event, field) {
        const lang = event.target.dataset.lang;
        if (!this._data[field]) {
            this._data[field] = {};
        }
        this._data[field][lang] = event.target.value;
    }

    handleControlAttributeChange(field, value) {
        this._data.control_attribute[field] = value;
    }

    handleSelectionSave(e) {
        this._data.selection = e.detail.selection;
    }

    handleItemsSave(e) {
        this._data.item = e.detail.items;
    }

    toggleAvailableHours() {
        this.hasAvailableHours = !this.hasAvailableHours;
        
        if (!this.hasAvailableHours && this._data.control_attribute) {
            // Remove available_hour property when toggled off
            delete this._data.control_attribute.available_hour;
        } else if (this.hasAvailableHours && (!this._data.control_attribute || !this._data.control_attribute.available_hour)) {
            // Initialize empty available_hour structure when toggled on
            if (!this._data.control_attribute) {
                this._data.control_attribute = {};
            }
            this._data.control_attribute.available_hour = {
                Monday: { from: '', to: '' },
                Tuesday: { from: '', to: '' },
                Wednesday: { from: '', to: '' },
                Thursday: { from: '', to: '' },
                Friday: { from: '', to: '' },
                Saturday: { from: '', to: '' },
                Sunday: { from: '', to: '' },
                Holiday: { from: '', to: '' }
            };
        }
        
        this.render();
        this.initializeSubComponents();
    }

    toggleSelections() {
        this.hasSelections = !this.hasSelections;
        
        if (!this.hasSelections) {
            // Remove selection property when toggled off
            delete this._data.selection;
        } else {
            // Initialize empty selection array when toggled on
            this._data.selection = [];
        }
        
        this.render();
        this.initializeSubComponents();
    }

    toggleModifiers() {
        this.hasModifiers = !this.hasModifiers;

        if (!this.hasModifiers) {
            // Remove modifier property when toggled off
            delete this._data.modifier;
        } else {
            // Initialize empty modifier array when toggled on
            this._data.modifier = [];
        }

        this.render();
        this.initializeSubComponents();
    }

    saveCategory() {
        // Ensure control_attribute exists before saving
        if (!this._data.control_attribute) {
            this._data.control_attribute = {};
        }
        
        // Explicitly check for checkbox values to ensure they're included
        const inStoreOnly = this.shadowRoot.getElementById('in-store-only');
        const onlineAvailable = this.shadowRoot.getElementById('online-available');
        
        if (inStoreOnly) {
            this._data.control_attribute.in_store_only = inStoreOnly.checked;
        }
        
        if (onlineAvailable) {
            this._data.control_attribute.online_available = onlineAvailable.checked;
        }
        
        // Create a clean copy of the category data
        const cleanData = { ...this._data };
        
        // Ensure control_attribute is properly included
        if (!cleanData.control_attribute) {
            cleanData.control_attribute = {};
        }
        
        // Explicitly set the control_attribute values from the UI
        cleanData.control_attribute.in_store_only = inStoreOnly ? inStoreOnly.checked : false;
        cleanData.control_attribute.online_available = onlineAvailable ? onlineAvailable.checked : true;
        
        // Remove empty selection array (if it exists and is empty)
        if (cleanData.selection && Array.isArray(cleanData.selection) && cleanData.selection.length === 0) {
            delete cleanData.selection;
        }
        
        // Remove empty children array (if it exists and is empty)
        if (cleanData.children && Array.isArray(cleanData.children) && cleanData.children.length === 0) {
            delete cleanData.children;
        }
        
        // Keep item array even if empty (as per your requirement)
        if (!cleanData.item) {
            cleanData.item = [];
        }
        
        // Make sure we don't include available_hour if not enabled
        if (!this.hasAvailableHours && cleanData.control_attribute && cleanData.control_attribute.available_hour) {
            delete cleanData.control_attribute.available_hour;
        }
        
        // Make sure we don't include selection if not enabled
        if (!this.hasSelections && cleanData.selection) {
            delete cleanData.selection;
        }

        // Make sure we don't include modifier if not enabled
        if (!this.hasModifiers && cleanData.modifier) {
            delete cleanData.modifier;
        }
        
        console.log('saving category, the cleaned data is now:', cleanData);
        this.dispatchEvent(new CustomEvent('save-category', {
            detail: { category: cleanData },
            bubbles: true,
            composed: true
        }));
    }

    deleteCategory() {
        console.log('deleting category:', this._data);
        this.dispatchEvent(new CustomEvent('delete-category', {
            detail: { category: this._data },
            bubbles: true,
            composed: true
        }));
    }

    render() {
        const defaultLang = this.languages.default_language || 'en';
        const secondLang = this.languages.second_language || 'zh';

        this.shadowRoot.innerHTML = `
            <style>${CategoryElementEditor.styles}</style>
            <div class="editor-container">
                <div class="form-group">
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
                            value="${this._data.name[secondLang] || ''}"
                            data-field="name"
                            data-lang="${secondLang}"
                        />
                    </div>
                </div>

                <div class="form-group">
                    <label>Description</label>
                    <div class="inline-inputs">
                        <input 
                            type="text"
                            placeholder="${defaultLang.toUpperCase()}"
                            value="${this._data.description[defaultLang] || ''}"
                            data-field="description"
                            data-lang="${defaultLang}"
                        />
                        <input 
                            type="text"
                            placeholder="${secondLang.toUpperCase()}"
                            value="${this._data.description[secondLang] || ''}"
                            data-field="description"
                            data-lang="${secondLang}"
                        />
                    </div>
                </div>

                <div class="section">
                    <div class="section-title">Control Attributes</div>
                    
                    <div class="checkbox-group">
                        <label class="checkbox-label">
                            <input type="checkbox" 
                                id="in-store-only"
                                ${this._data?.control_attribute?.in_store_only ? 'checked' : ''}>
                            In Store Only
                        </label>
                        
                        <label class="checkbox-label">
                            <input type="checkbox"
                                id="online-available"
                                ${this._data?.control_attribute?.online_available !== false ? 'checked' : ''}>
                            Online Available
                        </label>
                    </div>
                    
                    ${this.hasAvailableHours ? `
                        <button class="remove-hours-btn" id="toggle-hours-btn">Remove Available Hours</button>
                        <available-hour-editor id="available-hours"></available-hour-editor>
                    ` : `
                        <button class="toggle-hours-btn" id="toggle-hours-btn">Add Available Hours</button>
                    `}
                </div>

                <div class="section">
                    <div class="section-title">Selections</div>
                    
                    ${this.hasSelections ? `
                        <button class="remove-selections-btn" id="toggle-selections-btn">Remove Selections</button>
                        <selection-element-editor id="selection-editor"></selection-element-editor>
                    ` : `
                        <button class="toggle-selections-btn" id="toggle-selections-btn">Add Selections</button>
                    `}
                </div>

                <div class="section">
                    <div class="section-title">Modifiers</div>
                    
                    ${this.hasModifiers ? `
                        <button class="remove-modifiers-btn" id="toggle-modifiers-btn">Remove Modifiers</button>
                        <modifier-element-editor id="modifier-editor"></modifier-element-editor>
                    ` : `
                        <button class="toggle-modifiers-btn" id="toggle-modifiers-btn">Add Modifiers</button>
                    `}
                </div>

                ${this._data?.item? `
                    <div class="section">
                        <div class="section-title">Items</div>
                        <collapsible-item-list></collapsible-item-list>
                    </div>
                ` : ''}
               
            </div> 
            <div class="action-buttons">
                <button class="delete-category">Delete This Category</button>
                <button class="save-category">Save Category</button>
            </div>
        `;

        this.addEventListeners();
    }

    addEventListeners() {
        // Add input event listeners
        this.shadowRoot.querySelectorAll('input[type="text"]').forEach(input => {
            input.addEventListener('input', (e) => {
                const field = e.target.dataset.field;
                this.handleInputChange(e, field);
            });
        });

        // Fix checkbox event listeners to ensure they update control_attribute properly
        const inStoreOnly = this.shadowRoot.getElementById('in-store-only');
        if (inStoreOnly) {
            inStoreOnly.addEventListener('change', (e) => {
                if (!this._data.control_attribute) {
                    this._data.control_attribute = {};
                }
                this._data.control_attribute.in_store_only = e.target.checked;
                console.log('Updated in_store_only:', this._data.control_attribute.in_store_only);
            });
        }

        const onlineAvailable = this.shadowRoot.getElementById('online-available');
        if (onlineAvailable) {
            onlineAvailable.addEventListener('change', (e) => {
                if (!this._data.control_attribute) {
                    this._data.control_attribute = {};
                }
                this._data.control_attribute.online_available = e.target.checked;
                console.log('Updated online_available:', this._data.control_attribute.online_available);
            });
        }

        // Add selection editor event listener
        const selectionEditor = this.shadowRoot.querySelector('selection-element-editor');
        if (selectionEditor) {
            selectionEditor.addEventListener('save-selection', this.handleSelectionSave.bind(this));
        }

        // Add item list event listener
        const itemList = this.shadowRoot.querySelector('collapsible-item-list');
        if (itemList) {
            itemList.addEventListener('save-items', this.handleItemsSave.bind(this));
        }

        // Add toggle hours button event listener
        const toggleHoursBtn = this.shadowRoot.getElementById('toggle-hours-btn');
        if (toggleHoursBtn) {
            toggleHoursBtn.addEventListener('click', () => this.toggleAvailableHours());
        }

        // Add available hours event listener
        if (this.hasAvailableHours) {
            const availableHoursEditor = this.shadowRoot.querySelector('#available-hours');
            if (availableHoursEditor) {
                if (this._data.control_attribute && this._data.control_attribute.available_hour) {
                    availableHoursEditor.data = this._data.control_attribute.available_hour;
                }
                
                availableHoursEditor.addEventListener('change', (e) => {
                    if (!this._data.control_attribute) {
                        this._data.control_attribute = {};
                    }
                    this._data.control_attribute.available_hour = e.detail.data;
                });
                
                availableHoursEditor.addEventListener('save', (e) => {
                    if (!this._data.control_attribute) {
                        this._data.control_attribute = {};
                    }
                    this._data.control_attribute.available_hour = e.detail.data;
                    // Show confirmation message
                    alert('Available hours saved to category');
                });
            }
        }

        // Add toggle selections button event listener
        const toggleSelectionsBtn = this.shadowRoot.getElementById('toggle-selections-btn');
        if (toggleSelectionsBtn) {
            toggleSelectionsBtn.addEventListener('click', () => this.toggleSelections());
        }

        // Add selection editor event listener if it's enabled
        if (this.hasSelections) {
            const selectionEditor = this.shadowRoot.querySelector('#selection-editor');
            if (selectionEditor) {
                selectionEditor.data = this._data.selection || [];
                selectionEditor.updateLanguages(this.languages);
                
                selectionEditor.addEventListener('save-selection', (e) => {
                    this._data.selection = e.detail.selection;
                });
            }
        }

        // Add toggle modifiers button event listener
        const toggleModifiersBtn = this.shadowRoot.getElementById('toggle-modifiers-btn');
        if (toggleModifiersBtn) {
            toggleModifiersBtn.addEventListener('click', () => this.toggleModifiers());
        }

        // Add modifier editor event listener if it's enabled
        if (this.hasModifiers) {
            const modifierEditor = this.shadowRoot.querySelector('#modifier-editor');
            if (modifierEditor) {
                modifierEditor.data = this._data.modifier || [];
                modifierEditor.updateLanguages(this.languages);

                modifierEditor.addEventListener('save-modifier', (e) => {
                    this._data.modifier = e.detail.modifier;
                    console.log('Updated modifiers:', this._data.modifier);
                });
            }
        }

        const saveButton = this.shadowRoot.querySelector('.save-category');
        if (saveButton) {
            saveButton.addEventListener('click', () => this.saveCategory());
        }

        const deleteButton = this.shadowRoot.querySelector('.delete-category');
        if (deleteButton) {
            deleteButton.addEventListener('click', () => this.deleteCategory());
        }
    }

}

customElements.define('category-element-editor', CategoryElementEditor);