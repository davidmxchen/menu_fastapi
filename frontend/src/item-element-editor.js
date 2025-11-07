import { LitElement, html, css } from 'lit';

class ItemElementEditor extends LitElement {
  static get properties() {
    return {
      item: { type: Object },
      default_language: { type: String },
      second_language: { type: String },
      languages: { type: Object },
    };
  }

  constructor() {
    super();
    this.item = {
      name: { en: '', zh: '' },
      description: { en: '', zh: '' },
      price: '',
      image_url: '',
      selection: [],
      choice: {},
    };
    this.default_language = 'en';
    this.second_language = 'zh';
    this.languages = { default_language: 'en', second_language: 'zh' };
  }

  updateLanguages(languages) {
    this.default_language = languages.default_language;
    this.second_language = languages.second_language;
    this.languages = languages;
    this.requestUpdate();
  }

  set data(value) {
    if (value && typeof value === 'object') {
      // Deep clone the data
      this.item = JSON.parse(JSON.stringify({
        name: value.name || { en: '', zh: '' },
        description: value.description || { en: '', zh: '' },
        price: value.price || '',
        image_url: value.image_url || '',
        selection: value.selection || [],
        choice: value.choice || {}
      }));
      
      // Initialize child editors if data exists
      this.updateComplete.then(() => {
        if (this.item.selection && this.item.selection.length > 0) {
          this.initializeSelectionEditor();
        }
        if (this.item.choice && Object.keys(this.item.choice).length > 0) {
          this.initializeChoiceEditor();
        }
      });
      
      this.requestUpdate();
    }
  }

  // Add getter for consistency
  get data() {
    return this.item;
  }

  initializeSelectionEditor() {
    const editorContainer = this.shadowRoot.querySelector('.selection-editor-container');
    editorContainer.innerHTML = '';
    
    const container = document.createElement('div');
    container.className = 'editor-container';
    
    const selectionEditor = document.createElement('selection-element-editor');
    selectionEditor.data = this.item.selection;
    selectionEditor.updateLanguages(this.languages);
    selectionEditor.addEventListener('save-selection', (e) => {
      this.item.selection = e.detail.selection;
      console.log('Received save-selection event Updated item selection:', this.item.selection); // Debug log
      console.log('Check the Updated item:', this.item); // Debug log
      this.requestUpdate();
    });
    
    const removeButton = document.createElement('button');
    removeButton.textContent = 'Remove Selection';
    removeButton.className = 'remove';
    removeButton.addEventListener('click', () => this.handleRemoveSelection());
    
    container.appendChild(selectionEditor);
    container.appendChild(removeButton);
    editorContainer.appendChild(container);
  }

  initializeChoiceEditor() {
    const editorContainer = this.shadowRoot.querySelector('.choice-editor-container');
    editorContainer.innerHTML = '';
    
    const container = document.createElement('div');
    container.className = 'editor-container';
    
    const choiceEditor = document.createElement('choice-element-editor');
    choiceEditor.data = this.item.choice;
    choiceEditor.updateLanguages(this.languages);
    choiceEditor.addEventListener('save-choice', (e) => {
      this.item.choice = e.detail.choice;
      console.log('Received save-choice event Updated item choice:', this.item.choice); // Debug log
      console.log('Check the Updated item:', this.item); // Debug log
      this.requestUpdate();
    });
    
    const removeButton = document.createElement('button');
    removeButton.textContent = 'Remove Choice';
    removeButton.className = 'remove';
    removeButton.addEventListener('click', () => this.handleRemoveChoice());
    
    container.appendChild(choiceEditor);
    container.appendChild(removeButton);
    editorContainer.appendChild(container);
  }  

  static get styles() {
    return css`
      :host {
        display: block;
        padding: 4px;
        border: 1px solid grey;
        border-radius: 4px;
        background-color: lightgrey;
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
        margin-bottom: 8px;
        box-sizing: border-box;
        font-size: 14px;
      }
      .add-button {
        background-color: green;
        align-text: center;
        font-size: 16px;
        width: 100%;
        color: white;
        border: none;
        padding: 12px;
        border-radius: 4px;
        cursor: pointer;
        margin-right: 8px;
      }

      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 10px;
        border-radius: 4px;
        cursor: pointer;
        margin-right: 8px;
      }
      button:hover {
        background-color: #3700b3;
      }
      button.remove {
        background-color: #dc3545;
      }
      button.remove:hover {
        background-color: #c82333;
      }
      .editor-container {
        margin-top: 10px;
      }
      .remove {
        margin-top: 10px;
      }

      .one-line-input {
        display: flex;
        gap: 8px;
      }

      .one-line-input div {
        flex: 1;
      }

      .button-container {
        display: flex;
        gap: 8px;
        background: #f5f5f5;
      }
      .button-container button {
          flex: 1;
      }
      
      .save-button {
          background-color: #4CAF50;
          align-text: center;
          font-size: 16px;
          width: 100%;
          color: white;
          border: none;
          padding: 12px;
          border-radius: 8px;
          cursor: pointer;
      }
      
      .delete-button {
          background-color: #f44336;
          align-text: center;
          font-size: 16px;
          width: 100%;
          color: white;
          border: none;
          padding: 12px;
          border-radius: 8px;
          cursor: pointer;
      }
      
    `;
  }

  handleInputChange(e, field, lang) {
    if (!this.item[field]) {
      this.item[field] = {};
    }
    this.item[field][lang] = e.target.value;
    this.requestUpdate();
  }

  handlePriceChange(e) {
    this.item.price = e.target.value;
    this.requestUpdate();
  }

