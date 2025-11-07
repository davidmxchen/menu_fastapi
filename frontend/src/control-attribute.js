import { LitElement, html, css } from 'lit-element';

class ControlAttribute extends LitElement {
  static get properties() {
    return {
      controlAttribute: { type: Object },
    };
  }

  constructor() {
    super();
    this.controlAttribute = {};
    this.availableHours = {
        "Monday": {
          "from": "11:00 AM",
          "to": "3:00 PM"
        },
        "Thursday": {
          "from": "11:00 AM",
          "to": "3:00 PM"
        },
        "Friday": {
          "from": "11:00 AM",
          "to": "3:00 PM"
        },
        "Holiday": {
          "from": "12:00pm",
          "to": "2:00pm"
        },
        "Sunday": {
          "from": "12:00pm",
          "to": "2:00pm"
        },
        "Wednesday": {
          "from": "11:00 AM",
          "to": "3:00 PM"
        },
        "Tuesday": {
          "from": "11:00 AM",
          "to": "3:00 PM"
        },
        "Saturday": {
          "from": "11:00 AM",
          "to": "3:00 PM"
        }
      
    };
  }

  static get styles() {
    return css`
      :host {
        display: block;
      }
      .title {
        text-align: center;
        font-weight: bold;
        font-size: 1.5em;
        margin-bottom: 1em;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      th,
      td {
       
        padding: 8px;
        text-align: left;
      }
      th {
        background-color: #f2f2f2;
      }
    `;
  }

  connectedCallback() {
    console.log("control-attribute init");
    super.connectedCallback();
    this.fetchData();
  }

  async fetchData() {
    try {
      const response = await fetch('resource/menu.json');
      const data = await response.json();
      console.log(data.root.category[0]);
      this.controlAttribute = data.root.category[0].control_attribute;
      console.log(this.controlAttribute);
      console.log(this.controlAttribute.available_hour);
      this.availableHours = this.controlAttribute.available_hour;

      this.getBusinessHour("Monday");
    } catch (error) {
      console.error(error); 
    }
  }

  willUpdate(){
    console.log("receive controlattr: ", this.controlAttribute);
    if(this.controlAttribute.available_hour){
        this.availableHours = this.controlAttribute.available_hour;
        console.log(this.availableHours);
    } else {
        console.log("There is no business hour set in control attribute");
        this.availableHours = {};
    }    
    
  }

  // get business hour for the day such as '11:00am - 3:00pm'
  getAvailableHour() {
    if (this.availableHours[currentDay]) {
        const currentDate = new Date();
        const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const currentDay = daysOfWeek[currentDate.getDay()];  
    
        const fromTime = this.availableHours[currentDay].from;
        const toTime = this.availableHours[currentDay].to;
        return `${fromTime} - ${toTime}`;
    }
  
    return '';
  }  

  updated(){
    console.log("in updated, current time is available? ", this.isAvailableNow());
    console.log("current business hour: ", this.getBusinessHour());
  }

  // Check if current time is on the business hour, that is between from and to.
  isAvailableNow() {
    const currentTime = new Date();
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const currentDay = daysOfWeek[currentTime.getDay()];

    if (this.availableHours[currentDay]) {
      const fromTime = new Date(currentTime);
      const [fromHour, fromMinute] = this.availableHours[currentDay].from.split(/[:\s]+/).map(Number);
      fromTime.setHours(fromHour + (this.availableHours[currentDay].from.includes('PM') && fromHour !== 12 ? 12 : 0), fromMinute, 0);

      const toTime = new Date(currentTime);
      const [toHour, toMinute] = this.availableHours[currentDay].to.split(/[:\s]+/).map(Number);
      toTime.setHours(toHour + (this.availableHours[currentDay].to.includes('PM') && toHour !== 12 ? 12 : 0), toMinute, 0);
  
      return currentTime >= fromTime && currentTime <= toTime;
    }
  
    return false;
  }

  hasAvailableHour(){
    return this.availableHours ? true : false;
  }
  

  render() {
    return html`
    <div class="title">Available Hour</div>
      <table>
        <thead>
          <tr>
            <th>Day</th>
            <th>From - To</th>
          </tr>
        </thead>
        <tbody>
          ${this.controlAttribute.available_hour?Object.entries(this.controlAttribute.available_hour).map(([day, hours]) => {
            return html`
              <tr>
                <td>${day}</td>
                <td>${hours.from} -${hours.to} </td>
              </tr>
            `;
          }): ''}
        </tbody>
      </table>
    `;
  }
}

customElements.define('control-attribute', ControlAttribute);
