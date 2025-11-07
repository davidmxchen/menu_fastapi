// collapsible-category-editor.js
class CollapsibleCategoryEditor extends HTMLElement {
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
                background: #e0e0e0;
                cursor: pointer;
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-radius: 4px;
                user-select: none;
            }
            .accordion-header:hover {
                background: #d0d0d0;
            }
            .accordion-content {
                max-height: 0;
                overflow: hidden;
                transition: max-height 0.3s ease-out;
                background: #f9f9f9;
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
            .status-indicator {
                font-size: 12px;
                color: #666;
                margin-left: 8px;
            }
            category-element-editor {
                margin: 0;
                border: none;
                background: none;
            }
        `;
    }

    updateLanguages(languages) {    
        this.languages = languages;
        // query category-element-editor and update its languages
        const editors = this.shadowRoot.querySelectorAll('category-element-editor');
        editors.forEach(editor => {
            if (editor.updateLanguages) {
                editor.updateLanguages(languages);
            }
        });
        this.render();
    }

    set data(value) {
        this._data = value;
        this.render();
    }

    get data() {
        return this._data;
    }

    toggleAccordion() {
        this.isExpanded = !this.isExpanded;
        this.render();
    }

    handleSave(e) {
        this.isExpanded = false;
        this._data = e.detail.category;
        this.render();
        
        // Forward the event
        this.dispatchEvent(new CustomEvent('save-category', {
            detail: { category: this._data }
        }));
    }

    handleDelete() {
        // Fire delete event
        this.dispatchEvent(new CustomEvent('delete-category', {
            detail: { category: this._data }
        }));
    }

    render() {
        this.shadowRoot.innerHTML = `
            <style>${CollapsibleCategoryEditor.styles}</style>
            <div class="accordion">
                <div class="accordion-header">
                    <div>
                        <span>${this._data?.name?.[this.languages.default_language] || 'New Category'}</span>
                        <span class="status-indicator">${this.isExpanded ? 'Editing...' : 'Click to edit'}</span>
                    </div>
                    <span class="chevron ${this.isExpanded ? 'expanded' : ''}">▼</span>
                </div>
                <div class="accordion-content ${this.isExpanded ? 'expanded' : ''}">
                    <div class="editor-container">
                        <category-element-editor></category-element-editor>
                    </div>
                </div>
            </div>
        `;

        // Add event listeners
        this.shadowRoot.querySelector('.accordion-header').addEventListener('click', () => this.toggleAccordion());

        // Initialize the editor if expanded
        if (this.isExpanded) {
            const editor = this.shadowRoot.querySelector('category-element-editor');
            editor.data = this._data;
            
            // Only call updateLanguages if it exists
            if (editor.updateLanguages) {
                editor.updateLanguages(this.languages);
            }
            
            editor.addEventListener('save-category', (e) => this.handleSave(e));
            editor.addEventListener('delete-category', () => this.handleDelete());
        }
    }

    connectedCallback() {
        this.render();
    }
}

customElements.define('collapsible-category-editor', CollapsibleCategoryEditor);
