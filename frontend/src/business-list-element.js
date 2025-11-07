import { LitElement, html, css } from 'lit-element';

class BusinessListElement extends LitElement {
  static get styles() {
    return css`
      /* Add styles for the element here */
      .card {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px;
        border: 1px solid #ccc;
        border-radius: 5px;
        margin-bottom: 10px;
        background-color: #fff;
      }
      .card-content {
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .card-title {
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 5px;
      }
      .card-logo {
        width: 50px;
        height: 50px;
      }
      .open-status {
        font-size: 14px;
        font-weight: bold;
        color: #4caf50;
        src: url(../images/open.png);
      }
      .closed-status {
        font-size: 14px;
        font-weight: bold;
        color: #f44336;
        src: url(../images/closed.png);
      }
    `;
  }

  static get properties() {
    return {
      business: { type: Array },
    };
  }

  constructor() {
    super();
    this.business = [];
  }

  isOpenNow(businessHours) {
    if (!businessHours || typeof businessHours !== 'object') {
      return false;
    }
  
    const now = new Date();
    const todayIndex = now.getDay();
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = days[todayIndex];
    // We also need yesterday to check if a business opened yesterday and is still open
    const yesterdayName = days[(todayIndex + 6) % 7]; // +6 mod 7 gives us the previous day
    
    const currentTimeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    const [currentHour, currentMinute, currentAmPm] = currentTimeString.split(/[:\s]/);
    const currentTime = new Date(now);
    currentTime.setHours(currentHour % 12 + (currentAmPm === 'PM' ? 12 : 0), currentMinute, 0, 0);
    
    // First check if the business is open based on today's hours
    let dayBusinessHours = businessHours[todayName];
    if (dayBusinessHours) {
      if (!Array.isArray(dayBusinessHours)) {
        dayBusinessHours = [dayBusinessHours];
      }
      
      // Check if any of today's time slots contain the current time
      const isOpenToday = dayBusinessHours.some(({ open, close }) => {
        if (!open || !close) return false;
        
        const [openHour, openMinute, openAmPm] = open.split(/[:\s]/);
        const [closeHour, closeMinute, closeAmPm] = close.split(/[:\s]/);
        
        const openTime = new Date(now);
        openTime.setHours(openHour % 12 + (openAmPm === 'PM' ? 12 : 0), openMinute, 0, 0);
        
        const closeTime = new Date(now);
        closeTime.setHours(closeHour % 12 + (closeAmPm === 'PM' ? 12 : 0), closeMinute, 0, 0);
        
        // If close time is earlier than open time, it means closing is the next day
        if (closeTime <= openTime) {
          closeTime.setDate(closeTime.getDate() + 1);
        }
        
        return currentTime >= openTime && currentTime <= closeTime;
      });
      
      if (isOpenToday) return true;
    }
    
    // If we get here, check if the business opened yesterday and hasn't closed yet
    // (only needed for early morning hours, typically after midnight)
    if (currentHour < 12 && currentAmPm === 'AM') {
      let yesterdayHours = businessHours[yesterdayName];
      if (yesterdayHours) {
        if (!Array.isArray(yesterdayHours)) {
          yesterdayHours = [yesterdayHours];
        }
        
        return yesterdayHours.some(({ open, close }) => {
          if (!open || !close) return false;
          
          const [openHour, openMinute, openAmPm] = open.split(/[:\s]/);
          const [closeHour, closeMinute, closeAmPm] = close.split(/[:\s]/);
          
          // If close time is earlier than open time in terms of hour:minute, and current time is early AM
          // then the business might have opened yesterday and still be open
          if ((closeHour < openHour || (closeHour === openHour && closeMinute < openMinute)) || 
              (closeAmPm === 'AM' && openAmPm === 'PM')) {
            
            const openTime = new Date(now);
            openTime.setDate(openTime.getDate() - 1); // Yesterday
            openTime.setHours(openHour % 12 + (openAmPm === 'PM' ? 12 : 0), openMinute, 0, 0);
            
            const closeTime = new Date(now);
            closeTime.setHours(closeHour % 12 + (closeAmPm === 'AM' ? 0 : 12), closeMinute, 0, 0);
            
            return currentTime <= closeTime;
          }
          return false;
        });
      }
    }
    
    return false;
  }
  
  
  _handleCardClick(businessId) {
    // Create a custom event with the businessId in the event detail
    const event = new CustomEvent('business-card-clicked', { detail: { businessId } });
    // Dispatch the event
    this.dispatchEvent(event);
  }
  

  render() {

    return html`

    ${this.business.map(
        (business) => {
            business.is_open_now = this.isOpenNow(business.business_hour);
            const imageUrl = `${business.logo_icon_url}`;
            return html`
              <div class="card" @click="${() => this._handleCardClick(business.business_id)}">
                <img class="card-logo" src="${imageUrl}" alt="${business.name} logo" />
                  <div class="card-content">
                      <div class="card-title">${business.name}</div>
                      <div>${business.address.street}</div>
                      <div>${business.address.city}, ${business.address.state} ${business.address.zip}</div>
                      <div>${business.phone_number.join(', ')}</div>
                      <div>${business.food_type}</div>
                      <div>${business.description}</div>
                  </div>
                  
                  <div class="${business.is_open_now ? 'open-status' : 'closed-status'}">
                  ${business.is_open_now ? html`<img src="./images/open.png" />` : html`<img src="./images/closed.png" />`}


                  </div>
              </div>           
            `;
        }

    )}

    `;
  }


}

customElements.define('business-list-element', BusinessListElement);
