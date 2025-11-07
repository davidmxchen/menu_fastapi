import { LitElement, html, css } from 'lit';

class ChatMessage extends LitElement {
  static properties = {
    message: { type: Object }
  };

  static styles = css`
    :host {
      display: flex;
      align-items: flex-start;
      margin-bottom: 20px;
      width: 100%;
    }
    .message-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      overflow: hidden;
      margin-right: 10px;
      flex-shrink: 0;
    }
    .message-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .chat-message {
      background-color: #f0f0f0;
      border-radius: 12px;
      padding: 10px;
      width: 80%;
      min-width: 80%;
      box-shadow: 0 1px 2px rgba(0,0,0,0.1);
    }
    .message_content {
      display: flex;
      flex-direction: column;
    }
    .message_text {
      font-size: 14px;
      color: #333;
      margin-bottom: 5px;
      word-wrap: break-word;
    }
    .message_bottom {
      display: flex;
      justify-content: flex-end;
    }
    .message_date {
      font-size: 12px;
      color: #888;
      margin-right: 5px;
    }
  `;

  constructor() {
    super();
    this.message = {
      avatar: '/images/default-avatar.jpg',
      text: '',
      date: ''
    };
  }

  render() {
    return html`
      <div class="message-avatar" data-id="message-avatar">
        <img src="${this.message.avatar}" alt="User Avatar">
      </div>
      <div class="chat-message">
        <div class="message_content" data-testid="message-content">
          <div class="message_text" data-testid="message-text">
            ${this.message.text}
          </div>
          <div class="message_bottom">
            <div class="message_date" data-testid="message-date">
              ${this.message.date}
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define('chat-message', ChatMessage);