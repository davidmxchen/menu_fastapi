import { LitElement, html, css } from 'lit';
import './menu-category.js';
import './item-list-element.js';
import './order-element.js'
import './app-bar.js';
import './control-attribute.js';
import './customer-element.js';
import './coupon-element.js';

class OrderingMainElement extends LitElement {
  static get properties() {
    return {
      businessInfo: { type: Object },
      categories: { type: Object},
      coupon: { type: Object },
      order: { type: Object },
      menuLanguage: { type: Array },

      defaultLang: { type: Object },
      secondLang: { type: Object },
      displayName: { type: String },

      selectedCategory: { type: Object },
      isGroupCategory: { type: Boolean },
      language: { type: String},
    };
  }

  constructor() {
    super();
    this.businessInfo = {};
    this.categories = {};
    this.coupon = {};
    this.order = {};
    this.menuLanguage = [];
    this.defaultLang = {"display_language":"English", "name":"en", "locale":"en"};
    this.secondLang = {};
    this.displayName = "English";

    this.selectedCategory = {};
    this.isGroupCategory = false;
    this.language = 'en';
    this.isLeftDrawerAlwaysVisible = this.isLeftDrawerAlwaysVisible.bind(this);
    this.isRightDrawerAlwaysVisible = this.isRightDrawerAlwaysVisible.bind(this);
    this.updateDrawerVisibility = this.updateDrawerVisibility.bind(this);
    this.controlAttribute = {};
  }

  static get styles() {
    return css`
      :host {
        display: block;
        width: 100%;
      }

      
      /* fallback */
      @font-face {
        font-family: 'Material Icons';
        font-style: normal;
        font-weight: 400;
        src: url(https://fonts.gstatic.com/s/materialicons/v140/flUhRq6tzZclQEJ-Vdg-IuiaDsNc.woff2) format('woff2');
      }

      .material-icons {
        font-family: 'Material Icons';
        font-weight: normal;
        font-style: normal;
        font-size: 24px;
        line-height: 1;
        letter-spacing: normal;
        text-transform: none;
        display: inline-block;
        white-space: nowrap;
        word-wrap: normal;
        direction: ltr;
        -webkit-font-feature-settings: 'liga';
        -webkit-font-smoothing: antialiased;
      }

      .app-bar {
        background-color: #6200ee;
        color: white;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 16px;
        width: 100%;
        height: 72px;
        position: fixed;
        top: 0;
        left: 0;
        transition: top 0.3s;
        box-sizing: border-box; /* Add this line */
    }

    .app-bar .material-icons {
        font-size: 24px;
    }
      
    .main {
        display: flex;
        justify-content: center; 
    }

    .content {
      background-color: lightgreen;
      flex-grow: 1;
      margin-top: 56px;
      padding: 20px;
      min-width: 600px;
      max-width: 800px;
      box-sizing: border-box;
      margin-left: auto;
      margin-right: auto;
    }
    
    .sub-title {
      background-color: pink;
      font-size: 24px;
      padding: 12px;
      font-weight: 600;
    }

    .sub-title-small {
      background-color: pink;
      font-size: 18px;
      padding: 4px;
      font-weight: 400;
    }

    .control {
      display: block;
    }

    .drawer-left {
        position: fixed;
        top: 0;
        width: 240px;
        max-width: calc(2/3 * 100%);
        height: 100%;
        background-color: white;
        overflow-y: auto;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        transition: transform 0.3s;
        padding: 20px;
    }

    .drawer-right {
        position: fixed;
        top: 0;
        width: 360px;
        max-width: calc(2/3 * 100%);
        height: 100%;
        background-color: white;
        overflow-y: auto;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        transition: transform 0.3s;
        padding: 20px;
    }

    .drawer-left {
        left: 0;
        transform: translateX(-100%);
    }

    .drawer-right {
        right: 0;
        transform: translateX(100%);
    }

    .drawer-left.open,
    .drawer-right.open {
        transform: none;
    }

    .drawer-left.always-visible {
        left: 0;
        transform: none;
    }

    .drawer-right.always-visible {
        right: 0;
        transform: none;
    }

    .language {
      position: relative;
      display: inline-block;
      padding: 12px 24px;
      background-color: pink;
      color: #ffe;
      border-radius: 4px;
      cursor: pointer;
      user-select: none;
      overflow: hidden;
      display: block;
      max-width: 200px;
      min-height: 30px;
    }

    `;
  }

  connectedCallback() {
    super.connectedCallback();
    // in the middle section, one of the item is selected to be added to the order cart
    this.addEventListener('item-selected', this._onItemSelected);
    // One of the category item on the  left is selected
    this.addEventListener('select-cat-item', this._onSelectCatItem);

    this.addEventListener('customer-element', this.showCustomerElement);
    this.addEventListener('coupon-element', this.showCouponElement);
    this.addEventListener('add-coupon-discount', this.handleCouponDiscount);

    this.addEventListener('update-customer-element', this.handleUpdateCustomerElement);
  }

