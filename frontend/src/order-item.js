import { LitElement, html, css } from 'lit';

class OrderItem extends LitElement {
  static get properties() {
    return {
      orderItem: { type: Object },
      language: { type: String },
    };
  }

  static get styles() {
    return css`
    :host {
      display: block;
      max-width: 400px;
      min-width: 300px;
      margin: 0 auto;
      padding: 8px;
      border: 1px solid #ccc;
      border-radius: 1px;
    }      
      .sub-items {
        padding-left: 1.2rem;
        padding-top: 0.2rem;
      }

      .container {
        display: flex;
        padding: 0.2rem;
        align-items: flex-start;
      }
      
      .details-container {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
      }
      
      .title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 1.2rem;
        width: 100%;
      }
  
      .number {
        margin: 0;
        margin-right: 0.5rem; /* Add space between .number and .name */
        flex-shrink: 0;
      }
  
      .name {
        flex: 1;
        margin: 0;
        white-space: pre-wrap; /* Allow text to wrap to a new line */
        overflow-wrap: break-word; /* Break long words onto a new line */
        display: flex;
        flex-wrap: wrap;
      }
  
      .price {
        margin: 0;
        flex-shrink: 0;
        text-align: right;
      }
      
      .description {
        font-size: 0.8rem;
        white-space: pre-wrap;
        margin-bottom: 1rem;
      }
      
      .button-container {
        display: flex;
        justify-content: center;
        width: 100%;
      }

      .column-right {
        display: flex;
        justify-content: flex-end;
        align-items: center;
        margin-left: 16px;
      }

      .column-left {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        margin-right: 16px;
      }

      .button {
        width: 36px;
        height: 36px;
        background-color: #f0f0f0;
        border: 1px solid #ccc;
        text-align: center;
        font-size: 24px;
        font-weight: bold;
        color: #555;
        cursor: pointer;
      }
      
    `;
  }

  constructor() {
    super();
    this.orderItem = {
        number: 1,
        order_item: {
          item: [{
            price: "",
            name: {
              en: "",
              zh: ""
            }
          }],
          price: ""
        },
        sub_items: [],   
        price: 0.00
    };
    this.originalPrice = 0;
    this.language = 'en';
  }

  willUpdate(){
     console.log("updated calling");
  }

  updated(changedProperties) {
    // this.recalculateValues();
     console.log("updated calling");
   }

  increaseQuantity() {
    this.orderItem = {
      ...this.orderItem,      
      price: ((this.orderItem.number + 1) * (this.orderItem.price / this.orderItem.number)).toFixed(2),
      number: this.orderItem.number + 1,
    };
    this.dispatchEvent(new CustomEvent('update-order-item', { detail: this.orderItem, bubbles: true, composed: true }));
  }
  
  decreaseQuantity() {
    if (this.orderItem.number > 1) {
      this.orderItem = {
        ...this.orderItem,
        price: ((this.orderItem.price / this.orderItem.number) * (this.orderItem.number - 1)).toFixed(2),
        number: this.orderItem.number - 1,        
      };
    } else {
      const event = new CustomEvent('remove-order-item', {
        detail: { delete: this.orderItem },
        bubbles: true,
        composed: true,
      });
      this.dispatchEvent(event);
      return;
    }
    this.dispatchEvent(new CustomEvent('update-order-item', { detail: this.orderItem, bubbles: true, composed: true }));
  }
  

  render() {
    let templateResult = [];
    for (const item of this.orderItem.order_item.item) {
      // Customize the display of each item as needed.
      templateResult.push(html`<span>${item.name[this.language]}</span><span>&nbsp;</span>`);
    }

    return html`

      <div class="container">

        <div class="column-left">
          <button class="button" @click="${this.increaseQuantity}">+</button>
          <button class="button" @click="${this.decreaseQuantity}">-</button>
        </div>

        <div class="details-container">
          <div class="title">
            <p class="number">${this.orderItem.number}</p>
            <p class="name">${templateResult}</p>
          </div>
          <div class="sub-items">
            ${this.orderItem.sub_items? this.orderItem.sub_items.map(
                (subItem) =>
                html`<div>
                    <span>${subItem.name[this.language]}</span>
                    <span>${subItem.price}</span>
                    
                    </div>`
            ): ''}
          </div>
        </div>
        <div class="column-right">$${this.orderItem.price}</div>    

      </div>
        `;

  }

}
  
customElements.define('order-item', OrderItem);

