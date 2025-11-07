import { LitElement, html, css } from 'lit';

class ImageModal extends LitElement {
  static styles = css`
    :host {
      display: none;
      position: fixed;
      z-index: 1;
      left: 0;
      top: 0;
      width: 100%;
      height: 100%;
      overflow: auto;
      background-color: rgb(0,0,0);
      background-color: rgba(0,0,0,0.4);
    }
    .modal-content {
      margin: 15% auto;
      padding: 20px;
      width: 80%;
      max-width: 600px;
      background: white;
      border-radius: 10px;
    }
    .close {
      color: #aaa;
      float: right;
      font-size: 28px;
      font-weight: bold;
    }
    .close:hover,
    .close:focus {
      color: black;
      text-decoration: none;
      cursor: pointer;
    }
    img {
      width: 100%;
      height: auto;
    }
  `;

  static properties = {
    imageUrl: { type: String },
    isOpen: { type: Boolean }
  };

  constructor() {
    super();
    this.imageUrl = '';
    this.isOpen = false;
  }

  open(imageUrl) {
    this.imageUrl = imageUrl;
    this.isOpen = true;
    this.style.display = 'block';
  }

  close() {
    this.isOpen = false;
    this.style.display = 'none';
  }

  render() {
    return html`
      <div class="modal-content">
        <span class="close" @click="${this.close}">&times;</span>
        <img src="${this.imageUrl}" alt="Image">
      </div>
    `;
  }
}

customElements.define('image-modal', ImageModal);
