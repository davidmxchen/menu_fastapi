// collapsible-item-editor.js
class CollapsibleItemEditor extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.isExpanded = false;
        this._data = null;
        this.index = 0;
        this.languages = {default_language: "en", second_language: "zh"};
    }

    static get styles() {
        return `
            :host {
                display: block;
                font-family: Arial, sans-serif;
            }
            .accordion {
                border: 1px solid #ddd;
                border-radius: 4px;
                margin-bottom: 8px;
                background: #f5f5f5;
            }
            .accordion-header {
                padding: 12px 16px;
                background: silver;
                cursor: pointer;
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-radius: 4px;
                user-select: none;
            }
            .accordion-header:hover {
                background: silvergrey;
            }
            .accordion-content {
                max-height: 0;
                overflow: hidden;
                transition: max-height 0.3s ease-out;
                background: silvergrey;
            }
            .accordion-content.expanded {
                max-height: 2000px;
                transition: max-height 0.5s ease-in;
            }
            .chevron {
                transition: transform 0.3s ease;
                font-size: 20px;
            }
            .chevron.expanded {
                transform: rotate(180deg);
            }
            .editor-container {
                padding: 4px;
            }
            .form-group {
                margin-bottom: 16px;
            }
            .status-indicator {
                font-size: 12px;
                color: #666;
                margin-left: 8px;
            }
            item-element-editor {
                margin: 0;
                border: none;
                background: none;
            }

            .button-container {
                display: flex;
                gap: 8px;
                background: #f5f5f5;
                padding: 10px;
            }

            .button-container button {
                flex: 1;
                padding: 8px 16px;
            }
            
            .save-button {
                background-color: #4CAF50;
                color: white;
                border: none;
                padding: 8px 16px;
                border-radius: 4px;
                cursor: pointer;
            }
            
            .delete-button {
                background-color: #f44336;
                color: white;
                border: none;
                padding: 8px 16px;
                border-radius: 4px;
                cursor: pointer;
            }
            
            .save-button:hover {
                background-color: #45a049;
            }
            
            .delete-button:hover {
                background-color: #da190b;
            }

            /* Add styles for the modifier section */
            .modifier-section {
                margin-top: 16px;
                padding-top: 16px;
                border-top: 1px solid #ddd;
            }

            .section-header {
                font-weight: bold;
                margin-bottom: 8px;
                color: #333;
                font-size: 16px;
            }
        `;
    }

    updateLanguages(languages) {    
        this.languages = languages;
        
        const itemEditor = this.shadowRoot.querySelector('item-element-editor');
        if (itemEditor) {
            itemEditor.updateLanguages(languages);
        }
        
        const modifierEditor = this.shadowRoot.querySelector('modifier-element-editor');
        if (modifierEditor) {
            modifierEditor.updateLanguages(languages);
        }
        
        this.render();
    }

    set data(value) {
        this._data = value;
        if (!this._data.modifier) {
            this._data.modifier = [];
        }
        this.render();
    }

    get data() {
        return this._data;
    }

    render() {
        this.shadowRoot.innerHTML = `
            <style>${CollapsibleItemEditor.styles}</style>
            <div class="accordion">
                <div class="accordion-header" @click="toggleAccordion">
                    <div>
                        <span>${this._data?.name?.en || 'New Item'}</span>
                        <span class="status-indicator">${this.isExpanded ? 'Editing...' : 'Click to edit'}</span>
                    </div>
                    <span class="chevron ${this.isExpanded ? 'expanded' : ''}">▼</span>
                </div>
                <div class="accordion-content ${this.isExpanded ? 'expanded' : ''}">
                    <div class="editor-container">
                        <item-element-editor .data=${this._data}></item-element-editor>
                        
                        <!-- Add modifier section -->
                        <div class="modifier-section">
                            <div class="section-header">Item Modifiers</div>
                            <modifier-element-editor id="modifier-editor"></modifier-element-editor>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Add event listeners
        this.shadowRoot.querySelector('.accordion-header').addEventListener('click', () => this.toggleAccordion());

        // Initialize the editors if expanded
        if (this.isExpanded) {
            // Set up item editor
            const itemEditor = this.shadowRoot.querySelector('item-element-editor');
            itemEditor.data = this._data;
            itemEditor.updateLanguages(this.languages);
            itemEditor.addEventListener('save-item', (e) => this.handleSave(e));
            itemEditor.addEventListener('delete-item', () => this.handleDelete());
            
            // Set up modifier editor
            const modifierEditor = this.shadowRoot.querySelector('modifier-element-editor');
            modifierEditor.data = this._data.modifier || [];
            modifierEditor.updateLanguages(this.languages);
            modifierEditor.addEventListener('save-modifier', (e) => this.handleModifierSave(e));
        }
    }

    toggleAccordion() {
        this.isExpanded = !this.isExpanded;
        this.render();
    }

    handleSave(e) {
        this.isExpanded = false;
        this._data = e.detail.item;
        const editor = this.shadowRoot.querySelector('item-element-editor');
        editor.data = this._data;
        this.render();
        console.log('fire event saving item to category to save this item:', this._data);
        // Forward the event
        this.dispatchEvent(new CustomEvent('save-item', {
            detail: { item: this._data }
        }));
    }

    handleDelete() {
        // Fire delete event
        console.log('fire event deleting item to category to delete this item:', this._data);
        this.dispatchEvent(new CustomEvent('delete-item', {
            detail: { item: this._data }
        }));
    }

    handleModifierSave(e) {
        console.log('Received modifier save event:', e.detail);
        
        // Update the item's modifier data
        this._data.modifier = e.detail.modifier;
        
        // Forward the event to indicate the item has been updated with new modifier data
        this.dispatchEvent(new CustomEvent('save-item', {
            detail: { item: this._data },
            bubbles: true,
            composed: true
        }));
        
        // Optionally, provide feedback that the modifiers were saved
        const modifierEditor = this.shadowRoot.querySelector('modifier-element-editor');
        if (modifierEditor) {
            // You could add a small temporary message or visual feedback
            console.log('Modifiers saved successfully for:', this._data.name?.en);
        }
    }

    toggleAccordion() {
        this.isExpanded = !this.isExpanded;
        this.render();
        
        // If expanding, make sure both editors get properly initialized
        if (this.isExpanded) {
            const itemEditor = this.shadowRoot.querySelector('item-element-editor');
            itemEditor.data = this._data;
            
            const modifierEditor = this.shadowRoot.querySelector('modifier-element-editor');
            modifierEditor.data = this._data.modifier || [];
            
            // Initialize with current language settings
            if (this.languages) {
                itemEditor.updateLanguages(this.languages);
                modifierEditor.updateLanguages(this.languages);
            }
        }
    }

    connectedCallback() {
        //console.log('connected, item data:', this._data);
        this.render();
    }
}

customElements.define('collapsible-item-editor', CollapsibleItemEditor);