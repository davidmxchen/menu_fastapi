import { LitElement, html, css } from 'lit';
import './message-card.js'; // Import the MessageCard component
import './response-card.js'

// given message data, render a message card, and add it to the messageList
class ReplyResults extends LitElement {
    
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
            margin: 0 auto; /* Center the message list container */
        }
    
        message-card, response-card {
            width: 100%; /* Stretch to the width of the message-list container */
            box-sizing: border-box; /* Include padding and border in the element's total width and height */
            margin-bottom: 8px; /* Space between cards */
        }
    
        /* Ensure the first message card has no top margin for alignment */
        message-card:first-child, response-card:first-child {
            margin-top: 0;
        }
    `;
    static properties = {
        adv_message: { type: Object }, 
        reply_message_list: { type: Array }, // item in array is reply message object, contains sender_id, sender_name, sender_avatar, message_content, message_time
    };

    constructor() {
        super();
        this.adv_message = {};
        this.reply_message_list = [];
    }

    _handleMessageClick(event) {
        const message = event.target.message;
        console.log('Message clicked: ', message);
        const newEvent = new CustomEvent('reply-message-click', {detail: message});
        this.dispatchEvent(newEvent);
        // after received the event, the parent component should switch to the chat room page
    }

    render() {
       // console.log('Render: reply_message_list', this.reply_message_list);
        return html`        
            <div class="container">
                <h2>Your posted message:</h2>
                <message-card .message="${this.adv_message}" .editAllowed="${true}"></message-card>
                <h3>People who are interested in your post:</h3>
                <div class="message-list">
                ${Array.isArray(this.reply_message_list) ? this.reply_message_list.map(message => html`
                    <response-card .message="${message}" @click="${this._handleMessageClick}"></response-card>
                `) : 'None interested yet'}
            </div>
            </div>
         `;
    }
}  

customElements.define('reply-results', ReplyResults);
