import { LitElement, html, css } from 'lit-element';

class ShowBusinessElement extends LitElement {
  static get styles() {
    return css`

    .hide {
      display: none;
    }

    .visible {
      display: block;
    }

      .visible.popup {
        display: block;
      }
      .container {
        position: fixed;
        bottom: 0;
        width: 100%;
        height: calc(33.33% - 64px); /* Subtracting 64px for the height of the button */
        background-color: white;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 16px;
        box-sizing: border-box;
        box-shadow: 0px -4px 16px rgba(0, 0, 0, 0.1);
      }

      .description {
        font-size: 18px;
        line-height: 24px;
        margin-bottom: 16px;
      }

      .image-list {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        overflow-y: hidden;
        margin-bottom: 16px;
      }

      .image {
        width: 120px;
        height: 120px;
        margin-right: 16px;
        object-fit: cover;
        border-radius: 4px;
      }

      .button {
        width: 100%;
        height: 48px;
        background-color: #FFA500;
        color: white;
        font-size: 16px;
        font-weight: 500;
        border: none;
        border-radius: 4px;
        cursor: pointer;
      }
    `;
  }

  static get properties() {
    return {
      name: { type: String},
      businessId: { type: String },
      description: { type: String },
      images: { type: Array }
    };
  }

  constructor() {
    super();
    this.name = 'Restaurant Name';
    this.businessId = '';
    this.description = '';
    this.images = [];
  }

  openPopup() {    
    this.shadowRoot.querySelector('.popup').classList.add('visible');
 //   this.shadowRoot.querySelector('.overlay').classList.add('visible');
    console.log("customer-element openPopup() calling, classList is: ", this.shadowRoot.querySelector('.popup').classList);
  }
  

  render() {
    return html`
      <div class="popup">
        <div class="container">
            <h3>${this.name}</h3>
            <div class="description">${this.description}</div>
            <div class="image-list">
            ${this.images ? this.images.map(image => html`<img class="image" src="${image}" />`) : ``}
            </div>
            <button class="button" @click="${this.handleOrderingClick}">Order now</button>
        </div>
      </div>
    `;
  }

  handleOrderingClick() {
    window.location.href = `ordering.html?business_id=${this.businessId}`;
  }
}

customElements.define('show-business-element', ShowBusinessElement);