  disconnectedCallback() {
    this.removeEventListener('item-selected', this._onItemSelected);
    this.removeEventListener('select-cat-item', this._onSelectCatItem);
    this.removeEventListener('customer-element', this.showCustomerElement);
    this.removeEventListener('coupon-element', this.showCouponElement);
    this.removeEventListener('add-coupon-discount', this.handleCouponDiscount);
    this.removeEventListener('update-customer-element', this.handleUpdateCustomerElement);
    super.disconnectedCallback();
  }

  showCustomerElement(event){
    // const customerElement = this.shadowRoot.getElementById('customerData');
    // // add order data to customerElement
    // const order = event.detail.order;
    // customerElement.setOrder(order);
    // customerElement.openPopup();
 
    const orderData = event.detail.order;
    console.log("Processing order and redirecting to new page:", orderData);
    
    // Store order data in sessionStorage for the new page to access
    sessionStorage.setItem('orderData', JSON.stringify(orderData));
    
    // Redirect to the new order page
    window.location.href = '/static/new-order-page.html';
  }
 
  showCouponElement(event){
    const couponElement = this.shadowRoot.getElementById('couponData');
    couponElement.coupon = this.coupon;
    // add order data to customerElement
    const order = event.detail.order;
    couponElement.setOrder(JSON.parse(JSON.stringify(order)));
    couponElement.openPopup();
  }

  handleCouponDiscount(event){
      // call order-element to add coupon discount
      const data = event.detail.data;
      console.log("received event from copon element, data:", event.detail.data);
      const orderElement = this.shadowRoot.querySelector('order-element');
      orderElement.applyDiscount(data);
  }

  handleUpdateCustomerElement(event) {
    console.log("Received update-customer-element", event.detail);
    const customerData = event.detail;
    const orderElement = this.shadowRoot.querySelector('order-element');
    orderElement.addCustomerInfo(customerData);
  }

  resetData(responseData){
      this.businessInfo = responseData.business_info;
      console.log("Business Info", this.businessInfo);
      // get menu languages
      this.menuLanguage = [{"display_language":"English", "name":"en", "locale":"en"}];

      if(this.businessInfo?.menu_language !== undefined){
        this.menuLanguage = this.businessInfo.menu_language;
      }

      console.log("menuLanguage", this.menuLanguage);   
      if(this.menuLanguage.length > 1){
        if(this.menuLanguage[0].name === 'en'){
          this.defaultLang = this.menuLanguage[0]
          this.secondLang = this.menuLanguage[1]; //[{"display_language":"中 文", "name":"zh", "locale":"zh"}]
        }else{
          this.defaultLang = this.menuLanguage[1];
          this.secondLang = this.menuLanguage[0];
        }
        this.displayName = this.secondLang.display_language
      }
      console.log("defaultLang", this.defaultLang);
      console.log("secondLang", this.secondLang)
      // list of menu category
      this.categories = responseData.category;
      // coupon to apply discount
      this.coupon = responseData.coupon;
      // create a new order template with basic info such as business simple info, tax_rate, business_id etc
      const businessId = this.businessInfo.business_id;
      this.order = {
        server_name: "customer",
        total_item: 0,
        unique_id: new Date().getTime() + '', // make it String
        discount_info: {},
        order_tracing_status: "RECEIVED",
        other_charge: {
            paid_out: false,
            amount: 0,
            other_charge_type: "PERCENT",
            name: "Charge",
            percent: 0
        },
        order_time: new Date().getTime(),
        table_name: "",
        tax_rate: this.businessInfo.tax_rate,
        order_status: "NEW",
        update_time: new Date().getTime(),
        driver: "unknown",
        number_of_customer: 2,
        payment: {},
        customer_info: {},
        order_id: {
            number: 2,
            prefix: "",
            suffix: ""
        },
        order_type: "PICK_UP",
        business_id: businessId,
        business_info: this.businessInfo,
        order_items: [
        ],
        coupon: this.coupon
      };
      // select first category 
      this.selectedCategory = this.categories[0];
      this.resetSelection();
  }  

  firstUpdated() {
    console.log("firstUpdate call");
    this.menuIcon = this.shadowRoot.getElementById('menu-icon');
    this.cartIcon = this.shadowRoot.getElementById('cart-icon');
    this.drawerLeft = this.shadowRoot.getElementById('drawer-left');
    this.drawerRight = this.shadowRoot.getElementById('drawer-right');    
    this.content = this.shadowRoot.getElementById('content');

    this.menuIcon.addEventListener('click', () => this.openDrawer(this.drawerLeft));
    this.cartIcon.addEventListener('click', () => this.openDrawer(this.drawerRight));
    this.content.addEventListener('click', this.closeDrawers.bind(this));  

    window.addEventListener('resize', this.updateDrawerVisibility);
    this.updateDrawerVisibility();    
  }

  openDrawer(drawer) {
    drawer.classList.add('open');
  }

