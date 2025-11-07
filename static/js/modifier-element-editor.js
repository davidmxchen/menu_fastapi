class ModifierElementEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.default_language = 'en';
    this.second_language = 'zh';
    this.isExpanded = false;
    this.expandedItems = [];
    this.modifier = [];
  }

  static get styles() {
    return `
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

      /* Form styling */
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

      .input-group {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-bottom: 12px;
      }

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

      .items {
        margin-top: 10px;
        max-height: 400px;
        overflow-y: auto;
        padding-right: 8px;
      }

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

      .item-name {
        font-size: 14px;
        font-weight: normal;
        color: #333;
      }
    `;
  }

  set data(value) {
    if (value && Array.isArray(value)) {
      // Deep clone and normalize the data
      this.modifier = JSON.parse(JSON.stringify(
        value.map(item => ({
          name: item.name || { en: '', zh: '' },
          price: item.price || '',
          description: item.description || { en: '', zh: '' }
        }))
      ));
      this.render();
    } else {
      this.modifier = [];
    }
  }

  get data() {
    return this.modifier;
  }

  updateLanguages(languages) {
    if (!languages) return;
    this.default_language = languages.default_language || 'en';
    this.second_language = languages.second_language || 'zh';
    this.render();
  }

  toggleEditor() {
    this.isExpanded = !this.isExpanded;
    this.render();
  }

  toggleItem(index) {
    if (this.expandedItems.includes(index)) {
      this.expandedItems = this.expandedItems.filter(i => i !== index);
    } else {
      this.expandedItems = [...this.expandedItems, index];
    }
    this.render();
  }

  handleItemInputChange(e, index, field) {
    const items = [...this.modifier];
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
    
    this.modifier = items;
  }

  getItemTemplate() {
    const en = this.default_language;
    const zh = this.second_language;
    const LangKey = {};
    LangKey[en] = '';
    LangKey[zh] = '';
    return {
      name: { ...LangKey },
      description: { ...LangKey },
      price: '',
    };
  }

  addItem() {
    const newItem = this.getItemTemplate();
    this.modifier = [...this.modifier, newItem];
    this.render();
  }

  removeItem(index) {
    const items = [...this.modifier];
    items.splice(index, 1);
    this.modifier = items;
    this.render();
  }

  handleSaveModifierData() {
    console.log('Saving modifier data:', this.modifier);
    this.dispatchEvent(
      new CustomEvent('save-modifier', {
        detail: { 
          modifier: this.modifier,
        },
        bubbles: true,
        composed: true,
      })
    );
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>${ModifierElementEditor.styles}</style>
      <div class="editor-header" @click="this.toggleEditor()">
        <h2 style="margin: 0;">Modifier Item Editor</h2>
        <span class="chevron ${this.isExpanded ? 'expanded' : ''}">▼</span>
      </div>
      
      <div class="editor-content ${this.isExpanded ? 'expanded' : ''}">
        <div class="items">
          <h3>Modifier Items</h3>
          ${this.modifier.map((item, index) => `
            <div class="item">
              <div class="item-header ${this.expandedItems.includes(index) ? 'expanded' : ''}" 
                   data-index="${index}">
                <span class="item-name">${item.name[this.default_language] || 'New Modifier'}</span>
                <span class="chevron">▼</span>
              </div>
              
              <div class="item-content ${this.expandedItems.includes(index) ? 'expanded' : ''}">
                <div class="input-group">
                  <input type="text"
                         placeholder="Name (${this.default_language.toUpperCase()})"
                         value="${item.name[this.default_language] || ''}"
                         data-index="${index}"
                         data-field="name.${this.default_language}">
                  <input type="text"
                         placeholder="Name (${this.second_language.toUpperCase()})"
                         value="${item.name[this.second_language] || ''}"
                         data-index="${index}"
                         data-field="name.${this.second_language}">
                </div>
                
                <div class="input-group">
                  <input type="text"
                         placeholder="Price"
                         value="${item.price || ''}"
                         data-index="${index}"
                         data-field="price">
                  <button class="danger" data-action="remove" data-index="${index}">Remove</button>
                </div>
              </div>
            </div>
          `).join('')}
          <button class="secondary" data-action="add">Add Modifier Item</button>
        </div>
        
        <button data-action="save">Save Modifier Data</button>
      </div>
    `;
    
    this.addEventListeners();
  }

  addEventListeners() {
    // Toggle editor
    const editorHeader = this.shadowRoot.querySelector('.editor-header');
    if (editorHeader) {
      editorHeader.addEventListener('click', () => this.toggleEditor());
    }
    
    // Toggle items
    const itemHeaders = this.shadowRoot.querySelectorAll('.item-header');
    itemHeaders.forEach(header => {
      header.addEventListener('click', (e) => {
        const index = parseInt(e.currentTarget.dataset.index);
        this.toggleItem(index);
      });
    });
    
    // Handle input changes
    const inputs = this.shadowRoot.querySelectorAll('input');
    inputs.forEach(input => {
      input.addEventListener('input', (e) => {
        const index = parseInt(e.target.dataset.index);
        const field = e.target.dataset.field;
        this.handleItemInputChange(e, index, field);
      });
    });
    
    // Handle buttons
    const buttons = this.shadowRoot.querySelectorAll('button');
    buttons.forEach(button => {
      button.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent event bubbling
        const action = e.target.dataset.action;
        const index = e.target.dataset.index ? parseInt(e.target.dataset.index) : null;
        
        if (action === 'add') {
          this.addItem();
        } else if (action === 'remove' && index !== null) {
          this.removeItem(index);
        } else if (action === 'save') {
          this.handleSaveModifierData();
        }
      });
    });
  }
}

customElements.define('modifier-element-editor', ModifierElementEditor);
