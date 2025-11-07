import { LitElement, html, css } from 'lit';
import { unsafeHTML } from 'lit-html/directives/unsafe-html.js';

class MessageDetailCard extends LitElement {
  static properties = {
    messageData: { type: Object },
    isOpen: { type: Boolean },
    activeIndex: { type: Number }, // Track the active image index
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
    overflow: auto;
  }

  :host([isOpen]) {
    display: flex;
  }

  .modal {
    background-color: #fff;
    width: 90%;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 4px 10px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .header {
    display: flex;
    justify-content: space-between;
    width: 100%;
    margin-bottom: 20px;
  }

  .content {
    width: 100%;
    text-align: left;
  }

  .profile {
    display: flex;
    align-items: center;
    margin-bottom: 20px;
  }

  .profile img {
    width: 50px;
    height: 50px;
    border-radius: 50%;
    margin-right: 15px;
  }

  .carousel {
    position: relative;
    width: 100%;
    margin-bottom: 20px;
  }

  .carousel-inner img {
    width: 100%;
    height: auto;
    max-height: 400px;
    border-radius: 10px;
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

  .action-header {
    height: 60px;
    background-color: #f8f9fa;   
  }

  .close-btn {
    position: absolute;
    top: 12px;
    right: 12px;
    cursor: pointer;
    padding: 5px;
    border: 1px solid red;
    border-radius: 50%;
  }

  .close-icon {
    width: 36px;
    height: 36px;
    font-size: 36px;
    color: red;
  }

  .avatar-icon {
    position: absolute;
    top: 12px;
    left: 12px;
    border-radius: 50%;
    border: 1px solid #ccc;
  }

  .avatar-icon img {
    width: 48px;
    height: 48px;
    border-radius: 50%;
  }

  #chatBtn {
    background-color: #007bff;
    color: white;
    padding: 4px;
    border-radius: 5px;
    border: 1px solid #007bff;
    height: 36px;
    width: 100px;
    cursor: pointer;
  }

  #chatBtn:hover {
    background-color: #0056b3;
  }
  
`;

  constructor() {
    super();
    this.isOpen = false;
    this.activeIndex = 0; // Start with the first image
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
        <!-- Header with close button -->

        <div class="action-header">
            <div class="avatar-icon">
              <img src="${this.messageData.sender_avatar}" />       
            </div>
            <div class="close-btn" @click="${this._close}">
              <span class="close-icon">&times;</span>
            </div>                
        </div>

        <div class="header">
          <div class="profile">
            <div>
              <h2>${this.messageData.sender_name}</h2>
              <p>Location: ${this.messageData.location || 'Unknown'}</p>
            </div>            
          </div>  
          <button id="chatBtn" @click="${this._startChat}">Chat</button>
                   
        </div>

        <!-- Message Content -->
        <div class="content">
          <p>${unsafeHTML(this.messageData.message)}</p>
        </div>

        <!-- Carousel Section -->
        <div class="carousel">
        <div class="carousel-inner">
            ${this.renderMedia(
                this.messageData.data[this.activeIndex].image, 
                this.messageData.data[this.activeIndex].image_id
            )}
            <p>${this.messageData.data[this.activeIndex].description}</p>
        </div>
        <div class="carousel-controls">
            <button @click="${this.prevImage}">&#10094;</button>
            <button @click="${this.nextImage}">&#10095;</button>
        </div>
    </div>

        <!-- Thumbnails -->
        <div class="thumbnails">
          ${this.messageData.data.map(
              (item, index) => html`
                  <div 
                      class="thumbnail ${index === this.activeIndex ? 'active' : ''}" 
                      @click="${() => this.goToImage(index)}"
                  >
                      ${this.renderMedia(item.image, item.image_id)}
                  </div>
              `
          )}
      </div>

        <!-- Chat Button -->
        <button class="chat-btn" @click="${this._startChat}">Chat</button>
    </div>
    `;
  }

  renderMedia(image, image_id) {
    let src;
    if (image) {
        // If image is a base64 string, use it directly as the src
        src = `${image}`;
    } else if (image_id) {
        // If image_id is provided, use it to construct the URL to fetch the image
        src = `/get_media_data/${image_id}`;
    } else {
        // Fallback to an empty string or a default placeholder
        src = '/static/images/default-placeholder.png'; // Example placeholder
    }

    // Return an image element with the src constructed
    return html`<img src="${src}" alt="Media Image" />`;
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

  // Start the chat
  _startChat() {
    console.log('Chat started');
    this.dispatchEvent(new CustomEvent('start-chat', { detail: this.messageData }));
    this._close
}

  // Close the modal
  _close() {
    this.isOpen = false;
    this.style.display = 'none'; // Hide the card
  }

  // Open the modal
  open() {
    this.isOpen = true;
    this.style.display = 'block'; // Show the card
  }
}

customElements.define('message-detail-card', MessageDetailCard);
