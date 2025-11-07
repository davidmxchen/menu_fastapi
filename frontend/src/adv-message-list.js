// list of adv-message-card
// Compare this snippet from frontend/src/adv-reply.js:
import { LitElement, html, css } from 'lit';
import './adv-message-card.js'; // Import the MessageCard component

// given message data, render a message card, and add it to the messageList
class AdvMessageList extends LitElement {
    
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
    static properties = {
        message_list: { type: Array }, // item in array is reply message object, contains sender_id, sender_name, sender_avatar, message_content, message_time
        deleted_message: { type: Object }
    };

    constructor() {
        super();
        this.message_list = [];
    }
 
    render() {
       // console.log('Render: message_list', this.message_list);
        return html`        
            <div class="container">
                <h3>Your Posted Messages:</h3>
                <div id="messageList">
                ${Array.isArray(this.message_list) ? this.message_list.map(message => html`
                    <adv-message-card .message="${message}" ></adv-message-card>
                `) : ''}
                </div>
            </div>
        `;
    }

    // in adv-message-list.js
    connectedCallback() {
        super.connectedCallback();
        this.addEventListener('delete-adv-message', this._handleDeleteAdvMessage);
    }

    disconnectedCallback() {
        this.removeEventListener('delete-adv-message', this._handleDeleteAdvMessage);
        super.disconnectedCallback();
    }

    // add event listener to listen what message is to be deleted, if user click delete 
    // button on the message card, after deleted successfully in server, user shall call
    // this adv-message-list to remove the message from the list
    _handleDeleteAdvMessage(event) {
        const message = event.detail;
        this.deleted_message = message;
    }

    // Call this function after the message is deleted successfully in server, remove from UI
    removeDeletedMessage(){
        console.log('Remove deleted message:', this.deleted_message);
        if(this.deleted_message){
            this.message_list = this.message_list.filter(m => m._id !== this.deleted_message._id);
            this.requestUpdate();
            console.log("message deleted");
        }
    }
}

customElements.define('adv-message-list', AdvMessageList);
