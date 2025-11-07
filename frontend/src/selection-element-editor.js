import { LitElement, html, css } from 'lit';

class SelectionElementEditor extends LitElement {
  static get properties() {
    return {
      selection: { type: Array },
      default_language: { type: String },
      second_language: { type: String },
    };
  }

  constructor() {
    super();
    this.selection = [];
    this.default_language = 'en';
    this.second_language = 'zh';
    this.attachShadow({ mode: "open" });    
  }

  updateLanguages(language) {
    this.default_language = language.default_language;
    this.second_language = language.second_language;
    this.requestUpdate();
  }

  // Add this setter to handle initialization with data
  set data(value) {

    if (value && Array.isArray(value)) {
      // Deep clone the data to avoid reference issues
      this.selection = JSON.parse(JSON.stringify(value));
      
      // Ensure each selection item has required properties
      this.selection = this.selection.map(item => ({
        name: item.name || { en: '', zh: '' },
        description: item.description || { en: '', zh: '' },
        price: item.price || '',
        selection: Array.isArray(item.selection) ? item.selection.map(subItem => ({
          name: subItem.name || { en: '', zh: '' },
          description: subItem.description || { en: '', zh: '' },
          price: subItem.price || ''
        })) : []
      }));      
      
      this.requestUpdate();
    }
  }