  closeDrawers() {
    this.drawerLeft.classList.remove('open');
    this.drawerRight.classList.remove('open');
    
  }

  // Helper functions to check if the drawers should be always visible
  isLeftDrawerAlwaysVisible() {
  //  console.log("Windoe size==> " + window.innerWidth);
    return window.innerWidth > 700;
  }

  isRightDrawerAlwaysVisible() {
  //  console.log("Windoe size==> " + window.innerWidth);
    return window.innerWidth > 900;
  }

  updateDrawerVisibility() {
    if (this.isLeftDrawerAlwaysVisible()) {
      this.drawerLeft.classList.add('always-visible');
      this.drawerLeft.classList.remove('open');
    } else {
      this.drawerLeft.classList.remove('always-visible');
    }

    if (this.isRightDrawerAlwaysVisible()) {
      this.drawerRight.classList.add('always-visible');
      this.drawerRight.classList.remove('open');
    } else {
      this.drawerRight.classList.remove('always-visible');
    }
  }

  // Category on the left section is selected, items of this category is added to the middle section
  // set this.selectedCategory, will rerender item-list-element in the middle section
  _onSelectCatItem(e) {
    const data = e.detail.data;
   // console.log("received select-cat-item event in main-app-element with data:", data);
    // data is whole category data
    if (data.group_category) {
      this.isGroupCategory = true;
      this.selectedCategory = data;
      // group_category contains a list of category
      console.log("GroupCategory has number of category==> ", this.selectedCategory.name);
    } else {
      this.isGroupCategory = false;
      this.selectedCategory = data;
    }
    this.controlAttribute = this.selectedCategory.control_attribute;
  //  console.log("attribute==>", this.controlAttribute);
    this.closeDrawers();
  }

  resetSelection(){
    if(this.categories.length < 1){
      return;
    }
    // data is whole category data
    if (this.selectedCategory.group_category) {
      this.isGroupCategory = true;
      // group_category contains a list of category
      console.log("GroupCategory has number of category==> ", this.selectedCategory.name);
    } else {
      this.isGroupCategory = false;
    }
    this.controlAttribute = this.selectedCategory.control_attribute;
 //   console.log("attribute==>", this.controlAttribute);
    this.closeDrawers();
  }

  // selected item in the middle section is added to cart which is the order-element on the right section
  _onItemSelected(e) {
    const data = e.detail;

    if(!this.isAvailableNow()) {
      // order is not available now
      const popup = this.shadowRoot.querySelector('popup-element');                
      popup.message = "This Item is NOT AVAILABLE NOW, Check available time!";                
      popup.openPopup();
      return;
    }

    console.log("received item-select event in main-app-element, pass to odder element")
    const orderElement = this.shadowRoot.querySelector('order-element');
    orderElement.addOrderItem(JSON.parse(JSON.stringify(data)));
  }

  isAvailableNow() {
    const controlAttribute = this.selectedCategory.control_attribute;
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

  _changeLangClick(e) {
    // toggle language.
    if(this.language === this.defaultLang.name){
      this.language = this.secondLang.name;
      this.displayName = this.defaultLang.display_language;
    } else {
      this.language = this.defaultLang.name;
      this.displayName = this.secondLang.display_language;
    }
  }

  render() {
    return html`
      <div class="app-bar">
        <i class="material-icons" id="menu-icon">menu</i>
        <span><app-bar .category=${this.selectedCategory}></app-bar></span>
        <i class="material-icons" id="cart-icon">shopping_cart</i>
      </div>
      <div class="main">
        <div class="content" id="content">
          ${this.isGroupCategory
            ? this.selectedCategory.group_category.map(
                (category) => html`
                  <div class="sub-title">${category.name[this.language]}</div>
                  <div class="sub-title-small">${category.description[this.language]}</div>
                  <item-list-element .category=${category} .language=${this.language}></item-list-element>
                `
              )
            : html`
                <item-list-element .category=${this.selectedCategory} .language=${this.language}></item-list-element>
              `}
        </div>
      </div>
        <div class="drawer-left" id="drawer-left">
         ${this.menuLanguage.length > 1 ? html`
            <div class="language">
              <mwc-button @click=${this._changeLangClick}>${this.displayName}</mwc-button>          
            </div>
         
         ` : html``}
          
          <menu-category .data=${this.categories} .language=${this.language}></menu-category>
        </div>
        <div class="drawer-right" id="drawer-right">
          <order-element .businessInfo=${this.businessInfo} .order=${this.order} .category=${this.selectedCategory}></order-element>
        </div>

        <!--div class="control">
              <control-attribute .controlAttribute=${this.controlAttribute}></control-attribute>
        </div-->

        <popup-element id="myPopup" message="This is a custom popup!">
          <h3>Warning:</h3>
        </popup-element>

        <customer-element id="customerData"></customer-element>
        <coupon-element id="couponData"></coupon-element>
    `;
  }
  
}

customElements.define('ordering-main-element', OrderingMainElement);