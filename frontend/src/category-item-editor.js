import { LitElement, html, css } from 'lit';
import './selection-element-editor.js';
import './item-element-editor.js';

class CategoryItemEditor extends LitElement {
  static get properties() {
    return {
      category: { type: Object },
      language: { type: String },
      secondaryLanguage: { type: String },
    };
  }

  constructor() {
    super();
    this.category = {
      name: { en: '', zh: '' },
      description: { en: '', zh: '' },
      image_url: '',
      control_attribute: {
        in_store_only: false,
        online_available: true,
      },
      selection: [],
      item: [],
      children: [],
    };
    this.language = 'en';
    this.secondaryLanguage = 'zh';
  }

  // Add this to handle external category data updates
  set data(value) {
    this.category = value || this.category;
    this.requestUpdate();
    // Initialize child editors after update
    this.initializeChildEditors();
  }

  initializeChildEditors() {
    // Wait for shadow DOM to be ready
    this.updateComplete.then(() => {
      const editorContainer = this.shadowRoot.querySelector('.child-editors-container');
      if (!editorContainer) return;

      // Clear existing editors
      editorContainer.innerHTML = '<h3>Child Editors</h3>';

      // Initialize Selection Editor if category has selections
      if (this.category.selection && this.category.selection.length > 0) {
        const selectionEditor = document.createElement('selection-element-editor');
        selectionEditor.data = this.category.selection;
        selectionEditor.addEventListener('save-selection', (e) => {
          this.category.selection = e.detail.selection;
          this.requestUpdate();
        });
        const selectionContainer = document.createElement('div');
        selectionContainer.className = 'editor-section';
        selectionContainer.appendChild(selectionEditor);
        const removeBtn = document.createElement('button');
        removeBtn.textContent = 'Remove Selection Editor';
        removeBtn.onclick = () => {
          this.category.selection = [];
          selectionContainer.remove();
          this.requestUpdate();
        };
        selectionContainer.appendChild(removeBtn);
        editorContainer.appendChild(selectionContainer);
      }

      // Initialize Item Editor if category has items
      if (this.category.item && this.category.item.length > 0) {
        const itemEditor = document.createElement('item-element-editor');
        itemEditor.data = this.category.item[0];
        itemEditor.addEventListener('save-item', (e) => {
          this.category.item[0] = e.detail.item;
          this.requestUpdate();
        });
        const itemContainer = document.createElement('div');
        itemContainer.className = 'editor-section';
        itemContainer.appendChild(itemEditor);
        const removeBtn = document.createElement('button');
        removeBtn.textContent = 'Remove Item Editor';
        removeBtn.onclick = () => {
          this.category.item = [];
          itemContainer.remove();
          this.requestUpdate();
        };
        itemContainer.appendChild(removeBtn);
        editorContainer.appendChild(itemContainer);
      }
    });
  }

  static get styles() {
    return css`
      :host {
        display: block;
        padding: 16px;
        border: 1px solid grey;
        border-radius: 4px;
        background-color: lightgrey;
      }
      .form-group {
        margin-bottom: 16px;
      }
      .inline-inputs {
        display: flex;
        justify-content: space-between;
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
      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 10px;
        border-radius: 4px;
        cursor: pointer;
      }
      button:hover {
        background-color: #3700b3;
      }
    `;
  }

  handleLanguageChange(e, field) {
    this[field] = e.target.value;
  }

  handleInputChange(e, field, lang) {
    if (!this.category[field]) {
      this.category[field] = {};
    }
    this.category[field][lang] = e.target.value;
    this.requestUpdate();
  }

  handleControlAttributeChange(e, field) {
    this.category.control_attribute[field] = e.target.checked;
    this.requestUpdate();
  }
  
