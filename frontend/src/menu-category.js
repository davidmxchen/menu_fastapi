import { LitElement, html, css } from 'lit';
import "./category-item.js";

class MenuCategory extends LitElement {
  static get properties() {
    return {
      data: { type: Array },
      language: { type: String },
    };
  }
 
  constructor() {
    super();
    this.data = [];
    this.language = 'en';
  }

  static get styles() {
    return css`
      :host {
        display: block;
        /*
        max-width: 200px;
        min-height: 40px;
        border: 1px solid grey;
        border-radius: 1px;
        padding: 1px;
        
        background-color: lightgrey;*/
      }
      .name {
        font-size: 18px;
        font-weight: bold;
      }
      .description {
        font-size: 14px;
        background-color: whitesmoke;
      }
    `;
  }
 
  connectedCallback() {
    console.log("menu_category init");
    super.connectedCallback();
  }

  render() {
    return html`

      ${this.data.length > 0? this.data.map(
        category => html`
          <category-item
            .data=${category} .language=${this.language}
          ></category-item>
        `,
      ): ``}

    `;
  }


}

customElements.define('menu-category', MenuCategory);
