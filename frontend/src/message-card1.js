import { LitElement, html, css } from 'lit';

class MessageCard1 extends LitElement {
  // Define the properties
  static properties = {
    message: { type: Object }, // Changed from String to Object
    editAllowed: { type: Boolean }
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

    .message-card img {
      align-self: flex-start;
      margin-bottom: auto;
      width: 24px;
      height: 24px;
      border-radius: 50%;
    }
  
    .message-info h2 {
        margin: 4px 0;
        font-size: 16px;
        font-weight: bold;
    }
  
    .message-info p {
        overflow: hidden; /* Hide overflow */
        text-overflow: ellipsis; /* Show ellipsis for overflow */
        display: -webkit-box;
        -webkit-line-clamp: 2; /* Number of lines you want to display */
        -webkit-box-orient: vertical;
        margin: 4px 0;
        font-size: 14px;
        text-align: left;
    }
    
    .message-time {
        align-self: flex-end;
        font-size: 12px;
        color: #888;
    }

    #mwc {
        position: relative;
        display: inline-block;
        
        padding: 4px;
      margin: 4px;
      background-color: loghtblue;
      border-radius: 8px;
      cursor: pointer;
      user-select: none;
      overflow: hidden;
      max-width: 600px;
      min-height: 30px;
      height: 100px; /* Fixed height for the card */
      width: calc(100% - 20px); /* Adjust width to account for margin */
      box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2); /* Card-like shadow */ 
      }
      
      /* fallback */
      @font-face {
        font-family: 'Material Symbols Outlined';
        font-style: normal;
        font-weight: 100 700;
        src: url(https://fonts.gstatic.com/s/materialsymbolsoutlined/v160/kJEhBvYX7BgnkSrUwT8OhrdQw4oELdPIeeII9v6oFsI.woff2) format('woff2');
      }
  
      .material-symbols-outlined {
        font-family: 'Material Symbols Outlined';
        font-weight: normal;
        font-style: normal;
        font-size: 24px;
        line-height: 1;
        letter-spacing: normal;
        text-transform: none;
        display: inline-block;
        white-space: nowrap;
        word-wrap: normal;
        direction: ltr;
        -webkit-font-feature-settings: 'liga';
        -webkit-font-smoothing: antialiased;
      }
  
      .close-icon, .new-label, .delete-label, .edit-label {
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

      .edit-label {
          right: 15px;
          color: green;
      }

      .delete-label {
          right: 5px;
          color: red;
      }

      .message-body {
        display: flex;
        align-items: start;
      }

      .spaced {
        margin-right: 10px;
      }

      .message-body img {
          flex: 0 0 auto;
          width: auto;
          min-width: 36px;
          max-width: 20%;
          height: auto;
          margin-right: 10px; /* Adjust as needed */
      }
      
      .message-body .message-info {
          flex: 1;
      }
    /* Additional styles can be added here */
  `;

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
      message_status: "read",
      data: "some-url",
      sender_avatar: "https://www.w3schools.com/howto/img_avatar.png",
      replies: []
    };
    this.editAllowed = false;
  }

  // Render function to define the HTML structure
  render() {
    return html`
      <div id="mwc">
          <div class="message-card">    
            <span class="material-symbols-outlined close-icon" @click="${this.deleteMessage}">
              cancel
            </span>
              ${this.editAllowed ? html`<span class="material-symbols-outlined edit-label spaced" @click="${this.editMessage}">edit</span>` : 
              html`              
                  ${this.message.message_status === "read" ? html`<span class="material-symbols-outlined new-label spaced">check</span>` :
                      (this.message.message_status === "deleted" ? html`<span class="material-symbols-outlined delete-label spaced">delete</span>` :
                        html`<span class="material-symbols-outlined new-label spaced">fiber_new</span>`)
                    }  
                 `}
                 
            <div class="message-body" @click="${this.responseMessage}">                
                <img src="${this.message.sender_avatar}" alt="Avatar of ${this.message.sender_name}">
                <div class="message-info">
                    <h2>${this.message.title}</h2>
                    <p>${this.message.message}</p>
                </div>
                <div class="message-time">${new Date(this.message.send_time).toLocaleString()}</div>
            </div>
          </div>
        <paper-ripple></paper-ripple>
      </div>
    `;
  }

  deleteMessage(event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('delete-message-card', { detail: this.message, bubbles: true, composed: true }));
    // also remove the message from the list
    this.remove();
    console.log("Delete message pressed: " + this.message);
  }

  responseMessage(event) {
    event.stopPropagation();
    if (this.editAllowed) {
      this.dispatchEvent(new CustomEvent('edit-message-card', { detail: this.message, bubbles: true, composed: true }));
    } else {
      this.dispatchEvent(new CustomEvent('response-message-card', { detail: this.message, bubbles: true, composed: true }));
    }
    console.log("Response message pressed: " + this.message);

  }

  editMessage(event) {
    event.stopPropagation();
    this.dispatchEvent(new CustomEvent('edit-message-card', { detail: this.message, bubbles: true, composed: true }));
    console.log("Edit message pressed: " + this.message);
  }

  connectedCallback() {
    super.connectedCallback();
  }

}

// Register the custom element
customElements.define('message-card1', MessageCard1);
