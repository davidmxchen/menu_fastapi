import { LitElement, html, css } from 'lit';
import { unsafeHTML } from 'lit-html/directives/unsafe-html.js';

class MessageDetailCard extends LitElement {
  static properties = {
    messageData: { type: Object },
    isOpen: { type: Boolean },
    activeIndex: { type: Number }, 
    isFullScreen: { type: Boolean },  // Track full-screen mode
  };

  static styles = css`
    :host {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.5); /* Light backdrop */
      z-index: 9999;
      justify-content: center;
      align-items: center;
    }

    :host([isOpen]) {
      display: flex;
    }

    .modal {
      background-color: #fff;
      width: 90%;
      max-width: 800px;
      border-radius: 8px;
      padding: 20px;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    /* Carousel styling with fixed width and height */
    .carousel-inner img {
      width: 300px;
      height: 200px;
      object-fit: cover;
      border-radius: 8px;
      cursor: pointer;
    }

    .carousel-controls {
      position: absolute;
      top: 50%;
      width: 100%;
      display: flex;
      justify-content: space-between;
      transform: translateY(-50%);
    }

    .carousel-controls button {
      background: none;
      border: none;
      font-size: 24px;
      cursor: pointer;
      color: #333;
    }

    .thumbnails {
      display: flex;
      justify-content: center;
      margin-bottom: 20px;
    }

    .thumbnails img {
      width: 50px;
      height: 50px;
      margin: 0 5px;
      cursor: pointer;
      border: 2px solid transparent;
      border-radius: 5px;
    }

    .thumbnails img.active {
      border-color: #007bff;
    }

    .chat-btn {
      background-color: #007bff;
      color: white;
      padding: 10px 20px;
      border: none;
      border-radius: 5px;
      cursor: pointer;
      font-size: 16px;
    }

    .chat-btn:hover {
      background-color: #0056b3;
    }

    /* Full-screen mode styling */
    .fullscreen-overlay {
      display: none;
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(0, 0, 0, 0.9); /* Dark background */
      justify-content: center;
      align-items: center;
      z-index: 10000;
    }

    .fullscreen-overlay.active {
      display: flex;
    }

    .fullscreen-image {
      max-width: 90%;
      max-height: 90%;
      object-fit: contain;
    }

    .close-fullscreen {
      position: absolute;
      top: 20px;
      right: 20px;
      font-size: 36px;
      color: white;
      cursor: pointer;
    }
  `;

  constructor() {
    super();
    this.isOpen = false;
    this.isFullScreen = false;  // Full-screen flag
    this.activeIndex = 0;  // Start with the first image
    this.messageData = {
      sender_name: 'Sender Name',
      message: 'Here is some message content.',
      data: [
        { image: '/static/images/image0.png', description: 'description 1' },
        { image: '/static/images/image1.png', description: 'description 2' },
        { image: '/static/images/image2.png', description: 'description 3' },
      ],
      sender_avatar: '/static/images/image0.png',
    };
  }

  render() {
    return html`
      <div class="modal">
        <div class="header">
          <h2>${this.messageData.sender_name}</h2>
          <p>${this.messageData.location || 'Unknown'}</p>
        </div>

        <div class="carousel">
          <div class="carousel-inner">
            <!-- Click on the image to open full-screen mode -->
            <img 
              src="${this.messageData.data[this.activeIndex].image}" 
              alt="Carousel Image" 
              @click="${this.openFullScreen}" 
            />
            <p>${this.messageData.data[this.activeIndex].description}</p>
          </div>
          <div class="carousel-controls">
            <button @click="${this.prevImage}">&#10094;</button>
            <button @click="${this.nextImage}">&#10095;</button>
          </div>
        </div>

        <div class="thumbnails">
          ${this.messageData.data.map(
            (item, index) => html`
              <img
                src="${item.image}"
                class="${index === this.activeIndex ? 'active' : ''}"
                alt="Thumbnail"
                @click="${() => this.goToImage(index)}"
              />
            `
          )}
        </div>

        <button class="chat-btn" @click="${this._startChat}">Chat</button>

        <!-- Full-screen overlay -->
        <div class="fullscreen-overlay ${this.isFullScreen ? 'active' : ''}">
          <span class="close-fullscreen" @click="${this.closeFullScreen}">&times;</span>
          <img 
            src="${this.messageData.data[this.activeIndex].image}" 
            alt="Full Screen Image" 
            class="fullscreen-image"
          />
        </div>
      </div>
    `;
  }

  // Navigate to the previous image
  prevImage() {
    this.activeIndex = (this.activeIndex - 1 + this.messageData.data.length) % this.messageData.data.length;
  }

  // Navigate to the next image
  nextImage() {
    this.activeIndex = (this.activeIndex + 1) % this.messageData.data.length;
  }

  // Jump to a specific image
  goToImage(index) {
    this.activeIndex = index;
  }

  // Open full-screen mode
  openFullScreen() {
    this.isFullScreen = true;
  }

  // Close full-screen mode
  closeFullScreen() {
    this.isFullScreen = false;
  }

  // Start the chat
  _startChat() {
    console.log('Chat started');
    this.dispatchEvent(new CustomEvent('start-chat', { detail: this.messageData }));
  }

  // Close the modal
  _close() {
    this.isOpen = false;
  }

  // Open the modal
  open() {
    this.isOpen = true;
  }
}

customElements.define('message-detail-card', MessageDetailCard);
