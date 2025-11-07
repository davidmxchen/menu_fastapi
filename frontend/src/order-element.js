// Import LitElement and html from the lit package
import { LitElement, html, css } from 'lit';
import './order-items-element.js';
import './customer-element.js';

// Define the custom element
export class OrderElement extends LitElement {
    static get properties() {
        return {
          order: { type: Object },
          orderItems: { type: Array},
          category: { type: Object },
          businessInfo: { type: Object},
          hasDiscount: { type: Boolean },
          discountAppliedAmount: { type: Number },
        };
    }    
      
    constructor() {
        super();
        this.category = {};
        this.businessInfo = {};
        this.orderItems = [];
        this.hasDiscount = false;
        this.discountAppliedAmount = 0.00;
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
          this.isCouponExpired = true;
      }
    

  static get styles() {
    return css`
      :host {
        display: block;
        padding: 16px;
        background-color: light-grey;
        border: 1px solid grey; 
        min-width: 300px;
        max-width: 360px;
      }
      h2 {
        font-size: 24px;
        margin-bottom: 16px;
      }

      #proceed {
          --mdc-theme-primary : black;
          padding: 8px;
          width: 180px;
          font-size: 18px;
          border: 1px solid gray;
          border-radius: 4px;
          background-color: pink;
      }

      #coupon {
        --mdc-theme-primary : black;
        padding: 8px;
        width: 180px;
        font-size: 18px;
        border: 1px solid gray;
        border-radius: 4px;
        background-color: green;
    }
    `;
  }

  connectedCallback() {
    super.connectedCallback();
    this.addEventListener('remove-order-item', this.handleRemoveOrderItem);
    this.addEventListener('update-order-item', this.handleUpdateOrderItem);
 //   this.addEventListener('update-customer-element', this.handleUpdateCustomerElement);
  }
  
  disconnectedCallback() {
    this.removeEventListener('remove-order-item', this.handleRemoveOrderItem);
    this.removeEventListener('update-order-item', this.handleUpdateOrderItem);
  //  this.removeEventListener('update-customer-element', this.handleUpdateCustomerElement);
    super.disconnectedCallback();
  }

  handleRemoveOrderItem(event) {
    console.log("received event: remove-order-item", event.detail.delete);
    console.log("current orderItems: " , this.orderItems);
    // Remove the order item from the list
    this.orderItems = this.orderItems.filter(
      (orderItem) => orderItem.order_time_stamp !== event.detail.delete.order_time_stamp
    );
  
    console.log("Updated orderItems:", this.orderItems);
  }

  handleUpdateOrderItem(event) {
    console.log("received event: update-order-item", event.detail);
    const updatedOrderItem = event.detail;
    this.orderItems = this.orderItems.map((item) =>
      item.order_time_stamp === updatedOrderItem.order_time_stamp
        ? updatedOrderItem
        : item
    );
    console.log("Updated orderItems:", this.orderItems);
  }

/*
  handleUpdateCustomerElement(event) {
    console.log("Received update-customer-element", event.detail);
    const customerData = event.detail;
    this.addCustomerInfo(customerData);
  }
 */ 

  // Update function that triggers when orderItems changes
  updated(changedProperties) {
   // this.recalculateValues();
    //console.log("updated calling");
  }

  getSimpleBusinessInfo() {
    const businessInfo = this.businessInfo;
    const simpleBusinessInfo = {};
    simpleBusinessInfo.name = businessInfo.name;
    simpleBusinessInfo.business_id = businessInfo.business_id;
    simpleBusinessInfo.address = businessInfo.address;
    simpleBusinessInfo.phone_number = businessInfo.phone_number;
    simpleBusinessInfo.slogan = businessInfo.slogan;
    simpleBusinessInfo.food_type = businessInfo.food_type;
    return simpleBusinessInfo;
  }

