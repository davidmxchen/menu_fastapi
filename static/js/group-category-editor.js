class GroupCategoryEditor extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        // Language settings
        this.languageSettings = {
            default_language: "en",
            second_language: "zh"
        };
        // Default group category data
        this._data = {
            name: { en: 'New Group Category', zh: '' },
            description: { en: '', zh: '' },
            group_category: [],
            control_attribute: {
                in_store_only: false,
                online_available: true
            }
        };
        this.hasAvailableHours = false; // Track if available hours are enabled
        this.hasSelections = false; // Track if selections are enabled
        this.hasModifiers = false; // Track if modifiers are enabled
        this.showAvailableHours = false; // Track if available hours section is shown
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
            .inline-inputs input, .inline-inputs textarea {
                flex: 1;
            }
            label {
                display: block;
                font-weight: bold;
                margin-bottom: 4px;
            }
            input, textarea {
                width: 100%;
                padding: 8px;
                box-sizing: border-box;
                border: 1px solid #ccc;
                border-radius: 4px;
            }
            textarea {
                height: 80px;
            }
            .section {
                margin-top: 20px;
                padding: 16px;
                background: white;
                border-radius: 4px;
                box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            }
            
            /* Add these new styles for the scrollable subcategories section */
            .subcategories-container {
                max-height: 400px;
                overflow-y: auto;
                padding-right: 8px; /* Add some padding for the scrollbar */
                margin-bottom: 16px;
            }
            
            /* Add a subtle scrollbar styling for better UX */
            .subcategories-container::-webkit-scrollbar {
                width: 8px;
            }
            
            .subcategories-container::-webkit-scrollbar-track {
                background: #f1f1f1;
                border-radius: 4px;
            }
            
            .subcategories-container::-webkit-scrollbar-thumb {
                background: #c1c1c1;
                border-radius: 4px;
            }
            
            .subcategories-container::-webkit-scrollbar-thumb:hover {
                background: #a8a8a8;
            }

            .actions {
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
            .control-attributes {
                display: flex;
                gap: 16px;
                margin-bottom: 16px;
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
            h2 {
                color: #333;
                margin-top: 0;
            }
            .section-title {
                font-size: 16px;
                font-weight: bold;
                margin-bottom: 16px;
                color: #444;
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
        `;
    }

    getLanguages() {
        return this.languageSettings || { default_language: "en", second_language: "zh" };
    }

    updateLanguages(langSettings) {
        if (!langSettings) return;
        
        // Store old language settings for data conversion
        const oldDefault = this.languageSettings.default_language;
        const oldSecond = this.languageSettings.second_language;
        
        // Update language settings
        this.languageSettings = langSettings;
        
        // Update data fields that have language keys
        if (this._data) {
            // Update name and description
            ['name', 'description'].forEach(field => {
                if (this._data[field]) {
                    const newData = {};
                    newData[langSettings.default_language] = this._data[field][oldDefault] || '';
                    newData[langSettings.second_language] = this._data[field][oldSecond] || '';
                    this._data[field] = newData;
                }
            });
        }
        
        // Update child components
        this.updateChildComponents();
    }

    updateChildComponents() {
        const categoryList = this.shadowRoot.querySelector('collapsible-category-list');
        if (categoryList) {
            categoryList.data = this._data.group_category;
            categoryList.updateLanguages(this.languageSettings);
        }
    }

    set data(value) {
        if (!value) return;
        this._data = value;
        
        // Check if available_hour exists in the data
        this.hasAvailableHours = !!(this._data.control_attribute && this._data.control_attribute.available_hour);
        console.log('Available hours detected:', this.hasAvailableHours);

        // Check if selection exists in the data
        this.hasSelections = !!(this._data.selection && Array.isArray(this._data.selection));
        console.log('Selections detected:', this.hasSelections);

        // Check if modifier exists in the data
        this.hasModifiers = !!(this._data.modifier && Array.isArray(this._data.modifier));
        console.log('Modifiers detected:', this.hasModifiers);
        
        this.render();
        this.initializeSubComponents();
    }

    get data() {
        return this._data;
    }

    initializeSubComponents() {
        if (!this._data) return;

        // Initialize category list if there are subcategories
        if (this._data.group_category) {
            const categoryList = this.shadowRoot.querySelector('collapsible-category-list');
            if (categoryList) {
                categoryList.data = this._data.group_category;
                categoryList.updateLanguages(this.languageSettings);
            }
        }
        
        // Fix for selection editor language issue
        if (this.hasSelections) {
            const selectionEditor = this.shadowRoot.querySelector('#selection-editor');
            if (selectionEditor) {
                selectionEditor.data = this._data.selection || [];
                
                // Make sure we're providing valid language settings
                if (this.languageSettings && this.languageSettings.default_language) {
                    console.log('Updating selection editor languages:', this.languageSettings);
                    selectionEditor.updateLanguages(this.languageSettings);
                } else {
                    console.warn('Missing language settings for selection editor');
                    // Provide default language settings as fallback
                    selectionEditor.updateLanguages({
                        default_language: 'en',
                        second_language: ''
                    });
                }
            }
        }

        // Initialize modifier editor if it's enabled
        if (this.hasModifiers) {
            const modifierEditor = this.shadowRoot.querySelector('#modifier-editor');
            if (modifierEditor) {
                modifierEditor.data = this._data.modifier || [];
                modifierEditor.updateLanguages(this.languageSettings);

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
        if (!this._data.control_attribute) {
            this._data.control_attribute = {};
        }
        this._data.control_attribute[field] = value;
    }

    handleCategoriesSave(e) {
        this._data.group_category = e.detail.categories;
    }

    toggleAvailableHours() {
        this.showAvailableHours = !this.showAvailableHours;
        // Set hasAvailableHours and update control_attribute as needed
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
        this.initializeSubComponents(); // This will now properly set up the selection editor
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
        
        // Make sure we don't include available_hour if not enabled
        if (!this.hasAvailableHours && this._data.control_attribute && this._data.control_attribute.available_hour) {
            delete this._data.control_attribute.available_hour;
        }

        // Make sure we don't include selection if not enabled
        if (!this.hasSelections && this._data.selection) {
            delete this._data.selection;
        }

        // Make sure we don't include modifier if not enabled
        if (!this.hasModifiers && this._data.modifier) {
            delete this._data.modifier;
        }
        
        const event = new CustomEvent('save-group-category', {
            detail: {
                groupCategory: this._data
            },
            bubbles: true,
            composed: true
        });
        this.dispatchEvent(event);
    }

    deleteCategory() {
        if (confirm('Are you sure you want to delete this group category?')) {
            const event = new CustomEvent('delete-group-category', {
                detail: {
                    groupCategory: this._data
                },
                bubbles: true,
                composed: true
            });
            this.dispatchEvent(event);
        }
    }

    render() {
        // Add safety checks for language settings
        const languageSettings = this.languageSettings || { default_language: 'en', second_language: '' };
        const defaultLang = languageSettings.default_language || 'en';
        const secondLang = languageSettings.second_language || '';
        
        console.log('Rendering with languages:', defaultLang, secondLang);

        this.shadowRoot.innerHTML = `
            <style>${GroupCategoryEditor.styles}</style>
            <div class="editor-container">
                <h2>Edit Group Category</h2>
                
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
                            placeholder="${secondLang ? secondLang.toUpperCase() : ''}"
                            value="${secondLang && this._data.name[secondLang] ? this._data.name[secondLang] : ''}"
                            data-field="name"
                            data-lang="${secondLang}"
                        />
                    </div>
                </div>
                
                <div class="form-group">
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
                        >${this._data.description[secondLang] || ''}</textarea>
                    </div>
                </div>
                
                <!-- Move control attributes to a separate section -->
                <div class="section">
                    <div class="section-title">Control Attributes</div>
                    
                    <div class="checkbox-group">
                        <label class="checkbox-label">
                            <input type="checkbox" id="in-store-only" 
                                ${this._data.control_attribute?.in_store_only ? 'checked' : ''}>
                            In-store Only
                        </label>
                        
                        <label class="checkbox-label">
                            <input type="checkbox" id="online-available" 
                                ${this._data.control_attribute?.online_available !== false ? 'checked' : ''}>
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
                
                <div class="section">
                    <div class="section-title">Subcategories</div>
                    <div class="subcategories-container">
                        <collapsible-category-list></collapsible-category-list>
                    </div>
                </div>
                
                <div class="actions">
                    <button class="delete-category">Delete Group Category</button>
                    <button class="save-category">Save Group Category</button>
                </div>
            </div>
        `;

        this.addEventListeners();
    }

    addEventListeners() {
        // Add input event listeners
        this.shadowRoot.querySelectorAll('input[data-field], textarea[data-field]').forEach(input => {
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

        // Add category list event listener
        const categoryList = this.shadowRoot.querySelector('collapsible-category-list');
        if (categoryList) {
            categoryList.addEventListener('save-categories', this.handleCategoriesSave.bind(this));
        }

        // Add toggle hours button event listener
        const toggleHoursBtn = this.shadowRoot.getElementById('toggle-hours-btn');
        if (toggleHoursBtn) {
            toggleHoursBtn.addEventListener('click', () => this.toggleAvailableHours());
        }

        // Add available hours event listener only if it's enabled
        if (this.hasAvailableHours) {
            const availableHoursEditor = this.shadowRoot.querySelector('#available-hours');
            if (availableHoursEditor) {
                // Ensure we pass the data from the server if it exists
                if (this._data.control_attribute && this._data.control_attribute.available_hour) {
                    console.log('Setting available hours from server data:', this._data.control_attribute.available_hour);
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
                    alert('Available hours saved to group category');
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
                selectionEditor.updateLanguages(this.languageSettings);
                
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
                modifierEditor.updateLanguages(this.languageSettings);
                
                modifierEditor.addEventListener('save-modifier', (e) => {
                    this._data.modifier = e.detail.modifier;
                });
            }
        }

        // Add save/delete button listeners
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

customElements.define('group-category-editor', GroupCategoryEditor);
