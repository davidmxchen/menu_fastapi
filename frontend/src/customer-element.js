import { LitElement, html, css } from 'lit';

class CustomerElement extends LitElement {
  static get properties() {
    return {
      order: { type: Object },
      orderType: { type: String },
      customerName: { type: String },
      phoneNumber: { type: String },
      streetAddress: { type: String },
      aptSuiteNumber: { type: String },
      city: { type: String },
      state: { type: String },
      zip: { type: String },

      paymentType: { type: String},
      cardName: { type: String},
      cardNumber: { type: String },
      expDate: { type: String},
      minAmt: { type: String },

      open: { type: Boolean },
    };
  }

  constructor() {
    super();
    this.order = {
      total: 20,
    }
    this.orderType = 'online_pick_up';
    this.customerName = '';
    this.phoneNumber = '';
    this.streetAddress = '';
    this.aptSuiteNumber = '';
    this.city = '';
    this.state = '';
    this.zip = '';

    this.paymentType = 'charge';
    this.cardName = '';
    this.cardNumber = '';
    this.expDate = '';
    this.minAmt = 30;

    this.open = false;
  }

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
    `;
  }

  setOrder(order){
    console.log("==>receive order for customer info", order);
    this.order = order;
    this.minAmt = this.order.business_info.delivery_minimum_amount;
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

  submitOrderClick () {
    const isValid = this.validate();

    if (isValid) {    
      let street = this.streetAddress;
      if(this.aptSuiteNumber !== ''){
          street += ", " + this.aptSuiteNumber;
      }
      const phone = this.phoneNumber.replace(/\D+/g, '');
      const pnumber = phone.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');

      const exp_date = this.expDate;
       console.log("exp date==>" + this.expDate);
      const customerData = {
        order_type: this.orderType,
        name: this.customerName,
        phone: pnumber,
        street: street,
        city: this.city,
        state: this.state,
        zip: this.zip,
        payment_type: this.paymentType,
        card_name: this.cardName,
        card_number: this.cardNumber,
        exp_date: exp_date,
      };

      console.log('Order data:', JSON.stringify(customerData));
      // Use the orderData JSON to send it to your server or perform other actions
      // Dispatch a custom event with the data
      
      this.dispatchEvent(new CustomEvent('update-customer-element', {
        detail: customerData,
        bubbles: true, // Enable event to bubble up through the DOM
        composed: true, // Enable event to cross shadow DOM boundaries
      }));

      this.closePopup();
      
    }
    
  }

   validateCardExpiryDate(expiry) {
    const currentYear = new Date().getFullYear() % 100; // Get the current year's last two digits
    const currentMonth = new Date().getMonth() + 1; // Get the current month (0-11, so we add 1)
  
    // Match only digits and optional slash, allowing formats like 10/25, 1025, or 02/25
    const regex = /^(\d{2})\/?(\d{2})$/;
    const match = expiry.match(regex);
  
    if (match) {
      const month = parseInt(match[1], 10);
      const year = parseInt(match[2], 10);
  
      // Check if the month is valid (1-12) and if the date is in the future
      if (month >= 1 && month <= 12) {
        if (year > currentYear || (year === currentYear && month > currentMonth)) {
          return true;
        }
      }
    }
  
    return false;
  }
  

  validate() {
   
    if(this.orderType === 'online_delivery' || this.orderType === 'delivery'){
      // check if enough amount for delivery
      const total = Number(this.order.total);
      const minTotal = Number(this.order.business_info.delivery_minimum_amount);
      if(total < minTotal){
        alert("Your order total amount is less than the minimum delivery amount: $" + minTotal);
        return false;
      }      
    } 

    const phoneNumberRegex = /^(?:\d{3}-\d{3}-\d{4}|\d{10}|\(\d{3}\) \d{3}-\d{4}|\d{3} \d{3} \d{4})$/;
    const cardReg = /^(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12}|(?:2131|1800|35\d{3})\d{11})$/
    
    if (!this.customerName) {
     // alert('Please provide a valid name.');
      const event = new CustomEvent('show-popup', {
        detail: {
          message: "Please provide a valid name.",
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
      return false;
    }

    const pInput = this.phoneNumber.replace(/\D+/g, '');
    if(!(pInput.length === 10 || pInput.length == 7)){
      const event = new CustomEvent('show-popup', {
        detail: {
          message: "Please provide a valid 10 digits phone number.",
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
      return false;
    }


    if (this.orderType === 'online_delivery' && (!this.streetAddress || !this.city)) {
  
      const event = new CustomEvent('show-popup', {
        detail: {
          message: "Please provide a valid street address and city.",
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
      return false;
    }

    if (this.paymentType === 'charge' && (!this.cardName)) {
        const event = new CustomEvent('show-popup', {
          detail: {
            message: "Please provide a valid Payment Info, Name, Number and Expiration Date.",
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
    }

    if(this.paymentType === 'charge' && !cardReg.test(this.cardNumber.replace(/-|\s+/g, ''))) {
     
      const event = new CustomEvent('show-popup', {
        detail: {
          message: "Please provide a valid card number.",
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
      return false
    }

    if (this.paymentType === 'charge' && !(this.validateCardExpiryDate(this.expDate))) {

        const event = new CustomEvent('show-popup', {
          detail: {
            message: "Please provide a valid Expiration Date.",
          },
          bubbles: true,
          composed: true
        });
        this.dispatchEvent(event);
        return false;
    }

    return true;
  }

  render() {
    return html`
    <div class="overlay" @click="${this.cancelClick}"></div>

