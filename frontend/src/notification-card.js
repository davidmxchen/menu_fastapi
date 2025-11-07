import { LitElement, html, css } from 'lit';

class NotificationCard extends LitElement {
  static properties = {
    message: { type: Object },
  };

  // Define the CSS styles
  static styles = css`
  .message-card {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 4px;
  }

  .top-section {
      display: flex;
      justify-content: space-between;
      width: 100%;
  }

  .message-card img {
      align-self: flex-start;
      margin-bottom: auto;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      color: red;
  }

  .message-info h2 {
      margin: 0;
      font-size: 20px;
      font-weight: bold;
      color: darkblue;
  }

  .message-info p {
      margin: 10px 0;
      font-size: 16px;
      color: darkblue;
  }

  .message-time {
      align-self: flex-end;
      font-size: 12px;
      color: #888;
  }

  #mwc {
      position: relative;
      display: inline-block;
      padding: 12px 6px 6px 6px;
      background-color: lightblue;
      color: #fff;
      border-radius: 20px;
      cursor: pointer;
      user-select: none;
      overflow: hidden;
      display: block;
      max-width: 600px;
      min-height: 30px;
      margin: 10px;
  }

   
    .close-icon, .new-label {
        position: absolute;
        top: 5px;
        cursor: pointer;
        font-size: 36px; /* Adjust size as needed */
        margin: 5px;
    }
    
    .close-icon {
        left: 5px;
        color: red;
    }
    
    .new-label {
        right: 5px;
        color: green;
    }

    .message-body {
      display: flex;
      flex: 1;
      margin: 0 0 10px 0;
    }
    .message-body img {
      min-width: 36px;
      width: 25%;
      height: auto;
      margin-right: 10px; /* Adjust as needed */
    }
    
    .message-body .message-info {
      width: 75%;
      max-height: 100px;
      overflow: hidden;
    }
    /* Additional styles can be added here */
  `;

  constructor() {
    super();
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
      <div id="mwc">
        <div class="message-card" @click="${this.fireNotificationEvent}">  
          <div class="top-section">
            <img src="/static/images/cancel.png" @click="${this.closeNotification}">                
            ${this.message.status === 'read' ?  html`<img src="/static/images/check.png">` :
                html`<img src="/static/images/new.png" >`}
            </div>  
            <div class="message-body">
                <img src="${this.message.sender_avatar}" alt="Avatar of ${this.message.sender_name}">
                <div class="message-info">
                    <h2>${this.message.title}</h2>
                    <p>${this.message.message}</p>
                </div>
              </div>
            <div class="message-time">${new Date(this.message.send_time).toLocaleString()}</div>
        </div>
        <paper-ripple></paper-ripple>
      </div>
    `;
  }

  closeNotification(event) {
    event.stopPropagation(); // Prevents firing the click event on the card
    this.dispatchEvent(new CustomEvent('notification-close', { detail: this.message, bubbles: true, composed: true }));
    this.remove(); // Removes the element from the DOM
  }

  fireNotificationEvent() {
    // Dispatches a custom event with message data
    this.dispatchEvent(new CustomEvent('notification-message-click', { detail: this.message }));
  }

  connectedCallback() {
    super.connectedCallback();
  }

}

customElements.define('notification-card', NotificationCard);
