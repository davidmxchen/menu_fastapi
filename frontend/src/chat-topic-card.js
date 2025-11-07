import { LitElement, html, css } from 'lit';

class ChatTopicCard extends LitElement {
  static properties = {
    message: { type: Object },
    delete: { type: Boolean },
    block: { type: Boolean },
    highlighted: { type: Boolean, reflect: true }
  };

  static styles = css`
    .message-card {
      flex-grow: 1;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      padding: 4px;
    }

    img {
      width: 20%;
      min-width: 36px;
      height: 60px;
      border-radius: 50%;
    }
    
    .message-info h2 {
      margin: 4px 0;
      font-size: 20px;
      font-weight: bold;
    }
    
    .message-info p {
      overflow: hidden;
      text-overflow: ellipsis;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      margin: 4px 0;
      font-size: 16px;
      text-align: left;
    }
    
    .message-time {
      align-self: flex-end;
      font-size: 12px;
      color: #888;
    }

    #mwc {
      display: flex;
      align-items: left;
      justify-content: space-between;
      padding: 4px;
      margin: 4px;
      background-color: var(--default-background-color, #E0FFFF); /* Use CSS variable for default color */
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      overflow: hidden;
      max-width: 600px;
      min-height: 60px;
      height: 80px; /* Fixed height for the card */
      width: calc(100% - 20px); /* Adjust width to account for margin */
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2); /* Card-like shadow */ 
    }


    .delete-button {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      cursor: pointer;
      background-color: pink;
    }

    .edit-button {
      background-color: green;
    }

    :host([highlighted]) #mwc {
      background-color: yellow; /* Change to your preferred highlight color */
    }

    .avatar {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .block {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      flex-shrink: 0;
      filter: brightness(0) saturate(100%) hue-rotate(0deg) invert(40%) sepia(100%) saturate(3493%) hue-rotate(346deg);
  }
  `;

  constructor() {
    super();
    this.delete = true;
    this.block = false;
    this.message = {
      topic_id: '',
      sender_id: "sender1234",
      receiver_id: "rev2345",
      sender_name: "John Smith",
      send_time: "2023-03-10T10:00:00Z",
      title: "Hello",
      message: "Hello there, how are you doing?",
      data: "some-url",
      sender_avatar: "/static/images/default_avatar.png",
      replies: []
    };
  }

  render() {
    return html`
      <div id="mwc" @click="${this.highLighted}">
       <div class="avatar">
        <img src="${this.message.sender_avatar}" alt="Avatar">
        ${this.block || this.message.block ? html`<img src="/static/images/cancel.png" class="block" @click="${this._handleBlockClick}">` : html``}
        </span>
        </div>
        <div class="message-card">    
          <div class="message-info">
            <h2>${this.message.sender_name}</h2>
            <div .innerHTML="${this.message.message}"></div>
          </div>            
          <div class="message-time">${new Date(this.message.send_time).toLocaleString()}</div>
        </div>
        ${this.delete || this.message.delete ? html`<button class="delete-button" @click="${this._handleDeleteClick}">X</button>` : html``} 
        <paper-ripple></paper-ripple>
      </div>
    `;
  }

  _handleDeleteClick(event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('delete-topic-message', { detail: this.message, bubbles: true, composed: true }));
    this.remove();
  }

  // block the user from sending messages to me
  _handleBlockClick(event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('block-topic-message', { detail: this.message, bubbles: true, composed: true }));
    this.remove();
  }

  highLighted() {
    this.highlighted = true;
  }
}

customElements.define('chat-topic-card', ChatTopicCard);