  // add customerInfo to order
  addCustomerInfo(customerData){
    console.log("received customer info: ", customerData);
    const customerInfo = {};

    const cardInfo = {};
    cardInfo.card_name = customerData.card_name;
    cardInfo.card_number = customerData.card_number;
    cardInfo.exp_date = customerData.exp_date;
    customerInfo.credit_card_info = cardInfo;

    const address = {};
    //pAddress.phone = customerData.phone;
    address.street = customerData.street;
    address.city = customerData.city;
    address.state = customerData.state;
    address.zip = customerData.zip;

    customerInfo.phone = customerData.phone;
    customerInfo.address = address;
    customerInfo.name = customerData.name;

    this.order.customer_info = customerInfo;
    this.order.order_type = customerData.order_type;
    this.order.payment_type = customerData.payment_type;

    // add code here if the premise don't take card payment for online order
    // a third party payment is required to take card payment....


    // add order detail to this.order 
    this.order.order_items = this.orderItems;
    this.order.total_item = this.totalItem;
    this.order.order_time = new Date().getTime();
    this.order.unique_id = new Date().getTime() + ''; // make it String

    this.order.business_info = this.getSimpleBusinessInfo();
    this.order.total = this.total;
    console.log('Order data in json:', JSON.stringify(this.order));

    // Dispatch a custom event with the order data, this event will be received in ordering html 
    // and foward to summary.html before send to server.
    // Check if discount should be applied
    let applyDiscnt = false;
    if(this.discount > 0.10){
      applyDiscnt = true;
    }else {
      delete this.order.discount_info;
    }
    const event = new CustomEvent('send-order', {
      detail: {
        order: this.order,
        applyDiscount: applyDiscnt,
      },
      bubbles: true,
      composed: true
    });

    this.dispatchEvent(event);
  }

  isBusinessOpenNow(){
    // Check if businessInfo and business_hour exist before trying to use them
      if (!this.businessInfo || !this.businessInfo.business_hour) {
        console.log("Business hours not available", this.businessInfo);
        return false; // Can't be open if we don't have business hours
      }
      
      const businessHours = this.businessInfo.business_hour;
      const currentDateTime = new Date();
      const currentDay = currentDateTime.toLocaleString('en-US', { weekday: 'long' });
      const currentTime = currentDateTime.toLocaleTimeString('en-US', { hour12: true });
    
      const businessHourForToday = businessHours[currentDay];
      console.log("busHour of today", businessHourForToday);
      if (!businessHourForToday) {
        return false;
      }
    
      const timeSlots = Array.isArray(businessHourForToday) ? businessHourForToday : [businessHourForToday];
    
      for (const timeSlot of timeSlots) {
        const openTime = new Date(currentDateTime.toLocaleDateString() + ' ' + timeSlot.open);
        const closeTime = new Date(currentDateTime.toLocaleDateString() + ' ' + timeSlot.close);
    
        if (currentDateTime >= openTime && currentDateTime <= closeTime) {
          return true;
        }
      }
    
      return false;
  }

  formatAMPM(date) {
    let hours = date.getHours();
    let minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12;
    hours = hours ? hours : 12; // the hour '0' should be '12'
    minutes = minutes < 10 ? '0' + minutes : minutes;
    const strTime = hours + ':' + minutes + ' ' + ampm;
    return strTime;
  }


