import { LitElement, html, css } from 'lit';

import '@material/mwc-ripple';
import '@polymer/paper-ripple/paper-ripple.js';

class CatSelectionElement extends LitElement {
  static get properties() {
    return {
      selection: { type: Array },
      selectedItems: { type: Array },
      catSelected: { type: Array},
      twoLayer: { type: Boolean},
      language: { type: String},
    };
  }

  constructor() {
    super();
    this.selection = [];
    this.selectedItems = [];
    this.catSelected = [];
    this.twoLayer = false;
    this.language = 'en';
  }

  static get styles() {
    return css`
    :host {
      display: block;
      margin: 0 auto;
      padding: 10px;
    }
      .container {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }

      .title {
        display: block;
        padding: 12px;
        font-size: 18px;
        min-width: 240px;
        min-height: 30px;
        font-weight: 600;        
      }
      
      .mwc {
        position: relative;
        display: inline-block;
        margin: 4px;
        padding: 12px;
        background-color: #6200ee;
        color: #fff;
        border-radius: 4px;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        display: block;
        max-width: 160px;
        min-height: 24px;
        max-height: 30px;
      }

      .smwc {
        position: relative;
        margin: 1px;
        padding: 12px;
        background-color: #6200ee;
        color: #fff;
        border-radius: 4px;
        cursor: pointer;
        overflow: hidden;
        display: block;
        max-width: 160px;
        min-width: 140px;
        min-height: 24px;
        max-height: 30px;
      }
    `;
  }

  connectedCallback() {
    console.log("cat-selection-element init");
    super.connectedCallback();
  }

  updated(changedProperties) {
    console.log("updated calling in cat-selection-element");
    console.log("selection of this cat==>", this.selection);
    this.selection.forEach((item) => {
      this.twoLayer = item.selection? true : false;

    });
    console.log("this selection has two layer?", this.twoLayer);
  }

  _onRadioChange(e, selectedSubItem) {
    const itemName = e.target.name;
    const existingItemIndex = this.selectedItems.findIndex(
      (item) => item.itemName === itemName
    );   

    if(this.twoLayer){
      if (existingItemIndex > -1) {
        this.selectedItems[existingItemIndex].selectedSubItem = selectedSubItem;
      } else {
        this.selectedItems.push({ itemName, selectedSubItem });
      }  

      // Check if all items have at least one selection
      const allItemsSelected = this.selection.every((item) => {
        return this.selectedItems.some(    
          (selectedItem) => selectedItem.itemName === item.name[this.language]
        );
      });

      if (!allItemsSelected) {
        console.log('You must select at least one item in each selection.');
        return;
      }

      const temp = [];
      this.selectedItems.forEach(({ itemName, selectedSubItem }) => {
        console.log("Item:", itemName);
        console.log("Selected subItem:", selectedSubItem);
        temp.push(selectedSubItem);
      });
      this.catSelected = JSON.parse(JSON.stringify(temp)); //temp;

      this.selectedItems = [];
    }else {
      this.selectedItems = [];
      this.selectedItems.push(selectedSubItem);

      this.catSelected = JSON.parse(JSON.stringify(this.selectedItems));
      this.selectedItems = [];
    }
    console.log("selected category item==>", this.catSelected);
  }


  render() {
    return html`
      <div class="container">
        ${this.selection.every((item) => !item.selection)
          ? html`<h3>Select One: </h3>`
          : ""}
        ${this.selection.map(
          (item) => html`

            ${item.selection
              ? html`
                <div class="title">${item.name[this.language]}</div>
                  <div class="container">                   
                    ${item.selection.map(
                      (subItem) => html`
                      <div class="smwc">
                        <label>
                          <input
                            type="radio"
                            name="${item.name[this.language]}"
                            @change="${(e) => this._onRadioChange(e, subItem)}"
                          />
                          ${subItem.name[this.language]} ${subItem.price ? "$" + subItem.price : ""}
                        </label>
                        <paper-ripple></paper-ripple>
                      </div>
                      `,
                    )}
                  </div>
                  
                `
              : html`
              <div class="container"> 
              <div class="smwc">
                
                  <label>
                    <input
                      type="radio"
                      name="Selection"
                      @change="${(e) => this._onRadioChange(e, item)}"
                    />
                    ${item.name[this.language]} ${item.price ? "$" + item.price : ""}
                  </label>
                  <paper-ripple></paper-ripple>
              </div>
              </div>
                `}
                
          `,
        )}
      </div>
    `;
  }
  
}

customElements.define('cat-selection-element', CatSelectionElement);
