import { LitElement, html, css } from 'lit';
import './history-order-element.js';


class HistoryListElement extends LitElement {

  static get styles() {
    return css`
    :host {
        display: block;
        max-width: 240px;
        min-height: 40px;
        border: 1px solid grey; 
        border-radius: 1px;
        padding: 1px;
        background-color: lightgrey;
        margin: 2px;
      }
    `;
  }

  static get properties() {
    return {
      historyItems: { type: Array }
    };
  }

  constructor() {
    super();
    this.historyItems = this.getStoredData() || [];
  }

  // Load data from localStorage
  getStoredData() {
    return JSON.parse(localStorage.getItem('historyItems'));
  }

  // Save data to localStorage
  saveData(data) {
    localStorage.setItem('historyItems', JSON.stringify(data));
  } 

 // Add current order to localStorage
  addOrder(order) {
    console.log("pushing order to local storage", order);
    this.historyItems = [...this.historyItems, order]; // Create new array and assign it to historyItems
    console.log("check list==>", this.historyItems);
    this.saveData(this.historyItems);
  }

  // Fetch data from API
  async fetchData() {
   
    try {
      const response = await fetch('https://api.example.com/orders'); // Replace with your actual API endpoint
      const data = await response.json();
      this.historyItems = data;
      this.saveData(data);
    } catch (error) {
      console.error('Error:', error);
    }
  
  } 

  render() {
    console.log("in render check list==>", this.historyItems);
    return html`
      <div>
        <h1>Your Order History</h1>
        <button @click=${this.fetchData}>Refresh</button>
        <div>
          ${this.historyItems.map(
            order => html`<history-order-element .order=${order}></history-order-element>`
          )}
        </div>
      </div>
    `;
  }

}

customElements.define('history-list-element', HistoryListElement);
