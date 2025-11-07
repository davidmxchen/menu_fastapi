 // open_street_map.js
 /*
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
*/

  let markers = [];
  const map = L.map('map').setView([0, 0], 16);
  
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors, ' +
      '<a href="https://creativecommons.org/licenses/by-sa/2.0/">CC-BY-SA</a>, ' +
      'Imagery © <a href="https://www.mapbox.com/">Mapbox</a>',
    maxZoom: 19,
  }).addTo(map);  

/*
  markers = geoPositions.map((position) => {
  console.log("Adding markers");
    const marker = L.marker(position).addTo(map);
    marker.setIconSizeBasedOnDistance = function () {
      center = map.getCenter();
      const distance = map.distance(center, position);
      const maxDistance = 1000; // You can adjust this value based on your preference
      const maxIconSize = 48;
      const minIconSize = 16;
      const scaleFactor = 1 - Math.min(distance / maxDistance, 1);
      const iconSize = minIconSize + (maxIconSize - minIconSize) * scaleFactor;
      marker.setIcon(
        L.icon({
          iconUrl: "./images/marker-icon.png",
          iconSize: [iconSize*2/3, iconSize],
          iconAnchor: [iconSize / 2, iconSize / 2],
        })
      );
    };
    marker.setIconSizeBasedOnDistance();
    marker.bindPopup(`<h2>${position.name}</h2><p><a href="${position.website}">Website</a></p>`);
  
    return marker;
  });
  */

  // Create a custom marker icon
  const userIcon = L.divIcon({
    className: 'user-icon', // Add this line
    html: `<div class="user-icon" style="background-image: url('../images/marker_megenta.jpg')"></div>`,
 
    iconSize: [25, 41], // size of the icon
    iconAnchor: [12, 41], // point of the icon which will correspond to marker's location
    popupAnchor: [1, -34] // point from which the popup should open relative to the iconAnchor
  });
  
  const businessIcon = L.icon({
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [0, -35]
  }); 

map.on("moveend", () => {
  // Get the center geo-position of the map
  const center = map.getCenter();
  const serverUrl = `http://34.118.137.241:8080/SIMessageServer/LocationServlet?appType=web&latitude=${center.lat}&longitude=${center.lng}`;
  console.log("Url with user geo:", serverUrl);
  const proxyUrl = 'http://localhost:8080/'; // CORS Anywhere server URL
  const url = proxyUrl + serverUrl;
  
  // Send the geo-position to the server
  fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  })
    .then((response) => response.json())
    .then((data) => {
      console.log("data.business of response, should be a list of business==>", data.business);
      // Remove old markers from the map
      markers.forEach((marker) => map.removeLayer(marker));
  console.log("check marks ", markers);
      // Update markers with the new list of geoPositions
      markers = data.business.map((position) => {
        console.log("data of position", position);
        const nPosition = {};
        nPosition.lat = position.geo_position.latitude;
        nPosition.lng = position.geo_position.longitude;
        nPosition.name = position.name;
        nPosition.business_id = position.business_id;
        console.log("tranformed pos==>", nPosition);
        const marker = L.marker([nPosition.lat, nPosition.lng]).addTo(map).bindPopup('Business is Here')
        .on("click", () => {
          console.log("business clicked");
            const showBusiness = document.querySelector("#showBusiness");
            showBusiness.name = nPosition.name;
            showBusiness.businessId = nPosition.business_id;
            showBusiness.description = nPosition.description;
            showBusiness.images = nPosition.images;
            //showBusiness.style.bottom = "0";

            showBusiness.classList.add('visible');
            showBusiness.classList.remove('hide');
          });
        
        return marker;
      });
      // Update the markers' visibility and icon size based on the new positions
      markers.forEach((marker) => {
        const markerLatLng = marker.getLatLng();
        if (map.getBounds().contains(markerLatLng)) {
          marker.setIconSizeBasedOnDistance = function () {
            center = map.getCenter();
            const distance = map.distance(center, position);
            const maxDistance = 1000; // You can adjust this value based on your preference
            const maxIconSize = 48;
            const minIconSize = 16;
            const scaleFactor = 1 - Math.min(distance / maxDistance, 1);
            const iconSize = minIconSize + (maxIconSize - minIconSize) * scaleFactor;
            marker.setIcon(
              L.icon({
                iconUrl: "./images/marker-icon.png",
                iconSize: [iconSize*2/3, iconSize],
                iconAnchor: [iconSize / 2, iconSize / 2],
              })
            );
          };
          marker.setIconSizeBasedOnDistance();
          if (!map.hasLayer(marker)) {
            marker.addTo(map);
          }
        } else {
          if (map.hasLayer(marker)) {
            map.removeLayer(marker);
          }
        }
      });
    })
    .catch((error) => {
      //console.error("Error fetching new geoPositions:", error);
    });
});
 
