// TomTom (needs TOMTOM_API_KEY) gives live traffic. Without a key we use the public
// OpenStreetMap OSRM server, which has NO traffic data; we report that honestly.
const { fail } = require("../lib/http");
const UA = { "User-Agent": `TedBus/1.0 (${process.env.CONTACT_EMAIL || "local development"})` };

async function getJson(url) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw fail(502, `Map service returned ${res.status}`);
  return res.json();
}

async function geocode(query, language = "en") {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&accept-language=${encodeURIComponent(language)}&q=${encodeURIComponent(query)}`;
  return (await getJson(url)).map((p) => ({ name: p.display_name, lat: Number(p.lat), lon: Number(p.lon) }));
}

const congestion = (delay, total) => {
  const ratio = total ? delay / total : 0;
  return ratio >= 0.25 ? "heavy" : ratio >= 0.1 ? "moderate" : "low";
};

function fromTomTom(data) {
  return (data.routes || []).map((r) => ({
    distanceKm: r.summary.lengthInMeters / 1000,
    durationMin: r.summary.travelTimeInSeconds / 60,
    delayMin: r.summary.trafficDelayInSeconds / 60,
    congestion: congestion(r.summary.trafficDelayInSeconds, r.summary.travelTimeInSeconds),
    path: r.legs.flatMap((leg) => leg.points.map((p) => [p.latitude, p.longitude])),
  }));
}

function fromOsrm(data) {
  return (data.routes || []).map((r) => ({
    distanceKm: r.distance / 1000,
    durationMin: r.duration / 60,
    delayMin: null,
    congestion: null,
    path: r.geometry.coordinates.map(([lon, lat]) => [lat, lon]),
  }));
}

function checkPoints(points) {
  const ok = Array.isArray(points) && points.length >= 2 && points.length <= 10 &&
    points.every((p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180);
  if (!ok) throw fail(400, "Choose 2 to 10 valid points");
}

async function directions(points) {
  checkPoints(points);
  const key = process.env.TOMTOM_API_KEY;
  let routes;
  if (key) {
    const locations = points.map((p) => `${p.lat},${p.lon}`).join(":");
    routes = fromTomTom(await getJson(`https://api.tomtom.com/routing/1/calculateRoute/${locations}/json?key=${encodeURIComponent(key)}&traffic=true&maxAlternatives=2&travelMode=car`));
  } else {
    const coords = points.map((p) => `${p.lon},${p.lat}`).join(";");
    routes = fromOsrm(await getJson(`https://router.project-osrm.org/route/v1/driving/${coords}?alternatives=true&overview=full&geometries=geojson`));
  }
  if (!routes.length) throw fail(404, "No route found");
  const now = Date.now();
  return {
    trafficAvailable: !!key,
    provider: key ? "TomTom" : "OSRM",
    routes: routes.map((r) => ({ ...r, eta: new Date(now + r.durationMin * 60000).toISOString() })),
  };
}

module.exports = { geocode, directions, checkPoints, fromTomTom, fromOsrm };
