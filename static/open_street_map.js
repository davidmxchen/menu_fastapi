(() => {
  // src/open_street_map.js
  var s = "Example Business";
  var e = "https://www.example.com";
  var n = { lat: 40.712776, lng: -74.006974 };
  var t = L.map("map").setView([n.lat, n.lng], 16);
  var a = [{ lat: 40.712766, lng: -74.002334, name: "Business 1", url: "https://www.business1.com" }, { lat: 40.712666, lng: -74.002434, name: "Business 2", url: "https://www.business1.com" }, { lat: 40.712566, lng: -74.002534, name: "Business 3", url: "https://www.business1.com" }, { lat: 40.712466, lng: -74.002634, name: "Business 4", url: "https://www.business1.com" }, { lat: 40.712366, lng: -74.002734, name: "Business 5", url: "https://www.business1.com" }, { lat: 40.713766, lng: -74.002834, name: "Business 6", url: "https://www.business1.com" }, { lat: 40.714766, lng: -74.002934, name: "Business 7", url: "https://www.business1.com" }, { lat: 40.715766, lng: -74.003334, name: "Business 8", url: "https://www.business1.com" }, { lat: 40.716766, lng: -74.003434, name: "Business 9", url: "https://www.business1.com" }, { lat: 40.717766, lng: -74.003534, name: "Business 10", url: "https://www.business1.com" }].map((s2) => {
    const e2 = L.marker(s2).addTo(t);
    return e2.setIconSizeBasedOnDistance = function() {
      const n2 = t.getCenter(), a2 = t.distance(n2, s2), o2 = 16 + 32 * (1 - Math.min(a2 / 1e3, 1));
      e2.setIcon(L.icon({ iconUrl: "./images/marker-icon.png", iconSize: [2 * o2 / 3, o2], iconAnchor: [o2 / 2, o2 / 2] }));
    }, e2.setIconSizeBasedOnDistance(), e2.bindPopup(`<h2>${s2.name}</h2><p><a href="${s2.website}">Website</a></p>`), e2;
  });
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: 'Map data &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC-BY-SA</a>, Imagery \xA9 <a href="https://www.mapbox.com/">Mapbox</a>', maxZoom: 19 }).addTo(t);
  var o = L.icon({ iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png", iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [0, -35] });
  L.marker([n.lat, n.lng], { icon: o }).addTo(t).bindPopup(`<h2>${s}</h2><p><a href="${e}">Website</a></p>`), t.on("moveend", () => {
    a.forEach((s2) => {
      const e2 = s2.getLatLng();
      t.getBounds().contains(e2) ? (s2.setIconSizeBasedOnDistance(), t.hasLayer(s2) || s2.addTo(t)) : t.hasLayer(s2) && t.removeLayer(s2);
    });
  });
})();
