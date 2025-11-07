import { LitElement, html, css } from 'lit';

class ChoiceElementEditor extends LitElement {
  static get styles() {
    return css`
      :host {
        display: block;
        padding: 8px;
        border: 1px solid gray;
        border-radius: 5px;
        background-color: #f9f9f9;
      }
      
      /* Header/Bar styling */
      .editor-header {
        padding: 12px;
        background: #fff;
        border-radius: 4px;
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        user-select: none;
      }
      
      .editor-header:hover {
        background: #f5f5f5;
      }

      /* Content area styling */
      .editor-content {
        max-height: 0;
        overflow: hidden;
        transition: max-height 0.3s ease-out;
        background: #fff;
        padding: 0 12px;
      }

      .editor-content.expanded {
        max-height: 2000px;
        padding: 12px;
        transition: max-height 0.5s ease-in;
      }

      /* Item collapsible styling */
      .item-header {
        padding: 8px;
        background: #f5f5f5;
        border-radius: 4px;
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 4px;
      }

      .item-content {
        max-height: 0;
        overflow: hidden;
        transition: max-height 0.3s ease-out;
        padding: 0 8px;
      }

      .item-content.expanded {
        max-height: 500px;
        padding: 8px;
        transition: max-height 0.5s ease-in;
      }

      /* Chevron icon styling */
      .chevron {
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.3s ease;
        color: #666;
      }

      .expanded .chevron {
        transform: rotate(180deg);
      }

      .chevron.expanded {
        transform: rotate(180deg);
      }

      /* Rest of your existing styles */
      .form-group {
        margin-bottom: 15px;
      }
      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 4px;
        cursor: pointer;
        margin: 4px;
      }
      button:hover {
        background-color: #3700b3;
      }
      .items {
        margin-top: 10px;
        max-height: 400px; /* Set a maximum height */
        overflow-y: auto; /* Enable vertical scrolling */
        padding-right: 8px; /* Add padding for scrollbar */
      }

      /* Style the scrollbar for better UX */
      .items::-webkit-scrollbar {
        width: 8px;
      }

      .items::-webkit-scrollbar-track {
        background: #f1f1f1;
        border-radius: 4px;
      }

      .items::-webkit-scrollbar-thumb {
        background: #c1c1c1;
        border-radius: 4px;
      }

      .items::-webkit-scrollbar-thumb:hover {
        background: #a8a8a8;
      }

      .item {
        margin-bottom: 8px;
        border: 1px solid #e0e0e0;
        border-radius: 4px;
        overflow: hidden;
      }

      input, select {
        width: 100%;
        padding: 8px 12px;
        border: 1px solid #ddd;
        border-radius: 4px;
        font-size: 14px;
        background: white;
      }

      input:focus, select:focus {
        outline: none;
        border-color: #6200ee;
        box-shadow: 0 0 0 1px rgba(98, 0, 238, 0.1);
      }

      input:hover, select:hover {
        border-color: #999;
      }

      select {
        background-color: white;
        cursor: pointer;
      }

      /* Form layout improvements */
      .form-group {
        margin-bottom: 16px;
      }

      label {
        display: block;
        font-weight: 500;
        margin-bottom: 6px;
        color: #333;
        font-size: 14px;
      }

      .input-group {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-bottom: 12px;
      }

      .input-group:last-child {
        margin-bottom: 0;
      }

      .input-group input {
        flex: 1;
      }

      /* Button refinements */
      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 500;
        transition: background-color 0.3s ease;
        margin: 4px;
      }

      button:hover {
        background-color: #3700b3;
      }

      button.secondary {
        background-color: transparent;
        border: 1px solid #6200ee;
        color: #6200ee;
      }

      button.secondary:hover {
        background-color: rgba(98, 0, 238, 0.1);
      }

      button.danger {
        background-color: #dc3545;
      }

      button.danger:hover {
        background-color: #c82333;
      }

      /* Item content layout */
      .item-content {
        max-height: 0;
        overflow: hidden;
        transition: all 0.3s ease-out;
        background: #f8f8f8;
      }

      .item-content.expanded {
        max-height: 500px;
        padding: 16px;
      }

      /* Header refinements */
      .editor-header h2 {
        font-size: 18px;
        color: #333;
      }

      .item-header {
        padding: 12px 16px;
        background: white;
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid transparent;
        transition: background-color 0.2s ease;
      }

      .item-header:hover {
        background: #f8f8f8;
      }

      .item-header.expanded {
        border-bottom-color: #e0e0e0;
      }
      .item-name {
        font-size: 14px;
        font-weight: normal;
        color: #333;
      }

    `;
  }

  static get properties() {
    return {
      choice: { type: Object },
      default_language: { type: String },
      second_language: { type: String },
      isExpanded: { type: Boolean },
      expandedItems: { type: Array }
    };
  }

  constructor() {
    super();
    this.default_language = 'en';
    this.second_language = 'zh';
    this.isExpanded = false;
    this.expandedItems = [];
    this.choice = {
      number: 3,
      item: [],
      choice_type: 'FIXED_TO',
    };
  }

  updateLanguages(languages) {
    this.default_language = languages.default_language;
    this.second_language = languages.second_language;
    this.requestUpdate();
  }

