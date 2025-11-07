import { LitElement, html, css } from 'lit';

class PopupElement extends LitElement {
  static get properties() {
    return {
      message: { type: String },
      open: { type: Boolean }
    };
  }

  static get styles() {
    return css`
      :host {
        display: block;
      }

      .popup {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background-color: white;
        border: 1px solid #ccc;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        padding: 16px;
        min-width: 300px;
        min-height: 160px;
        z-index: 1000;
        display: none;
      }

      .popup.open {
        display: block;
      }

      .popup-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background-color: rgba(0, 0, 0, 0.5);
        z-index: 999;
        display: none;
      }

      .popup-overlay.open {
        display: block;
      }

      .button {
        min-height: 24px;
        background-color: pink;
        border: 1px solid #ccc;
        text-align: center;
        font-size: 18px;
        font-weight: bold;
        color: #555;
        cursor: pointer;
      }
    `;
  }

  constructor() {
    super();
    this.message = 'Popup content';
    this.open = false;
  }

  connectedCallback() {
    super.connectedCallback();
  }

  openPopup() {
    this.open = true;
  }

  closePopup() {
    this.open = false;
  }

  render() {
    return html`
      <div class="popup-overlay ${this.open ? 'open' : ''}" @click="${this.closePopup}"></div>
      <div class="popup ${this.open ? 'open' : ''}">
        <slot title></slot>
        <p>${this.message}</p>
        <button class="button" @click="${this.closePopup}">Close</button>
      </div>
    `;
  }
}

customElements.define('popup-element', PopupElement);
