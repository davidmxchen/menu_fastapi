import { LitElement, html, css } from 'lit';
import './selection-element.js';
import './choice-element.js';
import './cat-selection-element.js';
import './modifier-element.js';
import './cat-modifier-element.js';
import './popup-element.js';
import '@material/mwc-button';
import '@material/mwc-checkbox';
import '@material/mwc-ripple';

class ItemElement extends LitElement {
  static get properties() {
    return {
      data: {
        name: { type: Object },
        description: { type: Object},
        image_url: { type: String },
        selection: { type: Array },
        price: { type: String },
        choice: {type: Object},
        modifier: { type: Array},
        attribute: { type: Object },  
      },
      parentCategory: { type: Object},
      catSelection: { type: Array},    
      catModifier: { type: Array },    
      language: { type: String },
      avatar: { type: String },
      open: { type: Boolean },
    };
  }

  static get styles() {
    return css`
    :host {
      display: block;
      width: 100%;
      min-width: 400px;
      margin: 0 auto;
      border: 1px solid gray;
      border-radius: 4px;
      background-color: #ffffff;
    }

    .accordion {
      display: flex;
      align-items: center;
      cursor: pointer;
      height: 60px;
      background-color: silver grey;
      justify-content: flex-start; /* Add this line */
    }

    .avatar {
      width: 20px;
      height: 24px;
      margin-left: 10px;
    }

    .arrow-down {
      border: solid black;
      border-width: 0 3px 3px 0;
      display: inline-block;
      padding: 3px;
      transform: translateX(-100%) rotate(45deg);
      margin-left: auto; /* Add this line */
    }
    .arrow-down.rotate {
      transform: translateX(-100%) rotate(225deg);
    }
    .dropdown {
      display: none;
    }
    .dropdown.open {
      display: block;
    }

    .title {
      font-size: 20px;
      margin-left: 20px;
      font-weight: 700;
    }

      .container {
        display: flex;
        flex-direction: column;
        padding: 8px;
      }      
      
      .details-container {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        font-size: 18px;
        font-weight: bold;
      }

      .content {
        display: flex;
        justify-content: space-between;
        width: 100%;
        padding-left: 0.8rem;
        padding-top: 0.2rem;
      }      
 /*     
      .title {
        display: flex;
        align-items: center;
        width: 100%;
      }
  */    
      .icon {
        margin: 0;
        margin-right: 0.5rem; /* Add space between .icon and .name */
      }
      
      .name {
        flex: 1;
        margin: 0;
        white-space: pre-wrap; /* Allow text to wrap to a new line */
        overflow-wrap: break-word; /* Break long words onto a new line */
      }
      
      .price {
        margin: 1rem;
      }
      
      .description {
        font-size: 0.9rem;
        white-space: pre-wrap;
        margin-left: 20px; /* Add left margin to .description */
        font-size: 16px;
        font-weight: 500;
      }
      
      .image {
        width: 100px;
        height: 100px;
        margin-right: 12px; /* Add right margin to .image */
      }
      
      .image img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      
      .button-container {
        display: flex;
        justify-content: center;
        width: 100%;
        padding: 12px;
      }

      mwc-button {
        --mdc-theme-primary : black;
        padding: 2px;
        width: 180px;
        font-size: 18px;
        border: 1px solid gray;
        border-radius: 4px;
        background-color: pink;
      }
      
    `;
  }

  constructor() {
    super();
    this.language = 'zh';
    this.avatar = '';
    this.open = false;
    this.data = {
      name:{},
      description: {},
      image_url: '',
      selection:[],
      price: '', 
      choice: {},
      modifier: [],
      attribute: {}
    };
    this.catSelection = [];
    this.parentCategory = {};
    this.catModifier = [];

    // selected choice items
    this.choiceSelected = [];
    // selected item's selection
    this.selectionSelected = '';
    // category's selection list
    this.catSelected = []; 
    // modifier selection list
    this.modSelected = [];
    // category modifier selection list
    this.catModSelected = [];
  }

  // replace attribute name with image icon url, replace empty string with '_'
  replaceAttribute(str) {
    return str.replace(/ /g, "_");
  }

  toggleDropdown() {
    this.open = !this.open;
  }

  updated(changedProperties) {
    console.log("updated calling in item-element");
    if (changedProperties.has('data')) {
      console.log("selected data==>", JSON.parse(JSON.stringify(this.data)));
    }
    if (changedProperties.has('catSelection')) {
      console.log("selection of this cat==>", this.catSelection);

    //  this.catSelection = JSON.parse(JSON.stringify(this.catSelection));
    }
  }

