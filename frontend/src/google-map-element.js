import { LitElement, html, css } from 'lit';

class GoogleMapElement extends LitElement {
  static get properties() {
    return {
      businessInfo: { type: Object }
    };
  }

  static get styles() {
    return css`
      :host {
        display: block;
        height: 500px;
        width: 100%;
      }

      #map {
        height: 800px; /* The height is 400 pixels */
        width: 100%; /* The width is the width of the web page */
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
      delivery_minimum_amount: ""
    };

    const geoPositions = [
      { lat: 40.712766, lng: -74.002334 },
      { lat: 40.712666, lng: -74.002434 },
      { lat: 40.712566, lng: -74.002534 },
      { lat: 40.712466, lng: -74.002634 },
      { lat: 40.712366, lng: -74.002734 },
      { lat: 40.713766, lng: -74.002834 },
      { lat: 40.714766, lng: -74.002934 },
      { lat: 40.715766, lng: -74.003334 },
      { lat: 40.716766, lng: -74.003434 },
      { lat: 40.717766, lng: -74.003534 },
    ];

  }

  connectedCallback() {
    console.log("google-map-element init");
    super.connectedCallback();
    this.fetchData();

    // should not remove this part
    // const apiKey = 'AIzaSyAYopLO-VdP_97fzpJSfryN76Vgi8CFOn4';
    // const script = document.createElement('script');
    //script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyAYopLO-VdP_97fzpJSfryN76Vgi8CFOn4 & callback=initMap`;
    // document.head.appendChild(script);
    window.initMap = () => {
      this.renderMap();
    };
    //  google.maps.event.addListenerOnce(this.map, 'tilesloaded', () => {
    //      this.dispatchEvent(new CustomEvent('map-ready'));
    //  });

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

  updated(changedProperties) {
    super.updated(changedProperties);
    //  if (changedProperties.has("businessInfo")) {
    //    this.renderMap();
    //  }
  }

  render() {
    return html``;
  }

  renderMap() {
    //const geo_position = { "lat": 40.7681562222, "lng": -73.82888896 };
    const map = new google.maps.Map(document.getElementById("map"), {
      center: { lat: 40.712766, lng: -74.002334 },
      zoom: 16
    });

    const geoPositions = [
      { lat: 40.712766, lng: -74.002334, name: "Business 1", url: "https://www.business1.com" },
      { lat: 40.712666, lng: -74.002434, name: "Business 2", url: "https://www.business1.com"  },
      { lat: 40.712566, lng: -74.002534, name: "Business 3", url: "https://www.business1.com"  },
      { lat: 40.712466, lng: -74.002634, name: "Business 4", url: "https://www.business1.com"  },
      { lat: 40.712366, lng: -74.002734, name: "Business 5", url: "https://www.business1.com"  },
      { lat: 40.713766, lng: -74.002834, name: "Business 6", url: "https://www.business1.com"  },
      { lat: 40.714766, lng: -74.002934, name: "Business 7", url: "https://www.business1.com"  },
      { lat: 40.715766, lng: -74.003334, name: "Business 8", url: "https://www.business1.com"  },
      { lat: 40.716766, lng: -74.003434, name: "Business 9", url: "https://www.business1.com"  },
      { lat: 40.717766, lng: -74.003534, name: "Business 10", url: "https://www.business1.com"  },
    ];

    const markers = geoPositions.map((position) => {
      const marker = new google.maps.Marker({
        position,
        map,
        icon: {
          url: "./images/marker-icon.png",
          anchor: new google.maps.Point(16, 16),
        },
      });

      marker.setIconSizeBasedOnDistance = function () {
        const center = map.getCenter();
        const distance = google.maps.geometry.spherical.computeDistanceBetween(
          center,
          marker.getPosition()
        );
        const maxDistance = 1000;
        const maxIconSize = 48;
        const minIconSize = 16;
        const scaleFactor = 1 - Math.min(distance / maxDistance, 1);
        const iconSize = minIconSize + (maxIconSize - minIconSize) * scaleFactor;
        marker.setIcon({
          url: "./images/marker-icon.png",
          anchor: new google.maps.Point(iconSize / 2, iconSize / 2),
          scaledSize: new google.maps.Size(iconSize * 2 / 3, iconSize),
        });
      };

      marker.setIconSizeBasedOnDistance();

      // Add business info and link to the popup
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div>
            <h3>${position.name}</h3>
            <a href="${position.url}" target="_blank">Visit Website</a>
          </div>
        `,
      });

      // Add a click event listener to show the popup when the marker is clicked
      marker.addListener("click", () => {
        if (infoWindow.getMap() === null || infoWindow.getMap() === undefined) {
          infoWindow.open(map, marker);
        } else {
          infoWindow.close();
        }
      });


      return marker;
    });

    map.addListener("bounds_changed", () => {
      markers.forEach((marker) => {
        const markerPosition = marker.getPosition();
        if (map.getBounds().contains(markerPosition)) {
          marker.setIconSizeBasedOnDistance();
          marker.setMap(map);
        } else {
          marker.setMap(null);
        }
      });
    });

  }

}

customElements.define("google-map-element", GoogleMapElement);
