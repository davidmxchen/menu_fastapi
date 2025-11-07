import { LitElement, html, css } from 'lit-element';

class AppBar extends LitElement {
  static get properties() {
    return {
      category: { type: Object },
      controlAttribute : { type: Object},
      language: {type: String},
    };
  }

  constructor() {
    super();
    this.category = {};
    this.controlAttribute = {};
    this.language = 'en';
  }

  static get styles() {
    return css `
    .main {
      display: block;
      text-align: center;
      height: 48px;
      overflow: hidden;
    }
    
    .main .title {
      font-size: 16px;
      font-weight: bold;
      line-height: 1.2;
      margin: 0;
    }
    
    .main .description {
      font-size: 12px;
      line-height: 1;
      margin: 0;
    }
    `
  }

  willUpdate(changedProperties) {
    // Before you access this.category.control_attribute, ensure it's valid
    if (!this.category || !this.category.control_attribute) {
      return;
    }
  }

  getAvailableHour() {
    if(this.controlAttribute.available_hour){
      const currentDate = new Date();
      const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const currentDay = daysOfWeek[currentDate.getDay()];  
      const availableHours = this.controlAttribute.available_hour;
      
      if (availableHours && availableHours[currentDay]) {
          const currentDate = new Date();
          const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const currentDay = daysOfWeek[currentDate.getDay()];  
      
          const fromTime = availableHours[currentDay].from;
          const toTime = availableHours[currentDay].to;
          
          // if both empty, return "Not Available Now"
          if(fromTime !== '' || toTime !== '')
            return `${fromTime} - ${toTime}`;
          else
            return `Not Available Now`;
      }
    }
    return '';
  }  

  render() {
    return html`
      <div class="main">
        <div class="title">
          ${this.category && this.category.name
            ? this.category.name[this.language]
            : ''}
        </div>
      <div class="description">${this.category && this.category.description? this.category.description[this.language]: ''}</div>
      <div class="title">${this.getAvailableHour()}</div>
      </div>
    `;
  }
}
customElements.define('app-bar', AppBar);
