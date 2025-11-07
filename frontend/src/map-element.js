import { LitElement, html, css } from 'lit';
import * as L from 'leaflet';

export class MapElement extends LitElement {
  static get properties() {
    return {
      businessInfo: { type: Object },
      map: { type: Object },
      icon: { type: Object },
    };
  }

  static get styles() {
    return css`
      #map {
        height: 400px;
        width: 100%;
      }
    `;
  }

  constructor() {
    super();
    this.businessInfo = {
        address: {
          zip: "",
          city: "",
          street: "",
          state: ""
        },
        description: "",
        logo_icon_url: "",
        food_type: "",
        delivery_distance: "",
        delivery_area: [],
        business_uuid: "",
        geo_position: {
          latitude: 0,
          longitude: 0
        },
        is_open_now: false,
        togo_type: {
          delivery: false,
          pickup: false
        },
        name: "",
        phone_number: [],
        slogan: "",
        business_id: "",
        delivery_minimum_amount: "15"
      };
    this.map = null;
    this.icon = '../images/marker_green.jpg';
  }

  render() {
    return html`
        <link rel="stylesheet" href="css/leaflet.css">
      <div id="map"></div>
    `;
  }

  firstUpdated() {
    this.fetchData().then(() => this.renderMap());
  }

  connectedCallback() {
    console.log("map-element init");
    super.connectedCallback();
    this.fetchData();
  }

  async fetchData() {
    try {
      const response = await fetch('resource/business-info.json');
      const data = await response.json();
      console.log(data);
      this.businessInfo = data.business_info;
      console.log(this.businessInfo);
    } catch (error) {
      console.error(error); 
    }
  }

  renderMap() {
    const { latitude, longitude } = this.businessInfo.geo_position;

    // Create a new map centered on the business's location
    const element = this.shadowRoot.getElementById('map');
    this.map = L.map(element).setView([latitude, longitude], 15);

    // Add an OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);

    // Add a marker for the business's location
    this.icon = L.icon({
      iconUrl: '../images/marker_green.jpg',
      iconSize: [38, 38],
      iconAnchor: [19, 38],
      popupAnchor: [0, -38],
    });
    L.marker([latitude, longitude], { icon: this.icon }).addTo(this.map)
      .bindPopup(`<b>${this.businessInfo.name}</b><br>${this.businessInfo.address.street}<br>${this.businessInfo.address.city}, ${this.businessInfo.address.state} ${this.businessInfo.address.zip}`);
  }
}
customElements.define('map-element', MapElement);
