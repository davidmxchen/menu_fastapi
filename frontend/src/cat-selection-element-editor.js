import { LitElement, html, css } from 'lit';

class CatSelectionElementEditor extends LitElement {
  static get properties() {
    return {
      selection: { type: Array },
      language: { type: String },
      secondaryLanguage: { type: String },
    };
  }

  constructor() {
    super();
    this.selection = [];
    this.language = 'en';
    this.secondaryLanguage = 'zh';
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
      label {
        display: block;
        font-weight: bold;
        margin-bottom: 8px;
      }
      input, select, textarea {
        width: 100%;
        padding: 8px;
        margin-bottom: 8px;
        box-sizing: border-box;
        font-size: 14px;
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

  handleInputChange(e, index, field, lang) {
    const updatedSelection = [...this.selection];
    if (!updatedSelection[index][field]) {
      updatedSelection[index][field] = {};
    }
    updatedSelection[index][field][lang] = e.target.value;
    this.selection = updatedSelection;
  }

  handleSubItemInputChange(e, categoryIndex, subIndex, field, lang) {
    const updatedSelection = [...this.selection];
    if (field === 'price') {
      updatedSelection[categoryIndex].selection[subIndex][field] = e.target.value;
    } else {
      if (!updatedSelection[categoryIndex].selection[subIndex][field]) {
        updatedSelection[categoryIndex].selection[subIndex][field] = {};
      }
      updatedSelection[categoryIndex].selection[subIndex][field][lang] = e.target.value;
    }
    this.selection = updatedSelection;
  }

  handleAddCategory() {
    this.selection = [
      ...this.selection,
      {
        name: { en: '', zh: '' },
        description: { en: '', zh: '' },
        selection: []
      },
    ];
  }

  handleRemoveCategory(index) {
    const updatedSelection = [...this.selection];
    updatedSelection.splice(index, 1);
    this.selection = updatedSelection;
  }

  handleAddSubItem(index) {
    const updatedSelection = [...this.selection];
    updatedSelection[index].selection.push({
      name: { en: '', zh: '' },
      description: { en: '', zh: '' },
      price: '',
      send_to: []
    });
    this.selection = updatedSelection;
  }

  handleRemoveSubItem(index, subIndex) {
    const updatedSelection = [...this.selection];
    updatedSelection[index].selection.splice(subIndex, 1);
    this.selection = updatedSelection;
  }

  getSelection() {
    return this.selection;
  }

  render() {
    return html`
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
      ${this.selection.map(
        (category, index) => html`
          <div class="form-group">
            <label>Category Name (${this.language.toUpperCase()})</label>
            <input
              type="text"
              .value=${category.name[this.language] || ''}
              @input=${(e) => this.handleInputChange(e, index, 'name', this.language)}
            />
            <label>Category Name (${this.secondaryLanguage.toUpperCase()})</label>
            <input
              type="text"
              .value=${category.name[this.secondaryLanguage] || ''}
              @input=${(e) => this.handleInputChange(e, index, 'name', this.secondaryLanguage)}
            />
            ${category.selection.map(
              (subItem, subIndex) => html`
                <div class="sub-item">
                  <label>Sub-Item Name (${this.language.toUpperCase()})</label>
                  <input
                    type="text"
                    .value=${subItem.name[this.language] || ''}
                    @input=${(e) =>
                      this.handleSubItemInputChange(e, index, subIndex, 'name', this.language)}
                  />
                  <label>Sub-Item Name (${this.secondaryLanguage.toUpperCase()})</label>
                  <input
                    type="text"
                    .value=${subItem.name[this.secondaryLanguage] || ''}
                    @input=${(e) =>
                      this.handleSubItemInputChange(e, index, subIndex, 'name', this.secondaryLanguage)}
                  />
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
            <button @click=${() => this.handleRemoveCategory(index)}>
              Remove Category
            </button>
          </div>
        `
      )}
      <button @click=${this.handleAddCategory}>
        Add Category
      </button>
      <button @click=${() => console.log('Updated Selection:', JSON.stringify(this.selection))}>
        Save Changes
      </button>
    `;
  }
}

customElements.define('cat-selection-element-editor', CatSelectionElementEditor);
