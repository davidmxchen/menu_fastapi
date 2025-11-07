import { LitElement, html, css } from 'lit';

class FavoritesListElement extends LitElement {
  static get styles() {
    return css`
    :host {
        display: block;
        max-width: 600px;
        min-height: 40px;
        border: 1px solid grey; 
        border-radius: 1px;
        padding: 1px;
        background-color: lightgrey;
        margin: 2px;
      }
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
      favorites: { type: Array },
    };
  }

  constructor() {
    super();
    this.favorites = [{
        "address": {
          "zip": "10601",
          "city": "White Plain",
          "street": "23a Mamaroneck Ave.",
          "state": "NY"
        },
        "description": "Dine in, pickup, delivery, catering, bar & liquor",
        "logo_icon_url": "logo_image.jpg",
        
        "food_type": "Seafood Restaurant",
        "delivery_distance": "15",
        "delivery_area": [
          "Flushing, NY 11354",
          "Fresh Med, NY 11356"
        ],
        "business_uuid": "1712b309-8c1e-12e0-91f5-3bd646973586",
        "geo_position": {
          "lat": 40.7681562222,
          "lng": -73.82888896
        },
        "is_open_now": false,
        "togo_type": {
          "delivery": true,
          "pickup": true
        },
        "name": "Cajun Boil",
        "phone_number": ["914-488-6839"],
        "logo_info": {},
        "slogan": "Juicy Seafood",
        "business_id": "Lucky001",
        "delivery_minimum_amount": "35.00"
      }];
  }

  isOpenNow(businessHours) {
    // Same logic as in BusinessListElement
  }

  _handleCardClick(businessId) {
    // Create a custom event with the businessId in the event detail
    const event = new CustomEvent('favorite-card-clicked', { detail: { businessId } });
    // Dispatch the event
    this.dispatchEvent(event);
  }

  render() {
    return html`
      ${this.favorites.map(
        (favorite) => {
            favorite.is_open_now = this.isOpenNow(favorite.business_hour);
            const imageUrl = `./Images?business_id=${favorite.business_id}&image_url=${favorite.logo_icon_url}`;
            return html`
              <div class="card" @click="${() => this._handleCardClick(favorite.business_id)}">
                <img class="card-logo" src="${imageUrl}" alt="${favorite.name} logo" />
                  <div class="card-content">
                      <div class="card-title">${favorite.name}</div>
                      <div>${favorite.address.street}</div>
                      <div>${favorite.address.city}, ${favorite.address.state} ${favorite.address.zip}</div>
                      <div>${favorite.phone_number.join(', ')}</div>
                      <div>${favorite.food_type}</div>
                      <div>${favorite.description}</div>
                  </div>
                  
                  <div class="${favorite.is_open_now ? 'open-status' : 'closed-status'}">
                  ${favorite.is_open_now ? html`<img src="./images/open.png" />` : html`<img src="./images/closed.png" />`}
                  </div>
              </div>           
            `;
        }
      )}
    `;
  }
}

customElements.define('favorites-list-element', FavoritesListElement);
