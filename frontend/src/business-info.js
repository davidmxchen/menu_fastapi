import { LitElement, html, css } from 'lit-element';

class BusinessInfo extends LitElement {
  static get properties() {
    return {
      businessInfo: { type: Object },
    };
  }

  constructor() {
    super();
    // Default to an empty object. When data is set, it should have a key "business_info".
    this.businessInfo = {};
  }

  static get styles() {
    return css`
      :host {
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100vh;
        font-family: Arial, sans-serif;
        background-color: #f9f9f9;
      }
      .business-info {
        border: 1px solid #ccc;
        padding: 20px;
        background: white;
        border-radius: 8px;
        box-shadow: 0 0 5px rgba(0, 0, 0, 0.2);
        max-width: 600px;
        width: 100%;
        text-align: center;
      }
      .business-info-header {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .business-info img {
        max-height: 2.5em;
        display: block;
      }
      h1 {
        margin: 0;
        font-size: 2em;
      }
      .slogan {
        font-style: italic;
        color: #555;
        margin-bottom: 1em;
      }
      .address, .description, .food-type, .delivery-info, .delivery-area, .phone, .status {
        margin: 10px 0;
      }
      .business-hour {
        margin-top: 20px;
      }
      .business-hour h2 {
        font-size: 1.5em;
        margin-bottom: 10px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 10px;
      }
      th,
      td {
        border: 1px solid #ddd;
        padding: 8px;
        text-align: left;
      }
      th {
        background-color: #f2f2f2;
      }
    `;
  }

  render() {
    if (!this.businessInfo) {
      return html`<p>No business info found</p>`;
    }

    return html`
      <article class="business-info">
        <div class="business-info-header">
          <img src="${this.businessInfo.logo_icon_url}" alt="Logo of ${this.businessInfo.name}" />
          <h1>${this.businessInfo.name}</h1>
        </div>
        <p class="slogan">${this.businessInfo.slogan}</p>
        <div class="address">
          <p>
            ${this.businessInfo.address.street}, ${this.businessInfo.address.city}, ${this.businessInfo.address.state} ${this.businessInfo.address.zip}
          </p>
        </div>
        <p class="description">${this.businessInfo.description}</p>
        <p class="food-type"><strong>Food Type:</strong> ${this.businessInfo.food_type}</p>
        <p class="delivery-info">
          <strong>Delivery:</strong> Minimum $${this.businessInfo.delivery_minimum_amount} within ${this.businessInfo.delivery_distance} miles
        </p>
        <p class="delivery-area">
          <strong>Delivery Areas:</strong> ${Array.isArray(this.businessInfo.delivery_area) 
            ? this.businessInfo.delivery_area.join(', ') 
            : this.businessInfo.delivery_area || ''}
        </p>
        <p class="phone"><strong>Phone:</strong> ${this.businessInfo.phone_number.join(', ')}</p>
        <p class="status"><strong>Open Now:</strong> ${this.businessInfo.is_open_now ? 'Yes' : 'No'}</p>
        <div class="business-hour">
          <h2>Business Hours</h2>
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Open</th>
                <th>Close</th>
              </tr>
            </thead>
            <tbody>
              ${Object.entries(this.businessInfo.business_hour || {}).map(([day, hours]) => {
                if (Array.isArray(hours)) {
                  return hours.map(
                    slot => html`
                      <tr>
                        <td>${day}</td>
                        <td>${slot.open}</td>
                        <td>${slot.close}</td>
                      </tr>
                    `
                  );
                } else {
                  return html`
                    <tr>
                      <td>${day}</td>
                      <td>${hours.open}</td>
                      <td>${hours.close}</td>
                    </tr>
                  `;
                }
              })}
            </tbody>
          </table>
        </div>
      </article>
    `;
  }
}

customElements.define('business-info', BusinessInfo);
