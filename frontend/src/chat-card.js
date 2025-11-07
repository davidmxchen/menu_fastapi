import { LitElement, html, css } from 'lit';
import './image-modal.js'

class ChatCard extends LitElement {
  static get properties() {
    return {
      messageData: { type: Object },
      isCurrentUser: { type: Boolean },
      status: { type: String },
      imageUrl: {type: String},
      text: { type: String }
    };
  }

  static styles = css`
    :host {
      display: block;
      width: 100%;
      margin: 10px 0;
    }

    .chat-container {
      display: flex;
      justify-content: flex-start;
      align-items: flex-start;
    }

    .chat-container.current-user {
      justify-content: flex-end;
    }

    .avatar {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      margin-right: 8px;
      flex-shrink: 0;
    }

    .chat-card {
      max-width: 70%;
      padding: 10px;
      border-radius: 8px;
      background-color: #f0f0f0;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
      word-wrap: break-word;
    }

    .current-user .chat-card {
      background-color: #d0e8ff;
    }

    .message-content {
      font-size: 16px;
      line-height: 1.4;
    }

    .message-info {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #666;
      margin-top: 8px;
    }

    .avatar-me {
      width: 30px;
      height: 30px;
      border-radius: 50%;
      background-color: #ccc;
      display: flex;
      justify-content: center;
      align-items: center;
      font-size: 14px;
      color: white;
    }

    .current-user .avatar-me {
      align-self: flex-end;
    }

    img {
      cursor: pointer;
      max-width: 300px;
    }
  `;

  constructor() {
    super();
    this.messageData = {};
    this.isCurrentUser = false;
    this.imageUrl = '';
    this.text = '';
  }

  showImage() {
    console.log("image clicked");
    const modal = this.shadowRoot.querySelector('image-modal');
    modal.open(this.imageUrl);
  }

  render() {
    const { message, send_time, media, status, sender_avatar } = this.messageData;
    const avatarText = this.isCurrentUser ? 'You' : ''; 
    let videoUrl, audioUrl;
    if (typeof this.messageData.image === 'string' && (this.messageData.image.startsWith('http://') || this.messageData.image.startsWith('https://') || this.messageData.image.startsWith('data:image'))) {
      this.imageUrl = this.messageData.image;
    } else if (this.messageData.image instanceof Blob) {
      this.imageUrl = URL.createObjectURL(this.messageData.image);
    }

    if (typeof this.messageData.video === 'string' && (this.messageData.video.startsWith('http://') || this.messageData.video.startsWith('https://') || this.messageData.video.startsWith('data:video'))) {
      videoUrl = this.messageData.video;
    } else if (this.messageData.video instanceof Blob) {
      videoUrl = URL.createObjectURL(this.messageData.video);
    }

    if (typeof this.messageData.audio === 'string' && (this.messageData.audio.startsWith('http://') || this.messageData.audio.startsWith('https://') || this.messageData.audio.startsWith('data:audio'))) {
      audioUrl = this.messageData.audio;
    } else if (this.messageData.audio instanceof Blob) {
      audioUrl = URL.createObjectURL(this.messageData.audio);
    }

    return html`
      <div class="chat-container ${this.isCurrentUser ? 'current-user' : ''}">
        ${!this.isCurrentUser ? html`<img class="avatar" src="${sender_avatar}" alt="User Avatar">` : ''}
        <div class="chat-card">
          <div class="message-content">
            <div .innerHTML="${this.messageData.message}"></div>
          </div>
          ${this.imageUrl ? html`<img src="${this.imageUrl}" @click="${this.showImage}">` : ''}
          ${videoUrl ? html`<video src="${videoUrl}" width="300" height="300" controls></video>` : ''}
          ${audioUrl ? html`<audio src="${audioUrl}" width="300" controls></audio>` : ''}
          <div class="message-info">
            ${this.status === 'sent' ? html`<span>✓</span>` : ''}
            <span>${new Date(send_time).toLocaleString()}</span>
            ${this.status === 'delivered' ? html`<span>✓</span>` : ''}
            ${this.status === 'read' ? html`<span>✓✓</span>` : ''}
          </div>
        </div>
        ${this.isCurrentUser
          ? html`<div class="avatar-me">${avatarText}</div>`
          : ''
        }
      </div>
      <image-modal></image-modal>
    `;
  }
}

customElements.define('chat-card', ChatCard);