  handleAddChildEditor(type) {
    const editorContainer = this.shadowRoot.querySelector('.child-editors-container');
    
    if (type === 'selection' && !this.category.selection.length) {
      const selectionEditor = document.createElement('selection-element-editor');
      selectionEditor.addEventListener('save-selection', (e) => {
        this.category.selection = e.detail.selection;
        this.requestUpdate();
      });
      const container = document.createElement('div');
      container.className = 'editor-section';
      container.appendChild(selectionEditor);
      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'Remove Selection Editor';
      removeBtn.onclick = () => {
        this.category.selection = [];
        container.remove();
        this.requestUpdate();
      };
      container.appendChild(removeBtn);
      editorContainer.appendChild(container);
    }
    
    if (type === 'item' && !this.category.item.length) {
      const itemEditor = document.createElement('item-element-editor');
      itemEditor.addEventListener('save-item', (e) => {
        this.category.item = e.detail.item;
        this.requestUpdate();
      });
      const container = document.createElement('div');
      container.className = 'editor-section';
      container.appendChild(itemEditor);
      const removeBtn = document.createElement('button');
      removeBtn.textContent = 'Remove Item Editor';
      removeBtn.onclick = () => {
        this.category.item = [];
        container.remove();
        this.requestUpdate();
      };
      container.appendChild(removeBtn);
      editorContainer.appendChild(container);
    }
  }

  render() {
    return html`
      <h2>Category Editor</h2>
      <div class="form-group">
        <label for="language">Primary Language</label>
        <select id="language" .value=${this.language} @change=${(e) => this.handleLanguageChange(e, 'language')}>
          <option value="en">English</option>
          <option value="zh">Chinese</option>
          <option value="es">Spanish</option>
          <option value="ja">Japanese</option>
        </select>
      </div>

      <div class="form-group">
        <label for="secondary-language">Secondary Language</label>
        <select id="secondary-language" .value=${this.secondaryLanguage} @change=${(e) => this.handleLanguageChange(e, 'secondaryLanguage')}>
          <option value="zh">Chinese</option>
          <option value="es">Spanish</option>
          <option value="ja">Japanese</option>
          <option value="en">English</option>
        </select>
      </div>

      <div class="form-group">
        <label>Category Name</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.language.toUpperCase()}"
            .value=${this.category.name[this.language] || ''}
            @input=${(e) => this.handleInputChange(e, 'name', this.language)}
          />
          <input
            type="text"
            placeholder="${this.secondaryLanguage.toUpperCase()}"
            .value=${this.category.name[this.secondaryLanguage] || ''}
            @input=${(e) => this.handleInputChange(e, 'name', this.secondaryLanguage)}
          />
        </div>
      </div>

      <div class="form-group">
        <label>Description</label>
        <div class="inline-inputs">
          <input
            type="text"
            placeholder="${this.language.toUpperCase()}"
            .value=${this.category.description[this.language] || ''}
            @input=${(e) => this.handleInputChange(e, 'description', this.language)}
          />
          <input
            type="text"
            placeholder="${this.secondaryLanguage.toUpperCase()}"
            .value=${this.category.description[this.secondaryLanguage] || ''}
            @input=${(e) => this.handleInputChange(e, 'description', this.secondaryLanguage)}
          />
        </div>
      </div>

      <div class="form-group">
        <label>Control Attributes</label>
        <div class="inline-inputs">
          <label>
            <input
              type="checkbox"
              .checked=${this.category.control_attribute.in_store_only}
              @change=${(e) => this.handleControlAttributeChange(e, 'in_store_only')}
            />
            In Store Only
          </label>
          <label>
            <input
              type="checkbox"
              .checked=${this.category.control_attribute.online_available}
              @change=${(e) => this.handleControlAttributeChange(e, 'online_available')}
            />
            Online Available
          </label>
        </div>
      </div>

      <div class="form-group child-editors-container">
        <h3>Child Editors</h3>
        <div class="btn-group">
          ${!(this.category.selection && this.category.selection.length) ? html`
            <button @click=${() => this.handleAddChildEditor('selection')}>
              Add Selection Editor
            </button>
          ` : ''}
          ${!(this.category.item && this.category.item.length) ? html`
            <button @click=${() => this.handleAddChildEditor('item')}>
              Add Item Editor
            </button>
          ` : ''}
        </div>
      </div>

      <button @click=${this.saveCategory}>Save Category</button>
    `;
  }
}

customElements.define('category-item-editor', CategoryItemEditor);