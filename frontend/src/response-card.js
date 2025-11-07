import { LitElement, html, css } from 'lit';

class ResponseCard extends LitElement {
  static properties = {
    message: { type: Object },
    highlighted: { type: Boolean, reflect: true },
    marked: { type: Boolean, reflect: true }
  };

  // Define the CSS styles
  static styles = css`
  :host {
    display: block;
    background-color: #E0FFFF;
    border-radius: 8px;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    padding: 10px;
    margin: 10px;
    overflow: hidden;
    position: relative;
  }
  :host([highlighted]) {
    background-color: lightblue;
  }
  :host([marked]) {
    border-left: 3px solid #007bff;
  }
  .message-card {
    display: flex;
    padding: 15px;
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
    font-weight: bold;
    font-size: 16px;
    color: #333;
  }
  .message-text {
    color: #555;
    font-size: 14px;
    margin-top: 5px;
    line-height: 1.4;
  }
  .message-time {
    color: #888;
    font-size: 12px;
    margin-top: 5px;
  }
  .close-icon {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 20px;
    height: 20px;
    cursor: pointer;
    opacity: 0.6;
    transition: opacity 0.2s;
  }
  .close-icon:hover {
    opacity: 1;
  }


  `;  

  constructor() {
    super();
    /*
    message of response-card is different from other cards, converted from JSON to JS object
    {'_id': '65bbf2c546c859ac24ee55db', 
    'responser_id': 'f87a-c6c2-4627-8db7-c7c4-ea41', 
    'sender_name': None,
    'poster_id': 'f87a-c6c2-4627-8db7-c7c4-ea41', 
    'message_id': '65bbf2a146c859ac24ee55da', 
    'message': 'Hi, I am interested in your post. Can we talk about it?', 
    'geo_location': '{"lat":40.7651439,"lng":-73.8244878}', 
    'message_type': 'response', 
    'message_status': 'read', 
    'send_time': '2024-02-01T19:36:37.818Z'}

    */
    this.highlighted = false;
    this.marked = false;
    this.message = {
      _id: '',
      sender_id: "sender1234",
      receiver_id: "receiver2345",
      sender_name: "Alice Johnson",
      send_time: "2023-03-10T10:00:00Z",
      message: "You have a new message.",
      sender_avatar: "/static/images/default_avatar.png",
    };
  }

  render() {
    return html`
      <div class="message-card"  @click="${this.fireResponseEvent}">  
          <img class="avatar" src="${this.message.sender_avatar}" alt="Avatar">
          
          <div class="message-content">
            <div class="sender-name">${this.message.sender_name}</div>
            <div class="message-text">${this.message.message}</div>
            <div class="message-time">${this.formatTime(this.message.send_time)}</div>
          </div>

          <img class="close-icon" src="/static/images/cancel.png" @click="${this.closeResponse}">
      </div>
    `;
  }

  formatTime(timeString) {
    return new Date(timeString).toLocaleString();
    //const date = new Date(timeString);
    //return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  closeResponse(event) {
    event.stopPropagation(); // Prevents firing the click event on the card
    this.dispatchEvent(new CustomEvent('response-close', { detail: this.message, bubbles: true, composed: true}));
    this.remove(); // Removes the element from the DOM
  }

  fireResponseEvent() {
    // Dispatches a custom event with message data
    this.dispatchEvent(new CustomEvent('response-message-click', { detail: this.message }));
  }

  connectedCallback() {
    super.connectedCallback();
  }

}

customElements.define('response-card', ResponseCard);

