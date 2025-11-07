import { LitElement, html, css } from 'lit';
import './item-element.js'; // Import the item-element

class ItemListElement extends LitElement {
  static get properties() {
    return {
      category: { type: Object},
      catSelection: { type: Array}, 
      parentCategory: {type: Object},
      catModifier: { type: Array },
      language: { type: String },
     // items: { type: Array },
    };
  }

  constructor() {
    super();
    this.category = {};
    this.catSelection = [];
    this.parentCategory = {};
    this.catModifier = [];
    this.language = 'en';
   // this.items = [];
  }

  static get styles() {
    return css`
      /* Add any desired CSS styles for the item-list-element */
      :host {
        display: block;
      }
    `;
  }

 updated(changedProperties) {
    console.log("updated calling");
    if (changedProperties.has('category') && this.category) {
      console.log("selected category==>", this.category);
      
      // Add checks before accessing properties
      if (this.category.selection) {
        this.catSelection = this.category.selection;
        console.log("selection of this cat==>", this.catSelection);
      } else {
        // Set a default empty array if selection doesn't exist
        this.catSelection = [];
      }
      
      // Also check if this.category.name exists
      if (this.category.name) {
        this.parentCategory.name = this.category.name;
      }
    }
  }
 
  render() {
    return html`
      <div>
        ${this.category && this.category.item? this.category.item.map(
          (sitem) => html`
            <item-element .catSelection=${this.category.selection} .catModifier=${this.category.modifier} .data=${sitem} .language=${this.language} .parentCategory=${this.parentCategory}></item-element>
          `,
        ): ''}
      </div>
    `;
  }
}

customElements.define('item-list-element', ItemListElement);