    <div class="popup">
      <div class="container">
        <h3>Your Total Order Amount: ${this.order.total}</h3>
        <h2>Please Provide Your Information:</h2>
  
        <div class="selection-item">
            <div>
              <label>
                <input
                    type="radio"
                    name="orderType"
                    .checked="${this.orderType === 'online_pick_up'}"
                    @change="${() => (this.orderType = 'online_pick_up')}"
                />
                Pick-up
              </label>
            </div>

            <div>
                <label>
                    <input
                        type="radio"
                        name="orderType"
                        .checked="${this.orderType === 'online_delivery'}"
                        @change="${() => (this.orderType = 'online_delivery')}"
                    />
                    Delivery (Min. $${this.minAmt})
                </label>
            </div>
        </div>
  
        <label>
          Your Name:
          <input class="section" type="text" .value="${this.customerName}" @input="${(e) => (this.customerName = e.target.value)}" />
        </label>
  
        ${this.orderType === 'online_pick_up'
          ? html`
          <label>
                Phone Number:
                <input class="section" type="tel" .value="${this.phoneNumber}" @input="${(e) => (this.phoneNumber = e.target.value)}" />               
          </label>
            `
          : html`
              <label>
                Phone Number:
                <input class="section" type="tel" .value="${this.phoneNumber}" @input="${(e) => (this.phoneNumber = e.target.value)}" />               
                </label>
              <label>
                Street Address:
                <input class="section" type="text" .value="${this.streetAddress}" @input="${(e) => (this.streetAddress = e.target.value)}" />
              </label>
              <label>
                Apt/Suite#:
                <input class="section" type="text" .value="${this.aptSuiteNumber}" @input="${(e) => (this.aptSuiteNumber = e.target.value)}" />
              </label>
              <label>
                City:
                <input class="section" type="text" .value="${this.city}" @input="${(e) => (this.city = e.target.value)}" />
              </label>
              <label>
                State:
                <input class="section" type="text" .value="${this.state}" @input="${(e) => (this.state = e.target.value)}" />
              </label>
              <label>
                Zip:
                <input class="section" type="text" .value="${this.zip}" @input="${(e) => (this.zip = e.target.value)}" />
              </label>
            `}
        
      </div>

      
      <div class="container">
        <h2>Choose Payment Type</h2>
        <div class="selection-item">
            <div>
                <label>
                <input
                    type="radio"
                    name="paymentType"
                    .checked="${this.paymentType === 'cash'}"
                    @change="${() => (this.paymentType = 'cash')}"
                />
                Cash
                </label>
            </div>

            <div>
                <label>
                    <input
                        type="radio"
                        name="paymentType"
                        .checked="${this.paymentType === 'charge'}"
                        @change="${() => (this.paymentType = 'charge')}"
                    />
                    Charge
                </label>
            </div>
        </div>

        <div>
            ${this.paymentType === 'charge'
                ? html`
                    <label>
                        Acc# Name:
                        <input class="section" type="tel" .value="${this.cardName}" @input="${(e) => (this.cardName = e.target.value)}" />               
                    </label>
                    <label>
                        Card Number:
                        <input class="section" type="tel" .value="${this.cardNumber}" @input="${(e) => (this.cardNumber = e.target.value)}" />               
                    </label>
                    <label>
                        Expiration Date:
                        <input class="section" type="tel" .value="${this.expDate}" @input="${(e) => (this.expDate = e.target.value)}" />               
                    </label>
                `
                : html``
            }
        </div>
        <label>
          <button @click="${this.submitOrderClick}">Submit</button>
          <button class="cancel" @click="${this.cancelClick}">Cancel</button>
        </label>
      </div>
    </div>
    `;
  }
} 

customElements.define('customer-element', CustomerElement);