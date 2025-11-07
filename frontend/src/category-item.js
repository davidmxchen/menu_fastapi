// category-item.js
import { LitElement, html, css } from 'lit';
import '@material/mwc-button';
import '@material/mwc-checkbox';
import '@material/mwc-ripple';
import '@polymer/paper-ripple/paper-ripple.js';

class CategoryItem extends LitElement {
  static get properties() {
    return {
      data: { type: Object },
      language: { type: String },
      showDescription: { type: Boolean },
    };
  }

  constructor() {
    super(); 
    this.language = 'zh';
    this.data = {
      name: '',
      description: '',
      item: [],
    };
    this.showDescription = false;
  }

  static get styles() {
    return css`
    :host {
        display: block;
        max-width: 240px;
        min-height: 40px;
        border: 1px solid grey; 
        border-radius: 1px;
        padding: 1px;
        background-color: lightgrey;
        margin: 2px;
      }
      .name {
        font-size: 20px;
        font-weight: bold;
      }
      .description {
        font-size: 16px;
        display: none;
        margin-left: 6px;
      }
      .description.visible {
        display: block;
      }

      #mwc {
        position: relative;
        display: inline-block;
        padding: 12px 6px 6px 6px;
        background-color: #6200ee;
        color: #fff;
        border-radius: 4px;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        display: block;
        max-width: 240px;
        min-height: 30px;
      }
    `;
  }

  selectCategory() {
    this.showDescription = !this.showDescription;
    console.log("cat Name clicked, item in this cat==>", this.data);

    // Inside category-item.js or a similar child element
    this.dispatchEvent(
      new CustomEvent('select-cat-item', { 
        detail: { data: this.data}, bubbles: true, composed: true }
        )
      );
  }

  render() {
    return html`
      <div class="name" @click=${this.selectCategory}>
        <div id="mwc" style="position: relative;">
          ${this.data.name[this.language]}
           <div class="description ${this.showDescription ? 'visible' : ''}">
            ${this.data.description[this.language]}
          </div>
          <paper-ripple></paper-ripple>
        </div>
      </div>
     
    `;
  }
  
}

customElements.define('category-item', CategoryItem);
