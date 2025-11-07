class LanguageEditor extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.isExpanded = false;
        this.default_language = {
            "display_language": "ENGLISH",
            "name": "en",
            "locale": "en"
        };
        this.second_language = {
            "display_language": "中 文",
            "name": "zh",
            "locale": "zh"
        };
        this.language = {};
    }

    static get styles() {
        return `
            :host {
                display: block;
                font-family: Arial, sans-serif;
            }
            .editor-container {
                border: 1px solid #ddd;
                border-radius: 8px;
                background-color: #f5f5f5;
                overflow: hidden;
            }
            .editor-header {
                padding: 12px 16px;
                background: white;
                cursor: pointer;
                display: flex;
                justify-content: space-between;
                align-items: center;
                user-select: none;
                border-bottom: 1px solid #ddd;
            }
            .editor-header:hover {
                background: #f8f8f8;
            }
            .editor-content {
                max-height: 0;
                overflow: hidden;
                transition: max-height 0.3s ease-out;
                background: white;
            }
            .editor-content.expanded {
                max-height: 500px;
                padding: 16px;
            }
            .chevron {
                transition: transform 0.3s ease;
            }
            .chevron.expanded {
                transform: rotate(180deg);
            }
            .language-row {
                margin-bottom: 20px;
            }
            .language-row:last-child {
                margin-bottom: 0;
            }
            .language-row label {
                display: block;
                font-weight: bold;
                margin-bottom: 8px;
                color: #333;
            }
            .input-row {
                display: flex;
                gap: 16px;
            }
            .input-row .form-group {
                flex: 1;
                margin: 0;
            }
            .readonly-field {
                background-color: #f5f5f5;
                padding: 8px 12px;
                border: 1px solid #ddd;
                border-radius: 4px;
                color: #666;
                height: 36px;
                box-sizing: border-box;
                display: flex;
                align-items: center;
                font-size: 14px;
            }
            select, input {
                width: 100%;
                padding: 8px 12px;
                border: 1px solid #ddd;
                border-radius: 4px;
                box-sizing: border-box;
                height: 36px;
                font-size: 14px;
                background-color: white;
            }
            select:hover, input:hover {
                border-color: #b3b3b3;
            }
            select:focus, input:focus {
                outline: none;
                border-color: #007BFF;
                box-shadow: 0 0 0 2px rgba(0,123,255,0.25);
            }
            .button-container {
                margin-top: 20px;
                text-align: right;
            }
            button {
                background-color: #007BFF;
                color: white;
                border: none;
                padding: 8px 16px;
                border-radius: 4px;
                cursor: pointer;
                font-weight: 500;
                font-size: 14px;
            }
            button:hover {
                background-color: #0056b3;
            }
            .current-settings {
                font-size: 14px;
                color: #666;
                margin-top: 4px;
            }
            h3 {
                margin: 0;
                font-size: 16px;
                color: #333;
            }
        `;
    }

    toggleExpand() {
        this.isExpanded = !this.isExpanded;
        this.render();
    }

    handleInputChange(e, field) {
        this.second_language[field] = e.target.value;
        if (field === 'name') {
            this.second_language.locale = e.target.value;
        }
        this.render();
    }

    handleSave() {
        const newLanguage = {
            default_language: this.default_language.name,
            second_language: this.second_language.name
        };
        console.log('return new language settings with only keys:', this.language);

        this.dispatchEvent(new CustomEvent('save-languages', {
            detail: { language: newLanguage },
            bubbles: true,
            composed: true
        }));

        this.isExpanded = false;
        this.render();
    }

    getLanguage() {
        const language = {
            default_language: this.default_language.name,
            second_language: this.second_language.name
        };
        return language;
    }


    addEventListeners() {
        // Handle expand/collapse
        const header = this.shadowRoot.querySelector('.editor-header');
        if (header) {
            header.addEventListener('click', () => this.toggleExpand());
        }
    
        // Handle language selection change
        const languageSelect = this.shadowRoot.querySelector('select');
        if (languageSelect) {
            languageSelect.addEventListener('change', (e) => {
                this.second_language.name = e.target.value;
                this.second_language.locale = e.target.value;
            });
        }
    
        // Handle display name input
        const displayInput = this.shadowRoot.querySelector('input');
        if (displayInput) {
            displayInput.addEventListener('input', (e) => {
                this.second_language.display_language = e.target.value;
            });
        }
    
        // Handle save button
        const saveButton = this.shadowRoot.querySelector('#saveButton');
        if (saveButton) {
            saveButton.addEventListener('click', () => this.handleSave());
        }
    }

    render() {
        this.shadowRoot.innerHTML = `
            <style>${LanguageEditor.styles}</style>
            <div class="editor-container">
                <div class="editor-header">
                    <div>
                        <h3>Language Settings</h3>
                        <div class="current-settings">
                            ${this.default_language.display_language} / ${this.second_language.display_language}
                        </div>
                    </div>
                    <span class="chevron ${this.isExpanded ? 'expanded' : ''}">▼</span>
                </div>
                
                <div class="editor-content ${this.isExpanded ? 'expanded' : ''}">
                    <div class="language-row">
                        <label>Default Language</label>
                        <div class="input-row">
                            <div class="form-group">
                                <div class="readonly-field">English (en)</div>
                            </div>
                            <div class="form-group">
                                <div class="readonly-field">English</div>
                            </div>
                        </div>
                    </div>

                    <div class="language-row">
                        <label>Secondary Language</label>
                        <div class="input-row">
                            <div class="form-group">
                                <select value="${this.second_language.name}">
                                    <option value="zh" ${this.second_language.name === 'zh' ? 'selected' : ''}>Chinese (zh)</option>
                                    <option value="ja" ${this.second_language.name === 'ja' ? 'selected' : ''}>Japanese (ja)</option>
                                    <option value="ko" ${this.second_language.name === 'ko' ? 'selected' : ''}>Korean (ko)</option>
                                    <option value="es" ${this.second_language.name === 'es' ? 'selected' : ''}>Spanish (es)</option>
                                    <option value="fr" ${this.second_language.name === 'fr' ? 'selected' : ''}>French (fr)</option>
                                    <option value="short_name" ${this.second_language.name === 'short_name' ? 'selected' : ''}>English (short_name)</option>
                                
                                    </select>
                            </div>
                            <div class="form-group">
                                <input 
                                    type="text" 
                                    value="${this.second_language.display_language}"
                                    placeholder="Enter display name"
                                >
                            </div>
                        </div>
                    </div>

                    <div class="button-container">
                        <button id="saveButton">Confirm Settings</button>
                    </div>
                </div>
            </div>
        `;

        this.addEventListeners();
    }

    connectedCallback() {
        this.render();
    }
}

customElements.define('language-editor', LanguageEditor);