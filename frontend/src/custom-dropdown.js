import { LitElement, html, css } from 'lit';

class CustomDropdown extends LitElement {
    static get properties() {
        return {
          options: { type: Array },
          selected: { type: String },
          filteredOptions: { type: Array },
          show: { type: Boolean },
          inputName: { type: String },
        };
      }
  
    static get styles() {
      return css`
        .dropdown-container {          
          display: flex;
          flex-direction: row; /* Align items vertically */
          align-items: baseline; /* Center items vertically */
          position: relative; /* Needed to position dropdown */
          width: 100%; /* Adjust width as needed */
        }

        label {
            height: 36px;
            width: 40%;
            font-size: 18px;
            text-align: left;
            font-weight: bold;
        }

        input {
          background-image: url('/static/images/arrow_dropdown.png');
          background-repeat: no-repeat;
          background-position: right center;
          cursor: pointer; 
          height: 36px;
          width: 60%; /* Input takes full width of container */
          min-width: 60px;
          border: 1px solid #ccc;
          border-radius: 10px;
          font-size: 18px;
          margin-bottom: 8px; /* Space before dropdown */
        }
  
        .dropdown-list {
          position: absolute;
          left: 40%; /* Align to the left of the container */
          top: 44px; /* Position below the input */
          z-index: 1;
          width: 50%; /* Make dropdown width less than input width */
          border: 1px solid #ccc;
          border-radius: 10px;
          box-sizing: border-box;
          max-height: 200px;
          overflow-y: auto;
          background-color: white;
        }
  
        .dropdown-item {
          padding: 8px;
          cursor: pointer;
          background-color: white;
        }

        .dropdown-item:hover {
          background-color: #f0f0f0;
        }
      `;
    }
  
    constructor() {
        super();
        this.options = []; // Default options
        this.filteredOptions = [...this.options];
        this.selected = '';
        this.show = false;
      }
    
      render() {
        return html`
          <div class="dropdown-container">
            <label>${this.inputName}:</label>
            <input type="text" .value="${this.selected}" 
            @input="${this.filterOptions}" 
            @click="${this.showDropdown}" 
            @blur="${this.hideDropdown}" 
            placeholder="Select option">
            <div class="dropdown-list" style="display: ${this.show ? 'block' : 'none'};">
              ${this.filteredOptions.map(
                option => html`<div class="dropdown-item" 
                @click="${() => this.selectOption(option)}">${option}</div>`
              )}
            </div>
          </div>
        `;
      }
    
      filterOptions(e) {
        this.selected = e.target.value;
        if (this.selected.trim() === '') {
          this.options = [];
          this.filteredOptions = [];
        } else {
          this.filteredOptions = this.options.filter(option => option.toLowerCase().includes(this.selected.toLowerCase()));
        }
        this.show = true;
        this.dispatchEvent(new CustomEvent('value-changed', { detail: { value: this.selected } }));
      }
    
      showDropdown() {
        this.filteredOptions = [...this.options];
        this.show = true;
      }

      hideDropdown() {
        // Use setTimeout to delay the hiding, giving time to choose an option
        setTimeout(() => {
            this.show = false;
            this.requestUpdate();
        }, 200); // Delay of 200ms
      }
    
      selectOption(option) {
        this.selected = option;
        this.show = false;
        this.dispatchEvent(new CustomEvent('value-changed', { detail: { value: this.selected } }));
        this.requestUpdate();
    }

      getSelected() {
        return this.selected;
      }
  }
  
  customElements.define('custom-dropdown', CustomDropdown);