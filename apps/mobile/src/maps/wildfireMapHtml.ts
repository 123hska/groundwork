/** Inline Leaflet map of USA wildfire incidents (NIFC / ArcGIS GeoJSON). */

const LEAFLET_VERSION = '1.9.4';

const FIRE_GEOJSON_URL =
  'https://services9.arcgis.com/RHVPKKiFTONKtxq3/ArcGIS/rest/services/USA_Wildfires_v1/FeatureServer/0/query' +
  '?where=1%3D1&outFields=*&f=geojson';

export function wildfireMapHtml(): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css">
<style>
  html, body, #map { height: 100%; width: 100%; margin: 0; background: #E7EEE2; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js"></script>
<script>
  const map = L.map("map").setView([39, -98], 4);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  const fireUrl = ${JSON.stringify(FIRE_GEOJSON_URL)};

  fetch(fireUrl)
    .then(function(res) { return res.json(); })
    .then(function(data) {
      L.geoJSON(data, {
        pointToLayer: function(feature, latlng) {
          return L.circleMarker(latlng, {
            radius: 7,
            color: "#ff3300",
            fillColor: "#ff3300",
            fillOpacity: 0.8
          });
        },
        onEachFeature: function(feature, layer) {
          var p = feature.properties || {};
          var name = p.IncidentName || "Wildfire";
          var acres = p.IncidentSize != null ? p.IncidentSize : "Unknown";
          var state = p.POOState || "";
          layer.bindPopup(
            "<strong>" + name + "</strong><br>" +
            "Acres: " + acres + "<br>" +
            "State: " + state
          );
        }
      }).addTo(map);
    })
    .catch(function() {});
</script>
</body>
</html>`;
}