  // Add getter to retrieve current data
  get data() {
    return this.getCleanedSelection();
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
      .inline-inputs, .sub-align {
        display: flex;
        gap: 8px;
      }
      .inline-inputs input, .sub-align button {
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
        border-radius: 8px;
      }
      .items {
        margin-top: 16px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .item {
        padding: 8px;
        border: 1px solid #ccc;
        border-radius: 4px;
        background-color: #fff;
        cursor: pointer;
        text-align: center;
      }
      .sub-item {
        margin-left: 16px;
        padding: 8px;
        border: 1px dashed #ccc;
        border-radius: 4px;
        background-color: #f9f9f9;
      }
      button {
        background-color: #6200ee;
        color: white;
        border: none;
        padding: 12px;
        border-radius: 6px;
        cursor: pointer;
      }
      button:hover {
        background-color: #3700b3;
      }


      .item-bar {
        padding: 10px;
        border-bottom: 1px solid #ddd;
        cursor: pointer;
        font-size: 16px;
        font-weight: bold;
        color: #333;
        display: flex;
        align-items: center;
        justify-content: space-between;
        transition: background-color 0.3s;
      }

      .item-bar:hover {
        background-color: #f7f7f7;
      }

      .item-content {
        padding: 0;
        color: #555;
        height: 0;
        opacity: 0;
        overflow: hidden;
        transition: all 0.3s ease;
      }

      .item-content.open {
        height: auto;
        opacity: 1;
        padding: 15px;
    }

      /* Circle arrow styling */
      .chevron {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 20px;
        height: 20px;
        border: 1px solid #ccc;
        border-radius: 50%;
        font-size: 12px;
        line-height: 1;
        transform: rotate(0deg);
        transition: background-color 0.3s;
      }

      .chevron.open {
        transform: rotate(90deg);
    }

    `;
  }

  handleLanguageChange(e, field) {
    this[field] = e.target.value;
  }

  handleInputChange(e, index, field, lang) {
    const updatedSelection = [...this.selection];
    if (!updatedSelection[index][field]) {
      updatedSelection[index][field] = {};
    }
    updatedSelection[index][field][lang] = e.target.value;
    this.selection = updatedSelection;
  }

  handlePriceChange(e, index) {
    const updatedSelection = [...this.selection];
    updatedSelection[index].price = e.target.value;
    this.selection = updatedSelection;
  }

  handleSubItemInputChange(e, index, subIndex, field, lang) {
    const updatedSelection = [...this.selection];
    if (field === 'price') {
      updatedSelection[index].selection[subIndex][field] = e.target.value;
    } else {
      if (!updatedSelection[index].selection[subIndex][field]) {
        updatedSelection[index].selection[subIndex][field] = {};
      }
      updatedSelection[index].selection[subIndex][field][lang] = e.target.value;
    }
    this.selection = updatedSelection;
  }

  // selection item template
  getSelectionItemTemplete() {
    const en = this.default_language;
    const zh = this.second_language;
    const LangKey = {};
    LangKey[en] = '';
    LangKey[zh] = '';
    const itemTemplate = {
      name: { ...LangKey },
      description: { ...LangKey },
      price: '',
      selection: [],
    };

    return itemTemplate;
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

  handleAddSelection() {
    this.selection = [
      ...this.selection,
      this.getSelectionItemTemplete(),
    ];
  }

  handleRemoveSelection(index) {
    const updatedSelection = [...this.selection];
    updatedSelection.splice(index, 1);
    this.selection = updatedSelection;
  }

  handleAddSubItem(index) {
    const updatedSelection = [...this.selection];
    updatedSelection[index].selection.push(this.getItemTemplate());
    this.selection = updatedSelection;
  }

  handleRemoveSubItem(index, subIndex) {
    const updatedSelection = [...this.selection];
    updatedSelection[index].selection.splice(subIndex, 1);
    this.selection = updatedSelection;
  }

  getCleanedSelection() {
    return this.selection.map((item) => {
      const cleanedItem = { ...item };
      if (cleanedItem.selection.length === 0) {
        delete cleanedItem.selection;
      }
      return cleanedItem;
    });
  }

  getSelection() {
    return this.selection;
  }
 
  handleItemClick(index, e) {
    // Prevent event bubbling
    e.stopPropagation();
    
    const itemBar = e.currentTarget;
    const content = itemBar.nextElementSibling;
    const chevron = itemBar.querySelector('.chevron');
    
    // Toggle classes
    content.classList.toggle('open');
    chevron.classList.toggle('open');
}


  saveSelection() {
    console.log('Cleaned Selection:', JSON.stringify(this.getCleanedSelection()));
    console.log('save-selection event dispatched');
    this.dispatchEvent(
      new CustomEvent('save-selection', {
        detail: {
          selection: this.getCleanedSelection(),
        },
      })
    );
  }

  render() {
    return html`
        <h4>Selection Item Editor</h4>
       
      ${this.selection.map(
        (item, index) => html`

        <div class="item-bar" @click=${(e) => this.handleItemClick(index, e)}>
            <span>${item.name[this.default_language] || 'New Item'}</span>
            <span class="chevron">▶</span>
        </div>
        <div class="item-content">

            <div class="form-group">
              <label>Item Name</label>
              <div class="inline-inputs">
                <input
                  type="text"
                  placeholder="${this.default_language.toUpperCase()}"
                  .value=${item.name[this.default_language] || ''}
                  @input=${(e) => this.handleInputChange(e, index, 'name', this.default_language)}
                />
                <input
                  type="text"
                  placeholder="${this.second_language.toUpperCase()}"
                  .value=${item.name[this.second_language] || ''}
                  @input=${(e) => this.handleInputChange(e, index, 'name', this.second_language)}
                />
              </div>
              <label>Description</label>
              <div class="inline-inputs">
                <input
                  type="text"
                  placeholder="${this.default_language.toUpperCase()}"
                  .value=${item.description[this.default_language] || ''}
                  @input=${(e) => this.handleInputChange(e, index, 'description', this.default_language)}
                />
                <input
                  type="text"
                  placeholder="${this.second_language.toUpperCase()}"
                  .value=${item.description[this.second_language] || ''}
                  @input=${(e) => this.handleInputChange(e, index, 'description', this.second_language)}
                />
              </div>
              <label>Price</label>
              <input
                type="text"
                .value=${item.price || ''}
                @input=${(e) => this.handlePriceChange(e, index)}
              />
              ${item.selection.map(
                (subItem, subIndex) => html`
                  <div class="sub-item">
                    <label>Sub-Item Name</label>
                    <div class="inline-inputs">
                      <input
                        type="text"
                        placeholder="${this.default_language.toUpperCase()}"
                        .value=${subItem.name[this.default_language] || ''}
                        @input=${(e) =>
                          this.handleSubItemInputChange(e, index, subIndex, 'name', this.default_language)}
                      />
                      <input
                        type="text"
                        placeholder="${this.second_language.toUpperCase()}"
                        .value=${subItem.name[this.second_language] || ''}
                        @input=${(e) =>
                          this.handleSubItemInputChange(e, index, subIndex, 'name', this.second_language)}
                      />
                    </div>
                    <label>Price</label>
                    <input
                      type="text"
                      .value=${subItem.price || ''}
                      @input=${(e) =>
                        this.handleSubItemInputChange(e, index, subIndex, 'price', '')}
                    />
                    <button @click=${() => this.handleRemoveSubItem(index, subIndex)}>
                      Remove Sub-Item
                    </button>
                  </div>

                  
                `
              )}
              <button @click=${() => this.handleAddSubItem(index)}>
                Add Sub-Item
              </button>
              <button @click=${() => this.handleRemoveSelection(index)}>
                Remove Item
              </button>
            </div>
        </div>
        `
      )}

      <div class="sub-align">
        <button @click=${this.handleAddSelection}>
          Add Item
        </button>
        <button @click=${() => this.saveSelection()}>
          Save Changes
        </button>
      </div>
      
    `;
  }
}

customElements.define('selection-element-editor', SelectionElementEditor);
