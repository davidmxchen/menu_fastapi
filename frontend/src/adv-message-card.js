import { LitElement, html, css } from 'lit';

class AdvMessageCard extends LitElement {
  // Define the properties
  static properties = {
    message: { type: Object }, // Changed from String to Object
  };

  // Define the CSS styles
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
      width: 40px;
      height: 40px;
      border-radius: 50%;
      margin-right: 10px;
    }
    .category {
      flex-grow: 1;
      text-align: center;
      font-weight: bold;
    }
    .close-button {
      cursor: pointer;
      font-size: 20px;
      color: red;
    }
    .content {
      padding: 15px;
      overflow-y: auto;
      text-align: left; /* Ensure all content is left-aligned */
    }
    .content * {
      text-align: left; /* Force left alignment for all child elements */
    }
    .footer {
      display: flex;
      justify-content: space-between;
      padding: 10px;
      background-color: #f0f0f0;
      font-size: 0.9em;
    }
    .content ul, .content ol {
      padding-left: 20px;
      margin: 10px 0;
    }
    .content li {
      margin-bottom: 5px;
    }
  `;

  render() {
    return html`
      <div class="card">
        <div class="header">
          <img class="avatar" src="${this.message.sender_avatar}" alt="User Avatar" @click="${this._handleEditClick}">
          <div class="category">${this.message.adv_category}</div>
          <div class="close-button" @click="${this._handleDeleteClick}">✕</div>
        </div>
        <div class="content" @click="${this._handleMessageClick}">
          <div .innerHTML="${this.message.message}"></div>
        </div>
        <div class="footer">
          <div>${this.message.location}</div>
          <div>${new Date(this.message.send_time).toLocaleString()}</div>
        </div>
      </div>
    `;
  }

  _renderContent() {
    const parser = new DOMParser();
    const doc = parser.parseFromString(this.message.message, 'text/html');
    return doc.body;
  }


  // Initialize the message property
  constructor() {
    super();
    this.message = {
      _id: '',
      sender_id: "sender1234",
      receiver_id: "rev2345",
      sender_name: "John Smith",
      send_time: "2023-03-10T10:00:00Z",
      title: "Hello",
      message: "Hello there, how are you doing?",
      data: "some-url",
      sender_avatar: "https://www.w3schools.com/howto/img_avatar.png",
      replies: []
    };
  }

 

  connectedCallback() {
    super.connectedCallback();
  }

  _handleMessageClick(event) {
    //event.stopPropagation();
    const messageEvent = new CustomEvent('adv-message-click', { detail: this.message, bubbles: true, composed: true });
    this.dispatchEvent(messageEvent);
    console.log('adv message card body clicked');
  }

  _handleDeleteClick(event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('delete-adv-message', { detail: this.message, bubbles: true, composed: true }));
    //// Stops the event from bubbling up
    console.log('Delete adv message clicked');
    // remove the adv-message-card from the list
    // this.remove();
    // Add logic for delete action
  }

  _handleEditClick(event) {
    this.dispatchEvent(new CustomEvent('edit-adv-message', { detail: this.message, bubbles: true, composed: true }));
    //event.stopPropagation(); // Stops the event from bubbling up
    console.log('Edit clicked for message:', this.message);
    // Add logic for edit action
  }
}

// Register the custom element
customElements.define('adv-message-card', AdvMessageCard);

