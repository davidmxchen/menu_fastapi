import { LitElement, html, css } from 'lit';
import './message-card.js'; // Import the MessageCard component

// given message data, render a message card, and add it to the messageList
class SearchResults extends LitElement {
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
 
  _handleMessageClick(message) {
    const event = new CustomEvent('get-message-detail', { detail: message });
    this.dispatchEvent(event);
    // after recived the event, the parent component should switch to the chat room page
  }

  render() {
    console.log('Render: reply_message_list', this.message_list);
    return html`        
        <div class="container">
            <h1>User search result message:</h1>
            <div id="messageList">
            ${Array.isArray(this.message_list) ? this.message_list.map(message => html`
                <message-card .message="${message}" @click="${() => this._handleMessageClick(message)}"></message-card>
            `) : ''}
        </div>
        </div>
        `;
  }
}

customElements.define('search-results', SearchResults);
