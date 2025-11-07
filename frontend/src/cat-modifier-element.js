import { LitElement, html, css } from 'lit';
import '@material/mwc-button';
import '@material/mwc-checkbox';
import '@material/mwc-ripple';
import '@polymer/paper-ripple/paper-ripple.js';

class CatModifierElement extends LitElement {
  static get properties() {
    return {
      modifier: { type: Array },
      selected: { type: Array },
      language: { type: String }
    };
  }

  constructor() {
    super();
    this.modifier = [];
    this.selected = [];
    this.language = 'en';
  }

  static get styles() {
    return css`
      :host {
        display: block;
        max-width: 800px;
        margin-left: 12px;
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
        background-color: pink;
        border-radius: 4px;
        max-height: 30px;
        max-width: 200px;
        min-width: 140px;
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

  updated(changedProps) {
    console.log("cat-modifier-element updata call");
    if (changedProps.has('selected')) {
      const event = new CustomEvent('cat-modifier-updated', {
        detail: { selected: this.selected },
        bubbles: true,
        composed: true,
      });
      this.dispatchEvent(event);
    }
  }

  handleSelected(e) {
    const name = e.target.getAttribute('name');
    const selectedItem = this.modifier.find(item => item.name.en === name);
  
    if (e.target.checked) {
        this.selected.push(selectedItem);
    } else {
      const index = this.selected.findIndex(item => item.name.en === name);
      this.selected.splice(index, 1);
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
      <h2>Modify this item (optional)</h2>
      <mwc-ripple></mwc-ripple>
      <div class="items">
        ${this.modifier.map(item => html`
          <div class="smwc">            
              <mwc-checkbox
                id="${item.name.en}"
                name="${item.name.en}"
                @change="${this.handleSelected}">
              </mwc-checkbox>    
            <label @click="${() => this.toggleCheckbox(item.name.en)}">                   
              ${item.name.en} ${item.price ? '$' + item.price : ''}
            </label>  
            <paper-ripple></paper-ripple>          
          </div>
        `)}
      </div>
      <div class="message"></div>
    `;
  }

}
customElements.define('cat-modifier-element', CatModifierElement);

// usage <modifier-element .modifier="${data.modifier}"></modifier-element>