  toggleEditor() {
    this.isExpanded = !this.isExpanded;
  }

  toggleItem(index) {
    if (this.expandedItems.includes(index)) {
      this.expandedItems = this.expandedItems.filter(i => i !== index);
    } else {
      this.expandedItems = [...this.expandedItems, index];
    }
    this.requestUpdate();
  }


  set data(value) {
    if (value && typeof value === 'object') {
      this.default_language = value.default_language || 'en';
      this.second_language = value.second_language || 'zh';
      // Deep clone and normalize the data
      this.choice = JSON.parse(JSON.stringify({
        number: value.number || 3,
        item: (value.item || []).map(item => ({
          name: item.name || { en: '', zh: '' },
          price: item.price || '',
          description: item.description || { en: '', zh: '' }
        })),
        choice_type: value.choice_type || 'FIXED_TO'
      }));
      
      // Update component
      this.requestUpdate();
    }
  }

  // Add getter for consistency
  get data() {
    return this.choice;
  }

  handleInputChange(e, field) {
    if (field === 'number') {
      this.choice = {
        ...this.choice,
        [field]: parseInt(e.target.value) || 0,
      };
    } else {
      this.choice = {
        ...this.choice,
        [field]: e.target.value,
      };
    }
  }

  handleLanguageChange(e, field) {
    this[field] = e.target.value;
  }

  handleItemInputChange(e, index, field) {
    const items = [...this.choice.item];
    const [fieldName, language] = field.split('.');
    
    if (language) {
      // Handle nested language fields
      items[index][fieldName] = {
        ...items[index][fieldName],
        [language]: e.target.value
      };
    } else {
      // Handle direct fields like price
      items[index][fieldName] = e.target.value;
    }
    
    this.choice = {
      ...this.choice,
      item: items,
    };
  }

  getItemTemplate() {
    const en = this.default_language;
    const zh = this.second_language;
    const LangKey = {};
    LangKey[en] = '';
    LangKey[zh] = '';
    const itemTemplate = {
      name: { ...LangKey },
      description: { ...LangKey },
      price: '',
    };
    return itemTemplate;
  }

  addItem() {
    const newItem = this.getItemTemplate();

    this.choice = {
      ...this.choice,
      item: [...this.choice.item, newItem],
    };
  }

  removeItem(index) {
    const items = [...this.choice.item];
    items.splice(index, 1);
    this.choice = {
      ...this.choice,
      item: items,
    };
  }


  handleSaveChoiceData() {
    console.log('Saving choice data:', this.choice);
    this.dispatchEvent(
      new CustomEvent('save-choice', {
        detail: { 
          choice: this.choice,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  render() {
    return html`
      <div class="editor-header" @click=${this.toggleEditor}>
        <h2 style="margin: 0;">Choice Item Editor</h2>
        <span class="chevron ${this.isExpanded ? 'expanded' : ''}">▼</span>
      </div>
      
      <div class="editor-content ${this.isExpanded ? 'expanded' : ''}">
        <div class="form-group">
          <label for="number">Number of Choices</label>
          <input type="number" 
                 id="number"
                 .value=${this.choice.number}
                 @input=${(e) => this.handleInputChange(e, 'number')}>
        </div>

        <div class="form-group">
          <label for="choice-type">Choice Type</label>
          <select id="choice-type"
                  .value=${this.choice.choice_type}
                  @change=${(e) => this.handleInputChange(e, 'choice_type')}>
            <option value="FIXED_TO">FIXED TO</option>
            <option value="UP_TO">UP TO</option>
            <option value="ALL">ALL</option>
          </select>
        </div>

        <div class="items">
          <h3>Items</h3>
          ${this.choice.item.map((item, index) => html`
              <div class="item">
                  <div class="item-header ${this.expandedItems.includes(index) ? 'expanded' : ''}" 
                      @click=${() => this.toggleItem(index)}>
                      <span class="item-name">${item.name.en || 'New Item'}</span>
                      <span class="chevron">▼</span>
                  </div>
                  
                  <div class="item-content ${this.expandedItems.includes(index) ? 'expanded' : ''}">
                      <div class="input-group">
                          <input type="text"
                                placeholder="Name (${this.default_language.toUpperCase()})"
                                .value=${item.name[this.default_language]}
                                @input=${(e) => this.handleItemInputChange(e, index, `name.${this.default_language}`)}>
                          <input type="text"
                                placeholder="Name (${this.second_language.toUpperCase()})"
                                .value=${item.name[this.second_language]}
                                @input=${(e) => this.handleItemInputChange(e, index, `name.${this.second_language}`)}>
                      </div>
                      
                      <div class="input-group">
                          <input type="text"
                                placeholder="Price"
                                .value=${item.price}
                                @input=${(e) => this.handleItemInputChange(e, index, 'price')}>
                          <button class="danger" @click=${() => this.removeItem(index)}>Remove</button>
                      </div>
                  </div>
              </div>
          `)}
          <button class="secondary" @click=${this.addItem}>Add Item</button>
        </div>
        
        <button @click=${this.handleSaveChoiceData}>Save Choice Data</button>
      </div>
    `;
  }
}

customElements.define('choice-element-editor', ChoiceElementEditor);