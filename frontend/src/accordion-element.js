import { LitElement, html, css } from 'lit-element';

class AccordionElement extends LitElement {
  static get properties() {
    return {
      avatar: { type: String },
      open: { type: Boolean },
    };
  }

  static get styles() {
    return css`
      :host {
        display: block;
        max-width: 600px;
        min-width: 400px;
        margin: 0 auto;
        border: 1px solid gray;
        border-radius: 4px;
        overflow: hidden;
        background-color: #f7f7f7;
      }
  
      .accordion {
        display: flex;
        align-items: center;
        cursor: pointer;
        height: 60px;
        justify-content: flex-start; /* Add this line */
      }
      .avatar {
        width: 22px;
        height: 28px;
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
    `;
  }
  
  constructor() {
    super();
    this.avatar = '';
    this.open = false;
  }

  toggleDropdown() {
    this.open = !this.open;
  }

  render() {
    return html`
      <div class="accordion" @click="${this.toggleDropdown}">
        <img class="avatar" src="./images/marker_blue.png" />
        <div class="title">Chicken with Broccoli $15.95</div>
        <i class="arrow-down ${this.open ? 'rotate' : ''}"></i>
      </div>
      <div class="dropdown ${this.open ? 'open' : ''}">
        <slot></slot>
        <button @click="${this.toggleDropdown}">Close</button>
      </div>
    `;
  }
}

customElements.define('accordion-element', AccordionElement);