  connectedCallback() {
    console.log("menu_category init");
    super.connectedCallback();
    this.addEventListener('choice-updated', this._onChoiceUpdated);
    this.addEventListener('selection-changed', this._onSelectionChanged);
    this.addEventListener("selected-items-changed", this._onSelectedItemsChanged);
    this.addEventListener('modifier-updated', this._onModifierUpdated);
    this.addEventListener('cat-modifier-updated', this._onCatModifierUpdated);
  }

  disconnectedCallback() {
    this.removeEventListener('choice-updated', this._onChoiceUpdated);
    this.removeEventListener('selection-changed', this._onSelectionChanged);
    this.removeEventListener("selected-items-changed", this._onSelectedItemsChanged);
    this.removeEventListener("modifier-updated",  this._onModifierUpdated);
    this.removeEventListener("cat-modifier-updated",  this._onCatModifierUpdated);
    console.log("remove item-element...");
    this.catSelection = [];
    this.data = {};
    this.modSelected = [];
    this.catModSelected = [];
    super.disconnectedCallback();
  }

  _onChoiceUpdated(e) {
    this.choiceSelected = e.detail.selected;
    console.log('Updated choice selected:', this.choiceSelected);
  }

  _onSelectionChanged(e) {
    this.selectionSelected = e.detail.selected;
    console.log('Updated selection selected:', this.selectionSelected);
  }

  _onSelectedItemsChanged(e) {
    const selectedItems = e.detail.selectedItems;
    console.log("Selected items:", selectedItems);
    const temp = [];
    selectedItems.forEach(({ itemName, selectedSubItem }) => {
      console.log("Item:", itemName);
      console.log("Selected subItem:", selectedSubItem);
      temp.push(selectedSubItem);
    });
    this.catSelected = temp;
    console.log("selected category item==>", this.catSelected);
    // Update the state of the parent element with the new selected items list
  }
  
  _onModifierUpdated(e) {
    this.modSelected = e.detail.selected;
    console.log('Updated modifier selected', this.modSelected);
  }

  _onCatModifierUpdated(e) {
    this.catModSelected = e.detail.selected;
    console.log('Updated cat modifier selected', this.modSelected);
  }

  render() {
    const name = this.data.name ? this.data.name[this.language] : '';
    const description = this.data.description ? this.data.description[this.language] : '';
    const price = this.data.price ? `$${this.data.price}` : '';

    const imageName = this.data.image_url || '';
    const image_url = "http://34.118.137.241:8080/SIMessageServer/Images?business_id=" + businessId + "&image_url=" + imageName;
  //  console.log("Image url", image_url);
  //  const image_url = this.data.image_url || '';
    // const selection = this.selection ? this.selection : [];
    const attribute = this.data.attribute;

    return html`
      <div class="accordion" @click="${this.toggleDropdown}">      
          <div>
            ${attribute ? Object.keys(attribute).map((key) => html`<img class="avatar" src="./images/${this.replaceAttribute(key)}.png" alt="${this.replaceAttribute(key)}" />`) : ''}
          </div>
          <div class="title">${name} <span>&nbsp;</span>${price}</div>
          <i class="arrow-down ${this.open ? 'rotate' : ''}"></i>
      </div>
      <div class="dropdown ${this.open ? 'open' : ''}">

        <div class="content">

          ${description !== ''? html`
            <p class="description">${description}</p>
          `:html`<div/>`}

          ${imageName !== ''? html`
            <div class="image">
              <!-- put image here -->
              <img src="${image_url}" alt="Image description">
            </div>
          `:''}
          
        </div>

        <div>
          ${this.data.selection
            ? html `<selection-element .selection=${this.data.selection} .language=${this.language}></selection-element>`
            : ''}        
        </div>
        <div> 
          ${
            this.data.choice?
              html `<choice-element .choice=${this.data.choice} .language=${this.language}></choice-element>`
              : ''
          }
        </div>

        <div> 
          ${
            this.data.modifier?
              html `<modifier-element .modifier=${this.data.modifier} .language=${this.language}></modifier-element>`
              : ''
          }
        </div>

        <div> 
          ${
            this.catModifier?
              html `<cat-modifier-element .modifier=${this.catModifier} .language=${this.language}></cat-modifier-element>`
              : ''
          }
        </div>

        <div>
          ${this.catSelection
            ? html `<cat-selection-element .selection=${this.catSelection} .language=${this.language}></cat-selection-element>`
            : ''}        
        </div>

        <div class="button-container">
          <mwc-button @click=${this._handleButtonClick}>Add to Order</mwc-button>          
        </div>
        <mwc-ripple></mwc-ripple>
      
        <popup-element id="myPopup" message="This is a custom popup!">
          <h3>Warning:</h3>
        </popup-element>

      </div>
    `;
  }

