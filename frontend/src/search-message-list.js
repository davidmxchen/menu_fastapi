import { LitElement, html, css } from 'lit';
import './message-card.js'; // Import the MessageCard component

// given message data, render a message card, and add it to the messageList
class SearchMessageList extends LitElement {
  static properties = {
    message_list: { type: Array }, // Changed from String to Object
  }; 
  static styles = css`
    /* Add your CSS styles here */

    h1 {
        text-align: center;
    }

    .container {
        text-align: center;
        margin-top: 60px; /* Space of 100px from the top */
    }
  `;

  constructor() {
    super();
    this.message_list = [];
  }
 
// in seach-message-list.js
connectedCallback() {
  super.connectedCallback();
  this.addEventListener('delete-message-card', this._handleDeleteAdvMessage);
}

disconnectedCallback() {
  this.removeEventListener('delete-message-card', this._handleDeleteAdvMessage);
  super.disconnectedCallback();
}

_handleDeleteAdvMessage(event) {
  const message = event.detail;
  if(this.message_list){
    this.message_list = this.message_list.filter(m => m._id !== message._id);
  }
}

  render() {
    console.log('Render: reply_message_list', this.message_list);
    return html`        
        <div class="container">
            <h2>Your search result message:</h2>
            <div id="messageList">
            ${Array.isArray(this.message_list) ? this.message_list.map(message => html`
                <message-card .message="${message}" ></message-card>
            `) : ''}
        </div>
        </div>
        `;
  }
}

customElements.define('search-message-list', SearchMessageList);