  // Add a new orderItem to the orderItems property
  addOrderItem(item) {
    console.log('In order-element, Data received from somewhere:', item);
    if(!this.isAvailableNow()) {     
      // order is not available now
      const popup = this.shadowRoot.querySelector('popup-element');                
      popup.message = "This Item is NOT AVAILABLE NOW, Check available time!";                
      popup.openPopup();
      return;
    }

    const orderItem = {}; // this is actually equivelent to TableOrderItem
    orderItem.order_time = this.formatAMPM(new Date());
    orderItem.order_time_stamp = new Date().getTime();
    orderItem.number = 1;

    orderItem.order_item = {};
    orderItem.order_item.send_to = item.send_to;
    orderItem.order_item.item_category = item.parentCategory;
    orderItem.order_item.item = [];
    orderItem.price = "0.00";

    let totalPrice = 0;
    const aItem = {};
    aItem.name = item.name;
    if(item.price && item.price !== ''){
      aItem.price = item.price;
      totalPrice += parseFloat(item.price);
    }
    orderItem.order_item.item.push(aItem);

    if(item.selection){  // selection is Object
      orderItem.order_item.item.push(item.selection);
      // add price of selection
      if(item.selection.price && item.selection.price !== ''){
        totalPrice += parseFloat(item.selection.price);
      }

      if(item.selection.sub_item){
        orderItem.order_item.item.push(item.selection.sub_item);
        // add price of selection
        if(item.selection.sub_item.price && item.selection.sub_item.price !== ''){
          totalPrice += parseFloat(item.selection.sub_item.price);
        }
      }
    }
    orderItem.sub_items = [];
    if(item.choice && item.choice.length > 0){ // choice is an Array
      //orderItem.sub_items = item.choice;
      item.choice.forEach((sItem) => {
        orderItem.sub_items.push(sItem);
        if(sItem.price && sItem.price !== ''){
          totalPrice += parseFloat(sItem.price);
        }
      });
      // if(item.choice.price && item.choice.price !== ''){
      //   totalPrice += parseFloat(item.total.price);
      // }
    }

    if(item.modSelection && item.modSelection.length > 0) {
      item.modSelection.forEach((sItem) => {
        orderItem.sub_items.push(sItem);
        if(sItem.price && sItem.price !== ''){
          totalPrice += parseFloat(sItem.price);
        }
      });
    }

    if(item.catModSelection && item.catModSelection.length > 0) {
      item.catModSelection.forEach((sItem) => {
        orderItem.sub_items.push(sItem);
        if(sItem.price && sItem.price !== ''){
          totalPrice += parseFloat(sItem.price);
        }
      });
    }


    // add cat selections
    if(item.catSelected && item.catSelected.length >0){      

      item.catSelected.forEach((sItem) => {
        orderItem.sub_items.push(sItem);
        if(sItem.price && sItem.price !== ''){
          totalPrice += parseFloat(sItem.price);
        }
      });
    }
    orderItem.price = totalPrice;

    // attach a timerRef
    orderItem.timerRef = this.getAvailableHour(); 
    
    this.orderItems = [...this.orderItems, orderItem];
    console.log('Transfer to orderItem==>', this.orderItems);
   // this.order.order_items = [...this.order.order_items, orderItem];
  }

  // Add this method to your OrderElement class, will call before render()
  // This will ensure values recalculate before rendering.
  willUpdate(changedProperties) {
    console.log("Checking order in order-element: ", this.order);
    this.validateCoupon();
    this.order.order_items = this.orderItems;
    this.recalculateValues();
  }
 