  _handleButtonClick() {
    console.log('Button clicked');
    const choiceElement = this.shadowRoot.querySelector('choice-element');
    const selectionElement = this.shadowRoot.querySelector('selection-element');
    const catSelectionElement = this.shadowRoot.querySelector('cat-selection-element');
    const modSelectionElement = this.shadowRoot.querySelector('modifier-element');
    const catModSelectionElement = this.shadowRoot.querySelector('cat-modifier-element');

   // const choiceSelected = choiceElement.selected;
    // const selectionSelected = selectionElement.selected;
    // const catSelected = catSelectionElement.catSelected;

    const newData = JSON.parse(JSON.stringify(this.data));
    newData.parentCategory = this.parentCategory;
console.log("New Data==>", newData);
    if(this.data.choice){ // if there is choice, it must be rendered
        if (choiceElement) {
          const number = this.data.choice.number;
          const choiceType = this.data.choice.choice_type;
          if (choiceType === 'FIXED_TO') {
            // must match exact number
            if(choiceElement.selectedItems && choiceElement.selectedItems.length === number){
              console.log("choice picked number match");
            } else {
              console.log("number of choice picked not valid");
              const popup = this.shadowRoot.querySelector('popup-element');
              popup.message = "You must select " + number + " items";
              popup.openPopup();
              return;
            }
          } else if(choiceType === 'UP_TO' || choiceType === 'ALL') {
            if(choiceElement.selectedItems && choiceElement.selectedItems.length > 0){
              console.log("choice picked number match");
            } else {
              console.log("number of choice picked not valid");
              const popup = this.shadowRoot.querySelector('popup-element');
              popup.message = "You must select at least one from items";
              popup.openPopup();
              return;
            }
          }
        } else {
          console.log("rendering error");
          return;
        }
        // all valid then you have choice
        newData.choice = choiceElement.selectedItems;
    } else {
      console.log("No choice data");
    }

    if(this.data.selection){  // if data has selection, must be rendered
      if(selectionElement && selectionElement.selected){
         // if there is selection of this item, the one must be selected
         console.log("Valid, one selection selected");
       } else {
          console.log("must select one item")
          const popup = this.shadowRoot.querySelector('popup-element');
          popup.message = "You must select one and only one item";
          popup.openPopup();
          return;
       }
       
      newData.selection = selectionElement.selected;
      console.log("check if selection is object or list", selectionElement.selected);
    }

    if(this.data.modifier){
      newData.modSelection = modSelectionElement.selected; // this is array
      console.log("modifier selection added", newData.modSelection);
    }

    if(this.catModifier){
      newData.catModSelection = catModSelectionElement.selected;
    } 

    if(catSelectionElement) {
      // check if all selected
      let twoLayer = false;
      this.catSelection.forEach((item) => {
        twoLayer = item.selection ? true : false;  
      });
      if(twoLayer){
        if(catSelectionElement.catSelected.length !== this.catSelection.length){
          // not match, must select all cat selection
            console.log("must select all selection")
            const popup = this.shadowRoot.querySelector('popup-element');
            popup.message = "You must select one and only one item for each selection";
            popup.openPopup();
            return;
        }
      } else {
        // one layer, only one choice
        if(catSelectionElement.catSelected.length !== 1){
            console.log("must select one selection")
            const popup = this.shadowRoot.querySelector('popup-element');
            popup.message = "You must select one and only one item";
            popup.openPopup();
            return;
        }          
        
      }
      newData.catSelected = catSelectionElement.catSelected;
      console.log("check selected catSelection: ", newData.catSelected);
    }

    // Dispatch a custom event with the data
    this.dispatchEvent(new CustomEvent('item-selected', {
      detail: newData,
      bubbles: true, // Enable event to bubble up through the DOM
      composed: true, // Enable event to cross shadow DOM boundaries
    }));

    this.clear();
  }

  clear(){
    // selected choice items
    this.choiceSelected = [];
    // selected item's selection
    this.selectionSelected = '';
    // category's selection list
    this.catSelected = []; 
    this.modSelected = [];
    this.catModSelected = [];

    const ele = this.shadowRoot.querySelector('cat-selection-element');
    console.log("cat-selection-element==>", ele);    
    if(ele){  // clear all cat selection
      ele.selectedItems = [];
      ele.catSelected = [];
      console.log("sub==>", ele.shadowRoot.querySelectorAll('input[type="radio"]'));
      const radioButtons = ele.shadowRoot.querySelectorAll('input[type="radio"]');
      radioButtons.forEach((radioButton) => {
        radioButton.checked = false;
      });
    }

    // clear selected choice elements
    const cEle = this.shadowRoot.querySelector('choice-element');
    console.log("checking choice element", cEle);
    if(cEle){
      cEle.selectedItems = []; // this is enough
    }

    this.toggleDropdown();
  }
  

}

customElements.define('item-element', ItemElement);
  