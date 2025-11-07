import { LitElement, html, css } from 'lit';
import './order-item.js';

class OrderItemsElement extends LitElement {
  static get properties() {
    return {
      orderItems: { type: Array }
    };
  }

  static get styles() {
    return css`
    :host {
      display: block;
    }
    h2 {
      font-size: 24px;
      margin-bottom: 16px;
    }
    `;
  }

  constructor() {
    super();
    this.orderItems = [];
  }

// Render the list of <order-item> elements
render() {
  return html`
    <h2>Order Items</h2>
    <div>
      ${this.orderItems.map(
        (orderItem) => html`<order-item .orderItem=${orderItem}></order-item>`
      )}
    </div>
  `;
}

}
  
customElements.define('order-items-element', OrderItemsElement);