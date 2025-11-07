import { LitElement, html, css } from 'lit';
import './show-message-card.js';

class ShowMessageList extends LitElement {
  static styles = css`
    :host {
      display: block;
      width: 100%; /* Full width */
      visibility: visible;
    }
    .message-list {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      height: 100%; /* Full height of the host element */
    }
    .animate {
      transition: transform 0.7s ease;
    }
  `;

  static properties = {
    messages: { type: Array },
  };

  constructor() {
    super();
    this.messages = [];
  }

  firstUpdated() {
   // this.cycleMessages();
  }

  push(message) {
    this.messages = [...this.messages, message];
    this.requestUpdate();
  }

  cycleMessages() {
    const messageHeight = 100; // Adjust based on your message card height
    setInterval(() => {
      if (this.messages.length > 1) {
        const list = this.shadowRoot.querySelector('.message-list');
        list.classList.add('animate');
        list.style.transform = `translateY(-${messageHeight}px)`;

        setTimeout(() => {
          list.classList.remove('animate');
          list.style.transform = 'translateY(0)';
          const firstMessage = this.messages.shift(); // Remove the first message
          this.messages.push(firstMessage); // Add it back at the end
          this.requestUpdate(); // Force re-render to update the list visually
        }, 700); // Match this duration with the CSS transition
      }
    }, 2000); // Time between each scroll
  }

  render() {
    return html`
      <div class="message-list">
        ${this.messages.map(message => html`
          <show-message-card .message="${message}"></show-message-card>
        `)}
      </div>
    `;
  }
}

customElements.define('show-message-list', ShowMessageList);
