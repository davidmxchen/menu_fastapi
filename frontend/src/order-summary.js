
// order-summary.js
import { LitElement, html, css } from 'lit';

export class OrderSummary extends LitElement {
  static get properties() {
    return {
       orderData: { type: Object },
       businessInfo: {type: Object}, 
       customerInfo: { type: Object},
      };
  }

  static get styles() {
    return css`
      :host {
        display: block;
        font-family: Arial, sans-serif;
        margin: 16px auto;
        max-width: 380px;
      }
      h1 {
        font-size: 24px;
        margin: 0;
        text-align: center;
      }

      h2 {
        font-size: 18px;
        margin: 0;
        text-align: center;
      }

      p {
        margin: 0;
      }

      .business-info {
        margin-bottom: 16px;
        text-align: center;
      }

      .customer-info, .order-items {
        margin-bottom: 16px;
      }

      .totals {
        margin-bottom: 16px;
        font-size: 17px;
        font-weight: 600
      }

      .order-items > div {
        margin-bottom: 8px;
      }

      .right-align {
        margin-right: 24px;
        text-align: right;
      }

      .item-name {
        display: inline-block;
        max-width: 60%; /* Adjust this percentage based on your desired width */
        word-wrap: break-word; /* Allows text to wrap to the next line */
        vertical-align: middle;
      }
    
    
      .item-price {
        float: right;
        margin-right: 24px;
      }

      .sub-item {
        margin-left: calc(2ch + 12px);
      }
    `;
  }

  constructor() {
    super();
    this.orderData = {}; // Default empty data object
    this.businessInfo = {
      "name": "Cajun Boil Test",
      "address": {
        "zip": "10601",
        "city": "White Plain",
        "street": "23a Mamaroneck Ave.",
        "state": "NY"
      },
      "slogan": "Juicy Seafood",
      "food_type": "Seafood Restaurant",    
      "phone_number": ["914-488-6839", "914-456-8888"]    
    };
    this.customerInfo = {};
  }

  /*
  willUpdate(){
    if(this.orderData){
      this.customerInfo = this.orderData.customer_info;
      this.businessInfo = this.orderData.business_info;
      console.log("Check customer data", this.customerInfo);
    }
  }
*/

  getOrder(){
    return this.orderData;
  }

  setOrder(order){
    this.orderData = order;
   // this.businessInfo = order.business_info;
   // this.customerInfo = order.customer_info;
  }

  calculateSubtotal(orderItems) {
    let subtotal = 0;
    if(orderItems) { // if orderItems is not null
      for (const item of orderItems) {
        subtotal += parseFloat(item.price);
      }
    }
    return subtotal;
  }

  render() {
    console.log("Order data in render", this.orderData);

    const subtotal = this.calculateSubtotal(this.orderData.order_items);
    const taxAmount = subtotal * (parseFloat(this.orderData.tax_rate) / 100);
  
   // const subtotal = this.orderData.order_items.reduce((acc, item) => acc + parseFloat(item.price), 0);
   // const taxAmount = subtotal * (parseFloat(this.orderData.tax_rate) / 100);
    const totalAmount = subtotal + taxAmount;

    return html`
      <div class="business-info">
        <h1>${this.businessInfo.name}</h1>
        <h2>${this.businessInfo.food_type}</h2>
        <p>${this.businessInfo.address.street}, ${this.businessInfo.address.city}, ${this.businessInfo.address.state} ${this.businessInfo.address.zip}</p>
        <p>${this.businessInfo.phone_number.join(', ')}</p>
        <p>${this.businessInfo.slogan}</p>
      </div>
      
      ${!this.customerInfo.customer? html``: html`
          <div class="customer-info">
            ${this.customerInfo.customer.name && this.orderData.order_type === 'delivery' ? html`
              <h2>Deliver To:</h2>
              <p>${this.customerInfo.customer.name}</p>
              <p>${this.customerInfo.phone_address.street}, ${this.customer_info.phone_address.city}, ${this.customer_info.phone_address.state} ${this.customer_info.phone_address.zip}</p>
              <p>${this.customerInfo.phone_address.phone}</p>
            ` : html`
              <h2>Pick Up For:</h2>
              <p>${this.customerInfo.customer.name}</p>
              <p>${this.customerInfo.phone_address.phone}</p>
            `}
          </div>
      `}
      
      <div class="order-items">
        ${this.orderData.order_items?this.orderData.order_items.map(item => html`
          <div>
          <p><strong>${item.number} <span>&nbsp;</span>
          <span class="item-name">
          ${item.order_item.item.map((sItem, index) => html`
            <span>${index === 0 ? sItem.name.en : `[${sItem.name.en}]`}</span>
          `)}
          </span>

          <span class="item-price">$${item.price}</span></strong></p>

            ${item.sub_items.map(subItem => html`
            <p class="sub-item">${subItem.name.en} - $${subItem.price}</p>
            `)}
          </div>
        `): html``}
      </div>

      <div class="totals">
        <p class="right-align">Total Items: ${this.orderData.total_item}</p>  
        <p class="right-align">Subtotal: $${subtotal.toFixed(2)}</p>
        <p class="right-align">Tax (${this.orderData.tax_rate}%): $${taxAmount.toFixed(2)}</p>
        ${this.orderData.discount_info ? html`<p class="right-align">Discount Amount: $${this.orderData.discount_info.amount}</p>` : html``}
        <p class="right-align">Total: $${totalAmount.toFixed(2)}</p>        
      </div>
  `;
  }
} 

customElements.define('order-summary', OrderSummary);