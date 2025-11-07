import { LitElement, html, css } from 'lit';
import '@material/mwc-button';
import '@material/mwc-checkbox';
import '@material/mwc-ripple';
import '@polymer/paper-ripple/paper-ripple.js';

class ChoiceElement extends LitElement {
  static get styles() {
    return css`
      .container {
        display: flex;
        justify-content: center;
        align-items: center;
        width: 100%;
      }
      .list-container {
        display: flex;
        align-items: center;
        gap: 4px;
        width: 100%;
      }
      ul {
        list-style-type: none;
        padding: 12px;
        margin-left: 12px;
        border: 1px solid black;
        width: calc(50% - 35px);
        height: 240px;
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        overflow: auto;
      }
      li {
        cursor: pointer;
        padding: 4px;
        margin: 4px;
      }
      .arrow {
        display: inline-block;
        width: 0;
        height: 0;
        border-top: 5px solid transparent;
        border-bottom: 5px solid transparent;
        border-left: 10px solid currentColor;
        margin: 0 10px;
      }

      .smwc {
        position: relative;
        display: inline-block;
        margin: 4px;
        padding: 6px;
        background-color: #6200ee;
        color: white;
        border-radius: 4px;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        display: block;
        max-width: 160px;
        min-width: 140px;
        min-height: 30px;
      }


      .items {
        display: flex;
        flex-wrap: wrap;
        gap: 1px;
      }

      .item {
        display: flex;
        align-items: center;
        margin: 2px;
        /* Add custom styles for .item here */
        padding: 8px;
        background-color: #6200ee;
        color: white;
        border-radius: 4px;
        max-height: 30px;
        max-width: 200px;
        min-width: 140px;
      }

      mwc-checkbox {
        --mdc-theme-primary: green; /* Change the primary color of the checkbox */
      }

      input[type="checkbox"] {
        margin-right: 5px;
      }

      .message {
        margin-top: 10px;
        color: red;
      }
    `;
  }

  static get properties() {
    return {
      choice: { type: Object },
      selectedItems: { type: Array },
      language: { type: String }
    };
  }

  constructor() {
    super();
    this.choice = {
        number: 2,
        item: [],
        choice_type: 'FIXED_TO',
    };
    this.selectedItems = [];
    this.language = 'en';
  }

  willUpdate(){
    console.log("check choice data:", this.choice);
  }

  handleItemClick(item) {
    if (this.choice.choice_type === 'FIXED_TO' || this.choice.choice_type === 'UP_TO') {
      if (this.selectedItems.length >= this.choice.number) {
        this.selectedItems.shift(); // pop off top.
      }
    }
    this.selectedItems = [...this.selectedItems, item];
  }

  handleSelected(e) {
    const name = e.target.getAttribute('name');
    const selectedItem = this.choice.item.find(item => item.name.en === name);
  
    if (e.target.checked) {
      if (this.choice.choice_type === 'FIXED_TO' && this.selectedItems.length === this.choice.number) {
        e.target.checked = false;
        const msg = this.shadowRoot.querySelector('.message');
        msg.textContent = `You can only choose up to ${this.choice.number} items.`;
        setTimeout(() => {
          msg.textContent = '';
        }, 2000);
      } else {
        this.selectedItems.push(selectedItem);
      }
    } else {
      const index = this.selectedItems.findIndex(item => item.name.en === name);
      this.selectedItems.splice(index, 1);
    }  
  }

  toggleCheckbox(checkboxId) {
    const checkbox = this.shadowRoot.getElementById(checkboxId);
    checkbox.checked = !checkbox.checked;
    // Manually trigger the change event
    checkbox.dispatchEvent(new Event('change'));
  }
 
  render() { 
    return html`
        <h2>Choose ${this.choice.number} of the following items</h2>
        ${this.choice_type === 'ALL'? html`
        
            <mwc-ripple></mwc-ripple>
            <div class="items">
                ${this.choice.item.map(item => html`
                <div class="item">            
                    <mwc-checkbox
                        id="${item.name[this.language]}"
                        name="${item.name[this.language]}"
                        @change="${this.handleSelected}">
                    </mwc-checkbox>    
                    <label @click="${() => this.toggleCheckbox(item.name[this.language])}">                   
                    ${item.name[this.language]} ${item.price ? '$' + item.price : ''}
                    </label>            
                </div>
                `)}
            </div>
            <div class="message"></div>
        
        `: html`
                <div class="container">
                    <div class="list-container">
                        <ul>
                            ${this.choice.item.map(
                            (item) => html`
                                <div class="smwc" @click=${() => this.handleItemClick(item)}>

                                    <li >
                                    ${item.name[this.language]}
                                    </li>

                                    <paper-ripple></paper-ripple>
                                </div>
                            `,
                            )}
                        </ul>
                        <span class="arrow"></span>
                        <ul>
                            
                                ${this.selectedItems.map(
                                (item) => html`
                                <div class="smwc">
                                    <li>${item.name[this.language]}</li>
                                    <paper-ripple></paper-ripple>
                                </div>    
                                `,
                                )}
                            
                        </ul>
                    </div>
                </div>
        
        `}
        
    `;
  }
}

customElements.define('choice-element', ChoiceElement);