  proceedOrder() { 
    // check if the business is open now.
    if( !this.isBusinessOpenNow() ) {
      const copy = [];
      this.orderItems.forEach(item => {
        copy.push(item);
      }) 
      if(copy.length > 0){
        this.orderItems = this.orderItems.filter(item => !copy.includes(item));
      }
/*      
      const popup = this.shadowRoot.querySelector('popup-element');                
      popup.message = "The business is NOT OPEN now, your order items are all removed";                
      popup.openPopup();
*/

      const event = new CustomEvent('show-popup', {
        detail: {
          message: "The business is NOT OPEN now, your order items are all removed",
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);

      return;
    }

    // check if each orderItem is valid
    let removeItem = [];
    this.orderItems.forEach( oItem => {
      if(!this.acceptableNow(oItem.timerRef)) {
        removeItem.push(oItem);
      }
    });

    if(removeItem.length > 0){
      this.orderItems = this.orderItems.filter(item => !removeItem.includes(item));
     /* 
      const popup = this.shadowRoot.querySelector('popup-element');                
      popup.message = "Some Items are removed from your Order, Check available time!";                
      popup.openPopup();
      console.log(" removed invalid order, ", this.orderItems);
      */

      const event = new CustomEvent('show-popup', {
        detail: {
          message: "Some Items are removed from your Order, Check available time!",
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);

      return;
    }

    if(this.orderItems.length < 1) {
      /*
        const popup = this.shadowRoot.querySelector('popup-element');                
        popup.message = "You have not added any order items";                
        popup.openPopup();
      */
      const event = new CustomEvent('show-popup', {
        detail: {
          message: "You have not added any order items",
        },
        bubbles: true,
        composed: true
      });
      this.dispatchEvent(event);
      return;
    }
 /*  
    // show customer element to get customer info
    const popup = this.shadowRoot.querySelector('customer-element');
    console.log("Found popup", popup);
    popup.openPopup();
*/

    this.order.total = this.total;
    const event = new CustomEvent('customer-element', {
      detail: {
        order: this.order,
      },
      bubbles: true,
      composed: true
    });
    this.dispatchEvent(event);

  }  

  validateCoupon(){
    const coupon = this.order.coupon?this.order.coupon:{};
    console.log("coupon in order element", coupon);
    if(coupon.expiration_date && this.isValidDate(coupon.expiration_date)){
      this.isCouponExpired = false;
    } else {
      this.isCouponExpired = true;
    }
  }

    // check if the coupon date is valid for date in the format of "yyyy-mm-dd"
  // if the current date is after the coupon date, coupon is not valid
  isValidDate(dateString) {
    // Parse the date string into a Date object
    const date = new Date(dateString);
    const now = new Date();
    return now < date;
  }

  applyCoupon(){   
    // applyCount event will be sent to ordering-main-element, which will show coupon-element as pop-up
    this.order.total = this.total;
    const event = new CustomEvent('coupon-element', {
      detail: {
        order: this.order,
      },
      bubbles: true,
      composed: true
    });
    this.dispatchEvent(event);
  }

  // After validation of coupon code user entered, the coupon-element will send event to ordering-main-element
  // which will call this order-element to applyDiscount with discount info
  applyDiscount(data){
    console.log("received data for discount", data);
    const disInfo = data.discountInfo;
    const appAmount = data.applicableAmount;
    const appliedOrderAmt = data.appliedTotalAmount;
    console.log("called to apply coupon code", disInfo, appAmount, appliedOrderAmt);

    let disAmt = 0.00;
    // calculate by percentage of applicable amount
    if(disInfo.charge_type === 'PERCENT' || disInfo.charge_type === 'percent'){ 
      disAmt = parseFloat((parseFloat(disInfo.percent) * parseFloat(appAmount) / 100).toFixed(2));
    } else {
      disAmt = parseFloat(disInfo.amount);
    }
    // transfer disInfo to percent
    disInfo.charge_type = 'AMOUNT';
    disInfo.amount = disAmt;
    disInfo.appliedOrderAmt = appliedOrderAmt;
    this.order.discount_info = disInfo;

    this.discountAppliedAmount = parseFloat(appliedOrderAmt).toFixed(2);
    this.hasDiscount = true;

    this.recalculateValues();
  }

  // The total vales of order should be recalculated whenever there is a change
  recalculateValues() {
    let newSubTotal = 0;
    this.totalItem = 0;
    this.subTotal = 0;
    this.taxAmount = 0;
    this.total = 0;
    this.discount = 0;
    
    if(this.orderItems.length === 0) {
      return;
    }
    this.orderItems.forEach((item) => {
      newSubTotal += parseFloat(item.price);
      this.totalItem += item.number;
    });

    this.subTotal = parseFloat(newSubTotal.toFixed(2));
    this.taxAmount = parseFloat((newSubTotal * parseFloat(this.order.tax_rate) / 100).toFixed(2));
    this.total = parseFloat((newSubTotal + this.taxAmount).toFixed(2));

    // apply discount if have varified code and order amount
    if(this.order.discount_info){
      console.log("discount info: ", this.order.discount_info);
      if(this.order.discount_info.amount){
        this.discount = parseFloat(this.order.discount_info.amount);
      }

      if(this.order.discount_info.appliedOrderAmt){
        const appAmt = parseFloat(parseFloat(this.order.discount_info.appliedOrderAmt).toFixed(2)); 
        
        if(appAmt > this.total){
          // user has removed part of order item, will make the coupon invalid
          this.discount = 0.00;
        }
        console.log("debugging discount prev-order-amount currrent-total-without-discount =>", this.discount, appAmt, this.total);
        // if use add more item, discount amount remain unchanged until user re-apply discount
        this.total = parseFloat((newSubTotal + this.taxAmount - this.discount).toFixed(2));        
      }
    }

    if(this.total < this.discountAppliedAmount) {
      // removed item after applied coupon
      //this.hasDiscount = false;
      
    }
  }


  // Render the specified properties
  render() {
    return html` 
      <h2>Order Details</h2>
      <div>
        <p>Total Items: ${this.totalItem}</p>
        <p>Sub Total: $${this.subTotal}</p>
        ${this.hasDiscount ? html`<p>Discount Amount: $${this.discount}</p>` : html``}
        <p>Tax Amount: $${this.taxAmount}</p>
        <p>Total Amount: $${this.total}</p>
        <order-items-element .orderItems=${this.orderItems}></order-items-element>
      </div>
        
        <popup-element id="myPopup" message="This is a custom popup!">
          <h3>Warning:</h3>
        </popup-element>
        ${!this.isCouponExpired ? html`
            <div>
              <button id="coupon" @click="${this.applyCoupon}">Apply Coupon</button>
            </div> 
          ` : html``}

        <div>
          <button id="proceed" @click="${this.proceedOrder}">Proceed Order</button>
        </div>
    `;
  }

  // get business hour for the day such as '11:00am - 3:00pm'
  getAvailableHour() {
    const controlAttribute = this.category.control_attribute;
    if(controlAttribute){
      this.availableHours = controlAttribute.available_hour;
      if(this.availableHours){

        const currentTime = new Date();
        const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const currentDay = daysOfWeek[currentTime.getDay()];
        if (this.availableHours[currentDay]) {
            const currentDate = new Date();
            const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
            const currentDay = daysOfWeek[currentDate.getDay()];  
            return this.availableHours[currentDay];
        }
      }
    }
  
    return {};
  }  

  // Check if current time is on the business hour, that is between from and to.
  isAvailableNow() {
    const controlAttribute = this.category.control_attribute;
    if(controlAttribute){
      this.availableHours = controlAttribute.available_hour;
      if(this.availableHours){

        const currentTime = new Date();
        const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const currentDay = daysOfWeek[currentTime.getDay()];

        if (this.availableHours[currentDay]) {
          const fromTime = new Date(currentTime);
          const [fromHour, fromMinute] = this.availableHours[currentDay].from.split(/[:\s]+/).map(Number);
          fromTime.setHours(fromHour + (this.availableHours[currentDay].from.includes('PM') && fromHour !== 12 ? 12 : 0), fromMinute, 0);

          const toTime = new Date(currentTime);
          const [toHour, toMinute] = this.availableHours[currentDay].to.split(/[:\s]+/).map(Number);
          toTime.setHours(toHour + (this.availableHours[currentDay].to.includes('PM') && toHour !== 12 ? 12 : 0), toMinute, 0);
      
          return currentTime >= fromTime && currentTime <= toTime;
        }
      } else { // no available hour is ok
        return true;
      }
    } else { // no control is ok
      return true;
    }
  }

  acceptableNow(availableHour){ // which is this.availableHours[currentDay]. eg {"from": "11:00am", "to": "3:00pm"}
    if(availableHour.from && availableHour.to){
      const currentTime = new Date();   

      if (availableHour) {
        const fromTime = new Date(currentTime);
        const [fromHour, fromMinute] = availableHour.from.split(/[:\s]+/).map(Number);
        fromTime.setHours(fromHour + (availableHour.from.includes('PM') && fromHour !== 12 ? 12 : 0), fromMinute, 0);

        const toTime = new Date(currentTime);
        const [toHour, toMinute] = availableHour.to.split(/[:\s]+/).map(Number);
        toTime.setHours(toHour + (availableHour.to.includes('PM') && toHour !== 12 ? 12 : 0), toMinute, 0);
    
        return currentTime >= fromTime && currentTime <= toTime;
      }
    } else { // no available hour is ok
      return true;
    }
  }

}

customElements.define('order-element', OrderElement);
