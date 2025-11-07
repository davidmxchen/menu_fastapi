/**
 * Implementation of coupon code for discount
 * {"coupon":{"coupon_code":"FT2102-C","discount_info":{"amount":"0","charge_type":"PERCENT","name":"Discount","percent":"20"},"create_time":1603120926705,"description":"Save up to 20% on all togo order on dinner time","expiration_date":"2023-08-31","enabled":true,"minimum_order_amount":"50","coupon_label":"20% off for togo order over $100","user_uuid":"uuid from device","filter_list":[{"image_url":"","name":{"en":"Soft Drink","short_name":"Soft Drink","zh":"Soft Drink"}}],"used_time":0,"apply_to":["dine_in","togo"],"business_id":"Lucky001"}}
 */

import { LitElement, html, css } from 'lit-element';

class CouponElement extends LitElement {
    static get styles() {
        return css`
        .overlay {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-color: rgba(0, 0, 0, 0.5);
          z-index: 999;
        }
        
        .visible.overlay {
          display: block;
        }
    
    
          .popup {
            display: none;
          }
          .visible.popup {
            display: block;
          }
          .container {
            max-width: 400px;
            min-width: 360px;
            margin: 0 auto;
          }   
          label {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin: 0.5rem 0;
          } 
          .section {
            width: 60%;
            padding: 0.5rem;
            font-size: 18px;
            box-sizing: border-box;
            margin-left: 0.5rem;
            border-radius: 4px;
          }
          .selection-item {
            display: flex;
            flex-direction: row;
            align-items: left;
            font-size: 20px;
            gap: 60px;
            padding: 0.5rem;
          }
          button {
            margin-top: 1rem;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            background-color: #0077cc;
            color: white;
            border: 4px;
            cursor: pointer;
            font-size: 20px;
          }
          .popup {
            display: none;
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background-color: white;
            border: 1px solid #ccc;
            border-radius: 4px;
            z-index: 1000;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            padding: 1rem;
            max-height: 80vh; /* Set a maximum height relative to the viewport height */
            overflow-y: auto; /* Make the content scrollable if it overflows the popup vertically */
            width: 100%; /* Set the width to 100% to occupy the full width of its parent */
            max-width: 400px; /* Set a maximum width for the popup */
          }
    
          button.cancel {
            background-color: #ccc;
          }

          .coupon-form {
                display: flex;
                flex-direction: column;
                width: 300px;
            }

            .code {
                padding: 12px;
                margin-bottom: 10px;
            }
        `;
     
    }
     

  static get properties() {
    return {
      coupon: { type: Object },
      order: { type: Object },

      applicableOrderItems: { type: Array },
      nonApplicableItems: { type: Array},
      applicableTotal: { type: Number },
      nonApplicableTotal: { type: Number },

      inputCouponCode: { type: String },
      couponMinAmt: { type: String },
      isApplied: { type: Boolean },
      isCouponExpired: { type: Boolean },
      isCouponMatched: { type: Boolean},

      discountAmt: { type: Number },
    };
  }

  constructor() {
    super();
    this.coupon = {};
    this.order = {};
    this.couponMinAmt = 0.00;

    this.applicableItems = [];
    this.applicableTotal = 0.00;
    this.nonApplicableItems = [];
    this.nonApplicableTotal = 0.00;
    this.inputCouponCode = '';
    this.isApplied = false;
    this.isCouponExpired = false;
    this.isCouponMatched = true;

    this.discountAmt = 0.00;
  }

  setOrder(order){
    console.log("==>receive order for order-element", order);
    this.isApplied = false;
    this.order = order;
  }

  openPopup() {    
    this.shadowRoot.querySelector('.popup').classList.add('visible');
    this.shadowRoot.querySelector('.overlay').classList.add('visible');
    console.log("customer-element openPopup() calling, classList is: ", this.shadowRoot.querySelector('.popup').classList);
  }
  
  closePopup() {
    this.shadowRoot.querySelector('.popup').classList.remove('visible');
    this.shadowRoot.querySelector('.overlay').classList.remove('visible');
  }

  cancelClick() {
    this.closePopup();
    // Dispatch a custom event to close the popup
    this.dispatchEvent(new CustomEvent('close-popup', {
      bubbles: true,
      composed: true,
    }));
  }

