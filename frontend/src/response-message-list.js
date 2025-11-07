import { LitElement, html, css } from 'lit';
import './response-card.js'

// given message data, render a message card, and add it to the messageList
class ResponseMessageList extends LitElement {
    
    static styles = css`
        /* Add your CSS styles here */
        .container {
            display: flex;
            flex-direction: column;
            align-items: center;
            width: 100%; /* Full width */
            background-color: #f0f0f0;
            padding: 20px 0; /* Space at the top and bottom */
            height: 100vh; /* Full height of the viewport */
            overflow-y: scroll; /* Allow vertical scrolling */
        }
    
        .message-list {
            display: flex;
            flex-direction: column;
            align-items: center; /* Center children horizontally */
            width: 100%; /* Adjust based on desired width */
            max-width: 800px; /* Maximum width */
            overflow-y: auto;
            margin: 10 auto; /* Center the message list container */
        }
    
        response-card {
            width: 100%; /* Stretch to the width of the message-list container */
            box-sizing: border-box; /* Include padding and border in the element's total width and height */
            margin-bottom: 8px; /* Space between cards */
        }
    
        /* Ensure the first message card has no top margin for alignment */
        response-card:first-child {
            margin-top: 0;
        }
    `;
    static properties = {
        adv_message: { type: Object }, 
        reply_message_list: { type: Array }, // item in array is reply message object, contains sender_id, sender_name, sender_avatar, message_content, message_time
        selectedMessageId: { type: String }
    };

    constructor() {
        super();
        this.adv_message = {};
        this.reply_message_list = [];
        this.selectedMessageId = null;
    }

    getChildren() {
        return this.shadowRoot.querySelectorAll('response-card');
    }

    _handleMessageClick(message, index) {
        this.selectedMessageId = message._id || index.toString();
        this.requestUpdate();
    
        const newEvent = new CustomEvent('reply-message-click', {detail: message});
        this.dispatchEvent(newEvent);
      }
    
      markMessage(messageId) {
        const card = this.shadowRoot.querySelector(`response-card[data-id="${messageId}"]`);
        if (card) {
          card.marked = true;
        }
      } 

    render() {
       // console.log('Render: reply_message_list', this.reply_message_list);
        return html`        
            <div class="container">
                <h3>Response Messages:</h3>
                <div class="message-list">
                    ${Array.isArray(this.reply_message_list) ? this.reply_message_list.map((message, index) => html`
                        <response-card 
                        .message="${message}" 
                        ?highlighted="${this.selectedMessageId === (message._id || index.toString())}"
                        @click="${() => this._handleMessageClick(message, index)}"
                        data-id="${message._id || index}"
                        ></response-card>
                    `) : 'No response yet'}
                    </div>
            </div>
         `;
    }
}   

customElements.define('response-message-list', ResponseMessageList);
