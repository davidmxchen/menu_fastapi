import"../node_modules/@lit/reactive-element/reactive-element.js";import{html as e}from"../node_modules/lit-html/lit-html.js";import{LitElement as t}from"../node_modules/lit-element/lit-element.js";import"./menu-category.js";import"./item-list-element.js";import"./order-element.js";import{css as o}from"../node_modules/@lit/reactive-element/css-tag.js";customElements.define("main-app-element",class extends t{static get properties(){return{selectedCategory:{type:Object}}}constructor(){super(),this.selectedCategory={}}static get styles(){return o`
      :host {
        display: block;
        padding: 16px;
      }
      main {
        display: flex;
        /*justify-content: center; */
      }
    
      main section {
        padding: 20px;
        box-sizing: border-box;
      }
    
      #left {
        background-color: lightblue;
        width: 250px;
      }
    
      #middle {
        background-color: lightgreen;
        flex-grow: 1;
        max-width: 800px;
      }
    
      #right { 
        background-color: lightcoral;
        width: 400px;
      }
    
    `}connectedCallback(){super.connectedCallback(),this.addEventListener("item-selected",this._onItemSelected),this.addEventListener("select-cat-item",this._onSelectCatItem),console.log("main-app-element, add event listener")}disconnectedCallback(){this.removeEventListener("item-selected",this._onItemSelected),this.removeEventListener("select-cat-item",this._onSelectCatItem),super.disconnectedCallback()}_onSelectCatItem(e){const t=e.detail.data;console.log("received select-cat-item event in main-app-element with data:",t),t.group_category?console.log("GroupCategory has number of category==> ",t.group_category.length):this.selectedCategory=t}_onItemSelected(e){const t=e.detail;console.log("received item-select event in main-app-element, pass to odder element");this.shadowRoot.querySelector("order-element").addOrderItem(t)}willUpdate(e){console.log("willUpdate called")}firstUpdated(){console.log("main-app-element: firstUpdated()")}render(){return e`
    <main>
      <section id="left">
        <menu-category></menu-category>
      </section>
      <section id="middle">
        <item-list-element .category=${this.selectedCategory}></item-list-element>
      </section>
      <section id="right">
        <order-element></order-element>
      </section>
    </main>
    `}});
