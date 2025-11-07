import { LitElement, html, css } from 'lit';

class HistoryOrderElement extends LitElement {
  static get styles() {
    return css`
    :host {
      display: block;
      padding: 16px;
      border: 1px solid gray;
      margin-bottom: 10px;
    }

    .card-content {
        display: flex;
        flex-direction: column;
        align-items: left;
      }
   `;
 }

 static get properties() {
    return {
      order: { type: Object }
    };
  }

  constructor() {
    super();
    this.order = {
        server_name: "John Smith",
        total_item: 3,
        unique_id: "1677600408582",
        discount_info: {},
        order_tracing_status: "RECEIVED",
        other_charge: {
            paid_out: false,
            amount: 0,
            other_charge_type: "PERCENT",
            name: "Charge",
            percent: 0
        },
        order_time: 1677600408582,
        table_name: "A1",
        tax_rate: "8.25",
        order_status: "SAVED",
        update_time: 1677819857706,
        driver: "",
        number_of_customer: 2,
        payment: {},
        customer_info: {},
        order_id: {
            number: 2,
            prefix: "",
            suffix: ""
        },
        order_type: "DINE_IN",
        business_id: "Lucky001",
        business_info: {},
        order_items: [
        ]
      };
  }

  // toggle order details
  toggleDetails() {
    this.shadowRoot.getElementById('orderDetails').classList.toggle('visible');
  }

  getDateTime(timestamp){
    console.log("timestamp==>" + timestamp);
    let timestampNumber = Number(timestamp); // Convert string to number
    let date = new Date(timestampNumber);
    console.log(" date==>" + date.toLocaleDateString());
    return date.toLocaleDateString();
  }

  render() {

    console.log("Order data in render of history-order-element", this.order);

    return html`
      <div class="card-content" @click=${this.toggleDetails}>
        <div>Date: ${this.getDateTime(this.order.order_time)}</div>
        <div>From: ${this.order.business_info.name}</div>
        <div>Type: ${this.order.order_type}</div>
        <div>Total Amount: ${this.order.total}</div>
        <div>Payment: ${this.order.payment_type}</div>

        <div id="orderDetails" style="display: none;">
          <div>Order details: ${JSON.stringify(this.order)}</div>
        </div>
      </div>
    `;
  }
}

customElements.define('history-order-element', HistoryOrderElement);