  handleImageChange(e) {
    this.item.image_url = e.target.value;
    this.requestUpdate();
  }

  handleAddSelection() {
    const editorContainer = this.shadowRoot.querySelector('.selection-editor-container');
    editorContainer.innerHTML = '';

    if (!this.item.selection.length) {
        this.item.selection = [];
      //  this.initializeSelectionEditor();
      }
    
    const container = document.createElement('div');
    container.className = 'editor-container';
    
    const selectionEditor = document.createElement('selection-element-editor');
    selectionEditor.data = this.item.selection || [];
    selectionEditor.updateLanguages(this.languages);
    selectionEditor.addEventListener('save-selection', (e) => {
      this.item.selection = e.detail.selection;
      this.requestUpdate();
    });
    
    const removeButton = document.createElement('button');
    removeButton.textContent = 'Remove Selection';
    removeButton.className = 'remove';
    removeButton.addEventListener('click', () => this.handleRemoveSelection());
    
    container.appendChild(selectionEditor);
    container.appendChild(removeButton);
    editorContainer.appendChild(container);
  }

  handleRemoveSelection() {
    this.item.selection = [];
    const editorContainer = this.shadowRoot.querySelector('.selection-editor-container');
    editorContainer.innerHTML = '';
    this.requestUpdate();
  }

  handleAddChoice() {
    const editorContainer = this.shadowRoot.querySelector('.choice-editor-container');
    editorContainer.innerHTML = '';

    if (Object.keys(this.item.choice).length === 0) {
        this.item.choice = {};
   //     this.initializeChoiceEditor();
      }
    
    const container = document.createElement('div');
    container.className = 'editor-container';
    
    const choiceEditor = document.createElement('choice-element-editor');
    choiceEditor.data = this.item.choice || {};
    choiceEditor.updateLanguages(this.languages);
    choiceEditor.addEventListener('save-choice', (e) => {
      console.log('Received choice data:', e.detail); // Debug log
      this.item.choice = e.detail.choice;
      console.log('Updated item choice:', this.item.choice); // Debug log
      this.requestUpdate();
    });
    
    container.appendChild(choiceEditor);
    
    const removeButton = document.createElement('button');
    removeButton.textContent = 'Remove Choice';
    removeButton.className = 'remove';
    removeButton.addEventListener('click', () => this.handleRemoveChoice());
    
    container.appendChild(removeButton);
    editorContainer.appendChild(container);
  }

  handleRemoveChoice() {
    this.item.choice = {};
    const editorContainer = this.shadowRoot.querySelector('.choice-editor-container');
    editorContainer.innerHTML = '';
    this.requestUpdate();
  }

    saveItem() {
    // Create a clean copy of the item data
    const cleanItem = { ...this.item };
    
    // Remove empty selection array (if it exists and is empty)
    if (cleanItem.selection && Array.isArray(cleanItem.selection) && cleanItem.selection.length === 0) {
      delete cleanItem.selection;
    }
    
    // Remove empty choice object (if it exists and has no keys)
    if (cleanItem.choice && typeof cleanItem.choice === 'object' && Object.keys(cleanItem.choice).length === 0) {
      delete cleanItem.choice;
    }
    
    console.log('Save Item fire save-item event ==>Item data now is: ', cleanItem);
    this.dispatchEvent(new CustomEvent('save-item', { detail: { item: cleanItem } }));
  }

  deleteItem() {
    console.log('Delete Item fire delete-item event ==>Item data now is: ', this.item);
    this.dispatchEvent(new CustomEvent('delete-item', { detail: { item: this.item } }));
  }

  render() {
    return html`
      <div class="form-group">
        <label>Item Name</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.default_language.toUpperCase()}"
            .value=${this.item.name[this.default_language] || ''}
            @input=${(e) => this.handleInputChange(e, 'name', this.default_language)}
          />
          <input
            type="text"
            placeholder="${this.second_language.toUpperCase()}"
            .value=${this.item.name[this.second_language] || ''}
            @input=${(e) => this.handleInputChange(e, 'name', this.second_language)}
          />
        </div>
      </div>

      <div class="form-group">
        <label>Description</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.default_language.toUpperCase()}"
            .value=${this.item.description[this.default_language] || ''}
            @input=${(e) => this.handleInputChange(e, 'description', this.default_language)}
          />
          <input
            type="text"
            placeholder="${this.second_language.toUpperCase()}"
            .value=${this.item.description[this.second_language] || ''}
            @input=${(e) => this.handleInputChange(e, 'description', this.second_language)}
          />
        </div>
      </div>

      <div class="form-group">
        <div class="one-line-input">
          <div>
            <label>Price</label>
            <input
              type="text"
              .value=${this.item.price || ''}
              @input=${this.handlePriceChange}
            />
          </div>
          <div>
            <label>Image URL</label>
            <input
              type="text"
              .value=${this.item.image_url || ''}
              @input=${this.handleImageChange}
            />
          </div> 
        </div>
      </div>

      <div class="form-group">
        <button class="add-button" @click=${this.handleAddSelection}>Add Selection</button>
        <div class="selection-editor-container"></div>
      </div>

      <div class="form-group">
        <button class="add-button" @click=${this.handleAddChoice}>Add Choice</button>
        <div class="choice-editor-container"></div>
      </div>

      
      <div class="button-container">                        
        <button class="delete-button" @click=${this.deleteItem}>Delete Item</button>                        
        <button class="save-button" @click=${this.saveItem}>Save Changes</button>                    
      </div>
    `;
  }
}

customElements.define('item-element-editor', ItemElementEditor);