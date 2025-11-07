import { LitElement, html, css } from 'lit';

class ShowMessageCard extends LitElement {
    static properties = {
        message: { type: Object }, 
        highlighted: { type: Boolean, reflect: true },
        marked: { type: Boolean, reflect: true }
      };

      static styles = css`
      :host {
        display: block;
        margin: 10px;
        border: 1px solid #ccc;
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        background-color: white;
      }
      .card {
        position: relative;
        display: flex;
        flex-direction: column;
        max-height: 400px; /* Height limit */
      }
      .header {
        display: flex;
        align-items: center;
        padding: 10px;
        background-color: #f0f0f0;
      }
      .avatar {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        margin-right: 15px;
        object-fit: cover;
      }
      .message-content {
        flex-grow: 1;
      }
      .sender-name {
        flex-grow: 1;
        text-align: center;
        font-weight: bold;
      }
      .message-time {
        color: #888;
        font-size: 12px;
        margin-top: 5px;
      }
      .close-icon {
        cursor: pointer;
        font-size: 20px;
        color: red;
      }
      .close-icon:hover {
        opacity: 1;
      }

      .content {
        padding: 15px;
        overflow-y: auto;
        text-align: left; /* Ensure all content is left-aligned */
      }
      .content * {
        text-align: left; /* Force left alignment for all child elements */
      }
      .content ul, .content ol {
        padding-left: 20px;
        margin: 10px 0;
      }
      .content li {
        margin-bottom: 5px;
      }

      .footer {
        display: flex;
        justify-content: space-between;
        padding: 10px;
        background-color: #f0f0f0;
        font-size: 0.9em;
      }
    
    `;

  constructor() {
    super();
    this.highlighted = false;
    this.marked = false;
    this.message = {
        _id: '',
        sender_id: "sender1234",
        receiver_id: "rev2345",
        sender_name: "John Smith",
        send_time: "2023-03-10T10:00:00Z",
        title: "Hello",
        message: "Hello there, how are you doing?",
        message_status: "read",
        data: "some-url",
        sender_avatar: "https://www.w3schools.com/howto/img_avatar.png",
        replies: []
      };
  }

  render() {
    return html`
      <div class="card">
        <div class="header">
          <img src="${this.message.sender_avatar}" class="avatar" alt="Avatar">
          <div class="sender-name">${this.message.sender_name}</div>
          <img class="close-icon" src="/static/images/cancel.png" @click="${this.deleteMessage}">
        </div>

        <div class="content"  @click="${this.fireResponseEvent}">  
            <div .innerHTML="${this.message.message}"></div>
        </div>
              
        <div class="footer">
          <div>${this.message.location}</div>
          <div>${new Date(this.message.send_time).toLocaleString()}</div>
        </div>
      </div>
    `;
  }

  formatTime(timeString) {
    return new Date(timeString).toLocaleString();
    //const date = new Date(timeString);
    //return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  deleteMessage(event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('delete-message-card', { detail: this.message, bubbles: true, composed: true }));
    // also remove the message from the list
    this.remove();
    console.log("Delete message pressed: " + this.message);
  }

  fireResponseEvent(event) {
    event.stopPropagation();    
    this.dispatchEvent(new CustomEvent('response-message-card', { detail: this.message, bubbles: true, composed: true }));
    
    console.log("Response message pressed: " + this.message);
  }


  connectedCallback() {
    super.connectedCallback();
  }

}

customElements.define('show-message-card', ShowMessageCard);