  okClick() {
    this.closePopup();
    if(this.applicableTotal >= this.couponMinAmt) {
      // create a discount-info data object of the order
      const disInfo = JSON.parse(JSON.stringify(this.coupon.discount_info));   
      const data =  {
        discountInfo: disInfo,
        applicableAmount: this.applicableTotal,
        appliedTotalAmount: this.order.total,
      };  
      this.dispatchEvent(new CustomEvent('add-coupon-discount', {
        detail: {data: data},
        bubbles: true,
        composed: true,
      }));
    } 
  }
  
  handleInput(e) {
    this.inputCouponCode = e.target.value;
  }

  // check if the coupon date is valid for date in the format of "yyyy-mm-dd"
  // if the current date is after the coupon date, coupon is not valid
  isValidDate(dateString) {
    // Parse the date string into a Date object
    const date = new Date(dateString);
    const now = new Date();
    return now < date;
  }

  applyCoupon() {
    if(this.isValidDate(this.coupon.expiration_date)){
      this.isCouponExpired = false;
    } else {
      this.isCouponExpired = true;
    }
    this.couponMinAmt = parseFloat(this.coupon.minimum_order_amount);
    if (this.coupon.coupon_code === this.inputCouponCode) {
      this.applicableItems = this.order.order_items.filter(item => !this.coupon.filter_list.some(filter => filter.name.en === item.order_item.item_category.name.en));
      this.nonApplicableItems = this.order.order_items.filter(item => this.coupon.filter_list.some(filter => filter.name.en === item.order_item.item_category.name.en));
      console.log("applicable", this.applicableItems);
      console.log("non-applicable", this.nonApplicableItems);
      this.applicableTotal = this.calculateValues(this.applicableItems);
      this.nonApplicableTotal = this.calculateValues(this.nonApplicableItems);
  
      this.isApplied = true;
      this.isCouponMatched = true;
    } else {
      this.isCouponMatched = false;
    }
  }
  
  calculateValues(orderItems) {    
    let newSubTotal = 0;
    let subTotal = 0;
    let taxAmount = 0;
    let total = 0;
    if(orderItems.length === 0) {
      return total;
    }
    orderItems.forEach((item) => {
      newSubTotal += parseFloat(item.price);
    });
  
    subTotal = newSubTotal.toFixed(2);
    taxAmount = (newSubTotal * parseFloat(this.order.tax_rate) / 100).toFixed(2);
    total = (newSubTotal + parseFloat(taxAmount)).toFixed(2);
  
    return total;
  }
  
  render() {
    return html`
        <div class="overlay" @click="${this.cancelClick}"></div>

        <div class="popup">

            <div class="container">

                <h3>Your Total Order Amount: ${this.order.total}</h3>
                <h2>Please Enter your coupon code:</h2>

                <input class="code" type="text" placeholder="Enter Coupon Code" @input=${this.handleInput} />
                <button @click=${this.applyCoupon}>Apply</button>
                <label>
                    <button class="cancel" @click="${this.cancelClick}">Cancel</button>
                    <button class="ok" @click="${this.okClick}" >OK</button>
                </label>

                <h4>Minimum Order Amount for Coupon is: $${this.coupon ? this.coupon.minimum_order_amount : ''}</h4>
                <h4 style="color: red">***If you add or remove order item(s) after you have applied the coupon discount, 
                you need to apply this coupon again in order to get new discount"</h4>
            </div>

            ${this.isCouponMatched ? html`` : html`<h4 style="color: green;">Coupon Code Not Valid</h4>`}

            ${!this.isCouponExpired ? html`<h4 style="color: green;>This coupon code is expired</h4>` : html`

              ${this.isApplied ? html`
                <h3>Coupon Applied!</h3>
                <p>${this.applicableTotal < this.couponMinAmt ? html`<h4 style="color: red;">Sorry, You're not eligible for coupon discount!<h4>`
                  : html`<h4 style="color: green;">You will get coupon discount for Applicable Items Total.</h4>`}</p>
                <div>
                
                  <h4>Applicable items Total: ${this.applicableTotal}</h4>
                  <ul>
                    ${this.applicableItems.map(item => html`<li>${item.order_item.item_category.name.en} - $${item.price}</li>`)}
                  </ul>
                  <h4>Non-applicable items Total: ${this.nonApplicableTotal}</h4>
                  <ul>
                      <li>Non-applicable category:</li>
                      ${this.nonApplicableItems.map(item => html`<li>${item.order_item.item_category.name.en} - $${item.price}</li>`)}
                  </ul>
                </div>
              ` : ''}

            `}
        </div>
    `;
  }

}

customElements.define('coupon-element', CouponElement);