async function fetchBusinessList(lat, lng) {
  const serverUrl = `http://34.118.137.241:8080/SIMessageServer/LocationServlet?appType=web&latitude=${lat}&longitude=${lng}`;
  console.log("Url with user geo:", serverUrl);
  const proxyUrl = 'http://localhost:8080/'; // CORS Anywhere server URL
  const url = proxyUrl + serverUrl;
 
  // Send the geo-position to the server
  fetch(url, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  })
    .then((response) => response.json())
    .then((data) => {
      console.log("data.business of response, should be a list of business==>", data.business);
      // Remove old markers from the map
   //   markers.forEach((marker) => map.removeLayer(marker));

      // Update markers with the new list of geoPositions
      markers = data.business.map((position) => {
        const nPosition = {};
        nPosition.lat = position.geo_position.latitude;
        nPosition.lng = position.geo_position.longitude;
        nPosition.name = position.name;
        nPosition.business_id = position.business_id;
        const marker = L.marker([nPosition.lat, nPosition.lng]).addTo(map).bindPopup('Business Here')
        .on("click", () => {
            const showBusiness = document.querySelector("#showBusiness");
            showBusiness.name = nPosition.name;
            showBusiness.businessId = nPosition.business_id;
            showBusiness.description = nPosition.description;
            showBusiness.images = nPosition.images;
            

            showBusiness.classList.add('visible');
            showBusiness.classList.remove('hide');
          });
        
        return marker;
      });

      // Update the markers' visibility and icon size based on the new positions
      markers.forEach((marker) => {
        const markerLatLng = marker.getLatLng();
        if (map.getBounds().contains(markerLatLng)) {
          marker.setIconSizeBasedOnDistance = function () {
            center = map.getCenter();
            const distance = map.distance(center, position);
            const maxDistance = 1000; // You can adjust this value based on your preference
            const maxIconSize = 48;
            const minIconSize = 16;
            const scaleFactor = 1 - Math.min(distance / maxDistance, 1);
            const iconSize = minIconSize + (maxIconSize - minIconSize) * scaleFactor;
            marker.setIcon(
              L.icon({
                iconUrl: "./images/marker-icon.png",
                iconSize: [iconSize*2/3, iconSize],
                iconAnchor: [iconSize / 2, iconSize / 2],
              })
            );
          };
          marker.setIconSizeBasedOnDistance();
          if (!map.hasLayer(marker)) {
            marker.addTo(map);
          }
        } else {
          if (map.hasLayer(marker)) {
            map.removeLayer(marker);
          }
        }
      });
    })
    .catch((error) => {
      //console.error("Error fetching new geoPositions:", error);
    });

}   

function getUserLocation() {
  // Check if geolocation is supported
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition((position) => {
      // Get user's position
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      // Set map view to user's position
      map.setView([lat, lon], 16);
      // Add a marker at the user's position
      L.marker([lat, lon], {icon: userIcon}).addTo(map);//.bindPopup('You are here');

      // get business of nearby
      fetchBusinessList(lat, lon);
      
    }, (error) => {
      console.log('Error getting geolocation: ', error);
    });
  } else {
    console.log('Geolocation is not supported by this browser.');
  }
}

getUserLocation();
