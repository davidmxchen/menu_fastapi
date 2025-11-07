import { LitElement, html, css } from 'lit';

import '@material/mwc-button';
import '@material/mwc-checkbox';
import '@material/mwc-ripple';
import '@polymer/paper-ripple/paper-ripple.js';

class SelectionElement extends LitElement {
  static get properties() {
    return {
      selection: { type: Array },
      selected: { type: String },
      language: { type: String }
    };
  }

  constructor() {
    super();
    this.selection = [];
    this.selected = '';
    this.language = 'en';
  }

  static get styles() {
    return css`
      :host {
        display: block;
        max-width: 800px;
        margin: 0 auto;
        padding: 10px;
      }
      .selection {
        display: flex;
        flex-wrap: wrap; /*flex-direction: column;*/
        gap: 4px;
      }
      .selection-item {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 10px;
      }
      .sub-selection {
        gap: 10px;
        margin-left: 20px;
        border: 1px solid #ccc;
      }
      .name {
        font-size: 18px;
        font-weight: bold;
        padding: 12px;
      }
      .description {
        font-size: 14px;
      }

      .container {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }

      .section {
        display: block;
        border: 1px solid grey; 
        border-radius: 1px;
        padding: 12px;
        margin: 6px;
      }

      .title {
        display: block;
        padding: 12px;
        font-size: 18px;
        min-width: 240px;
        min-height: 30px;
        font-weight: 600;        
      }

      .mwc {
        position: relative;
        padding: 6px;
        background-color: #6200ee;
        color: #fff;
        border-radius: 4px;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        display: block;
        min-width: 160px;
        max-width: 200px;
        min-height: 30px;
      }

      .smwc {
        position: relative;
        display: inline-block;
        margin: 4px;
        padding: 6px;
        background-color: pink;
        color: #fff;
        border-radius: 4px;
        cursor: pointer;
        user-select: none;
        overflow: hidden;
        display: block;
        max-width: 140px;
        min-width: 120px;
        min-height: 30px;
      }
    `;
  }

  updated(changedProperties) {
    if (changedProperties.has('selected')) {
      this.dispatchEvent(
        new CustomEvent('selection-changed', {
          detail: { selected: this.selected },
          bubbles: true,
          composed: true,
        }),
      );
    }
  }

  selectItem(name) {
    const selectedItem = this.selection.find(item => item.name.en === name);
    if (selectedItem) {
      this.selected = selectedItem;    
    } else {
      console.log('You must select exactly one item.');
    }
  }  

  _onRadioChange(e, selectedSubItem) {
      if(this.selected){
        this.selected.sub_item = selectedSubItem;
      }
  }

  render() {
    return html`
      <div class="name">Select Only One</div>
      <div class="selection">
        ${this.selection.map(
          (item) => html`
          ${item.selection
            ? html`
                <div class="section">
                    
                        <div class="mwc">                          
                          <div class="selection-item">
                              <input
                                type="radio"
                                id="${item.name[this.language] }"
                                name="selection"
                                .value="${item.name[this.language] }"
                                @change="${() => this.selectItem(item.name[this.language] )}"
                                ?checked="${this.selected === item.name[this.language] }"
                              />
                            <label for="${item.name[this.language] }">
                              <div class="name">${item.name[this.language] } ${item.price ? '$' + item.price : ''}</div>
                              <div class="description">${item.description ? item.description[this.language] : '' }</div>                    
                            </label>
                            <paper-ripple></paper-ripple>
                          </div>
                        </div>
                  
                      <div class="container">
                        ${item.selection.map(
                          (subItem) => html`
                          <div class="smwc">
                            <label>
                              <input
                                type="radio"
                                name="${item.name.en}"
                                @change="${(e) => this._onRadioChange(e, subItem)}"
                              />
                              ${subItem.name.en} ${subItem.price ? "$" + subItem.price : ""}
                            </label>
                            <paper-ripple></paper-ripple>
                          </div>
                          `,
                        )}
                      </div>
                  </div>
              `
            : html`
              
                  <div class="mwc">
                    <div class="selection-item">
                      <input
                        type="radio"
                        id="${item.name[this.language] }"
                        name="selection"
                        .value="${item.name[this.language] }"
                        @change="${() => this.selectItem(item.name[this.language] )}"
                        ?checked="${this.selected === item.name[this.language] }"
                      />
                      <label for="${item.name[this.language] }">
                        <div class="name">${item.name[this.language] } ${item.price ? '$' + item.price : ''}</div>
                        <div class="description">${item.description ? item.description[this.language] : '' }</div>
                      </label>
                    </div>
                    <paper-ripple></paper-ripple>
                  </div>
              
                    `}
          `,
        )}
      </div>
    `;
  }
}

customElements.define('selection-element', SelectionElement);
