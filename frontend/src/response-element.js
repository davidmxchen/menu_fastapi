import { LitElement, html, css } from 'lit-element';

class ResponseElement extends LitElement {
    static properties = {
      data: { type: Object }
    };

    static get styles() {
        return css`
        .overlay {
          display: none;
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background-color: rgba(0, 0, 0, 0.5);
          z-index: 999;
        }
        
        .visible.overlay {
          display: block;
        }
    
    
          .popup {
            display: none;
          }

          .visible.popup {
            display: block;
          }

          .container {
            max-width: 400px;
            min-width: 360px;
            margin: 0 auto;
          }   

          label {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin: 0.5rem 0;
          } 
          .section {
            width: 60%;
            padding: 0.5rem;
            font-size: 18px;
            box-sizing: border-box;
            margin-left: 0.5rem;
            border-radius: 4px;
          }
          .selection-item {
            display: flex;
            flex-direction: row;
            align-items: left;
            font-size: 20px;
            gap: 60px;
            padding: 0.5rem;
          }
          button {
            margin-top: 1rem;
            padding: 0.5rem 1rem;
            border-radius: 6px;
            background-color: #0077cc;
            color: white;
            border: 4px;
            cursor: pointer;
            font-size: 20px;
          }
          .popup {
            display: none;
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background-color: white;
            border: 1px solid #ccc;
            border-radius: 4px;
            z-index: 1000;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            padding: 1rem;
            max-height: 80vh; /* Set a maximum height relative to the viewport height */
            overflow-y: auto; /* Make the content scrollable if it overflows the popup vertically */
            width: 100%; /* Set the width to 100% to occupy the full width of its parent */
            max-width: 400px; /* Set a maximum width for the popup */
          }
    
          button.cancel {
            background-color: #ccc;
          }
        `;
      }

      constructor() {
        super();
        this.content = "";
        this.extension = {};
        this.message_from = "";
        this.message_title = "";
        this.message_to = "";
        this.message_type = "";
        this.origin = "";
      }

      openPopup() {    
        this.shadowRoot.querySelector('.popup').classList.add('visible');
        this.shadowRoot.querySelector('.overlay').classList.add('visible');
        console.log("customer-element openPopup() calling, classList is: ", this.shadowRoot.querySelector('.popup').classList);
      }
      
      closePopup() {
        this.shadowRoot.querySelector('.popup').classList.remove('visible');
        this.shadowRoot.querySelector('.overlay').classList.remove('visible');
      }
    
    
      cancelClick() {
        this.closePopup();
        // Dispatch a custom event to close the popup
        this.dispatchEvent(new CustomEvent('popup-closed', {
          bubbles: true,
          composed: true,
        }));
      }

      setData(data){
        console.log("received response data", data);
        this.data = data;
        this.message_type = data.message_type;
        this.message_title = data.message_title;
        
        this.content = data.content;
        this.message_from = data.message_from;
        this.message_to = data.message_to;
      }

      render() {
        return html`
        <div class="overlay" @click="${this.cancelClick}"></div>
    
        <div class="popup">
          <div class="container">
            <h2>Your Order Information:</h2>
            <h3>Response Type: ${this.message_type} </h3>
            <div>${this.message_title}</div>
            <div class="content">${this.content}</div>
            <div>${this.message_from}</div>
            <div>${this.message_to}</dvi>            
          </div>
            <label>
              <button class="cancel" @click="${this.cancelClick}">OK</button>
            </label>
          </div>
        </div>
        `;
      }

    }
  
  customElements.define('response-element', ResponseElement);