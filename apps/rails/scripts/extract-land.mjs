// Extracts Natural Earth land for the 3D Europe board.
// Run again after changing the map:
//   node scripts/extract-land.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const naturalEarth = JSON.parse(readFileSync(here('./maps/natural-earth-110m.geojson'), 'utf8'));

const CENTER = { lon: 15, lat: 52 };
const VIEW = { lon0: -30, lon1: 65, lat0: 25, lat1: 72 };
const EARTH_RADIUS_KM = 6371;
const BOARD_PER_KM = 0.4;
const RAW_CENTER = { x: 653, y: 480 };
const TABLE_MARGIN = 70;

const CITY_GEO = {
  Edinburgh: { lon: -3.1883, lat: 55.9533 },
  London: { lon: -0.1276, lat: 51.5072 },
  Amsterdam: { lon: 4.9041, lat: 52.3676 },
  Bruxelles: { lon: 4.3517, lat: 50.8503 },
  Dieppe: { lon: 1.0786, lat: 49.9229 },
  Paris: { lon: 2.3522, lat: 48.8566 },
  Brest: { lon: -4.4861, lat: 48.3904 },
  Essen: { lon: 7.0116, lat: 51.4556 },
  Frankfurt: { lon: 8.6821, lat: 50.1109 },
  Berlin: { lon: 13.405, lat: 52.52 },
  Danzig: { lon: 18.6466, lat: 54.352 },
  Copenhagen: { lon: 12.5683, lat: 55.6761 },
  Stockholm: { lon: 18.0686, lat: 59.3293 },
  Zurich: { lon: 8.5417, lat: 47.3769 },
  Munich: { lon: 11.582, lat: 48.1351 },
  Vienna: { lon: 16.3738, lat: 48.2082 },
  Budapest: { lon: 19.0402, lat: 47.4979 },
  Warszawa: { lon: 21.0122, lat: 52.2297 },
  Wilno: { lon: 25.2797, lat: 54.6872 },
  Riga: { lon: 24.1052, lat: 56.9496 },
  Petrograd: { lon: 30.3351, lat: 59.9343 },
  Smolensk: { lon: 32.0401, lat: 54.7818 },
  Moskva: { lon: 37.6173, lat: 55.7558 },
  Kyiv: { lon: 30.5234, lat: 50.4501 },
  Kharkov: { lon: 36.2304, lat: 49.9935 },
  Bucharest: { lon: 26.1025, lat: 44.4268 },
  Sofia: { lon: 23.3219, lat: 42.6977 },
  Athina: { lon: 23.7275, lat: 37.9838 },
  Sarajevo: { lon: 18.4131, lat: 43.8563 },
  Zagreb: { lon: 15.9819, lat: 45.815 },
  Venezia: { lon: 12.3155, lat: 45.4408 },
  Roma: { lon: 12.4964, lat: 41.9028 },
  Brindisi: { lon: 17.9358, lat: 40.639 },
  Palermo: { lon: 13.3615, lat: 38.1157 },
  Barcelona: { lon: 2.1734, lat: 41.3851 },
  Pamplona: { lon: -1.6458, lat: 42.8125 },
  Madrid: { lon: -3.7038, lat: 40.4168 },
  Cadiz: { lon: -6.2886, lat: 36.5298 },
  Lisboa: { lon: -9.1393, lat: 38.7223 },
  Marseille: { lon: 5.3698, lat: 43.2965 },
  Constantinople: { lon: 28.9784, lat: 41.0082 },
  Ankara: { lon: 32.8597, lat: 39.9334 },
  Smyrna: { lon: 27.1428, lat: 38.4237 },
  Erzurum: { lon: 41.2767, lat: 39.9055 },
  Sochi: { lon: 39.724, lat: 43.5855 },
  Sevastopol: { lon: 33.5224, lat: 44.6167 },
  Rostov: { lon: 39.7019, lat: 47.2357 },
};

const CITY_LABELS = {
  Edinburgh: { dx: 10, dy: -18 },
  London: { dx: -90, dy: -10 },
  Amsterdam: { dx: -56, dy: -35 },
  Bruxelles: { dx: 10, dy: 2 },
  Dieppe: { dx: -69, dy: -15 },
  Paris: { dx: -94, dy: 1 },
  Brest: { dx: -70, dy: -10 },
  Essen: { dx: -17, dy: -25 },
  Frankfurt: { dx: -39, dy: 20 },
  Berlin: { dx: -35, dy: -34 },
  Danzig: { dx: -46, dy: -33 },
  Copenhagen: { dx: -109, dy: -24 },
  Stockholm: { dx: -46, dy: -35 },
  Zurich: { dx: -55, dy: 10 },
  Munich: { dx: 10, dy: -28 },
  Vienna: { dx: -56, dy: 6 },
  Budapest: { dx: 32, dy: -15 },
  Warszawa: { dx: 7, dy: 16 },
  Wilno: { dx: 24, dy: -4 },
  Riga: { dx: -50, dy: -12 },
  Petrograd: { dx: 10, dy: -20 },
  Smolensk: { dx: 10, dy: 0 },
  Moskva: { dx: 18, dy: -12 },
  Kyiv: { dx: 6, dy: 10 },
  Kharkov: { dx: 15, dy: -20 },
  Bucharest: { dx: 51, dy: 13 },
  Sofia: { dx: 10, dy: 15 },
  Athina: { dx: 20, dy: -23 },
  Sarajevo: { dx: -61, dy: 20 },
  Zagreb: { dx: 21, dy: -18 },
  Venezia: { dx: -90, dy: 3 },
  Roma: { dx: -34, dy: 20 },
  Brindisi: { dx: -8, dy: 24 },
  Palermo: { dx: -15, dy: 23 },
  Barcelona: { dx: 21, dy: 16 },
  Pamplona: { dx: -106, dy: -22 },
  Madrid: { dx: -86, dy: -33 },
  Cadiz: { dx: 15, dy: 13 },
  Lisboa: { dx: 4, dy: -34 },
  Marseille: { dx: -5, dy: 25 },
  Constantinople: { dx: 0, dy: -30 },
  Ankara: { dx: 10, dy: 12 },
  Smyrna: { dx: 8, dy: 14 },
  Erzurum: { dx: -30, dy: 20 },
  Sochi: { dx: 15, dy: 11 },
  Sevastopol: { dx: -30, dy: 22 },
  Rostov: { dx: 20, dy: -10 },
};

/** 3D-only packing offsets keep routes readable without changing the 2D board. */
const CITY_LAYOUT_OFFSETS = {
  Amsterdam: { x: 12, y: 2 },
  Bruxelles: { x: -18, y: 8 },
  Paris: { x: 20, y: 38 },
  Essen: { x: 25, y: -35 },
  Frankfurt: { x: 45, y: 22 },
};

/** Perpendicular bow for 3D routes that need to avoid other route lanes. */
const ROUTE_BENDS = {
  'palermo-smyrna-1': 190,
};

const LANDMARKS = [
  { name: 'Eiffel Tower', country: 'France', file: 'eiffel-tower.glb', lon: -1.00, lat: 46.50, height: 0.30, yaw: 12 },
  { name: 'Colosseum', country: 'Italy', file: 'colosseum.glb', lon: 9.50, lat: 44.25, height: 0.26, yaw: -8 },
  { name: 'Big Ben', country: 'United Kingdom', file: 'big-ben.glb', lon: -5.00, lat: 58.50, height: 0.28, yaw: 18 },
  { name: 'Sagrada Familia', country: 'Spain', file: 'sagrada-familia.glb', lon: -8.75, lat: 43.25, height: 0.28, yaw: -12 },
  { name: 'Brandenburg Gate', country: 'Germany', file: 'brandenburg-gate.glb', lon: 8.75, lat: 54.75, height: 0.24, yaw: 8 },
  { name: 'Parthenon', country: 'Greece', file: 'parthenon.glb', lon: 22.50, lat: 36.50, height: 0.24, yaw: -15 },
  { name: 'Belem Tower', country: 'Portugal', file: 'belem-tower.glb', lon: -8.25, lat: 42.25, height: 0.26, yaw: 10 },
  { name: 'Atomium', country: 'Belgium', file: 'atomium.glb', lon: 3.00, lat: 51.25, height: 0.24, yaw: 25 },
  { name: 'Prague Astronomical Clock', country: 'Czechia', file: 'prague-astronomical-clock.glb', lon: 14.25, lat: 49.50, height: 0.26, yaw: -6 },
  { name: 'Hungarian Parliament', country: 'Hungary', file: 'hungarian-parliament.glb', lon: 21.75, lat: 47.25, height: 0.26, yaw: 15 },
];

const radians = (degrees) => degrees * Math.PI / 180;
const wrapLongitude = (lon) => {
  let result = lon;
  while (result - CENTER.lon > 180) result -= 360;
  while (result - CENTER.lon < -180) result += 360;
  return result;
};

function geoToBoard([lon, lat]) {
  const lonDelta = radians(wrapLongitude(lon) - CENTER.lon);
  const latDelta = radians(lat - CENTER.lat);
  const xKm = EARTH_RADIUS_KM * lonDelta * Math.cos(radians(CENTER.lat));
  const yKm = EARTH_RADIUS_KM * latDelta;
  return [
    Math.round((RAW_CENTER.x + xKm * BOARD_PER_KM) * 10) / 10,
    Math.round((RAW_CENTER.y - yKm * BOARD_PER_KM) * 10) / 10,
  ];
}

function splitAtAntimeridian(ring) {
  const wrapped = ring.map(([lon, lat]) => [wrapLongitude(lon), lat]);
  const pieces = [];
  let piece = [];
  for (const point of wrapped) {
    const previous = piece.at(-1);
    if (previous && Math.abs(point[0] - previous[0]) > 180) {
      if (piece.length >= 3) pieces.push(piece);
      piece = [];
    }
    piece.push(point);
  }
  if (piece.length >= 3) pieces.push(piece);
  return pieces;
}

function projectRing(ring) {
  return ring.map(geoToBoard);
}

function hasArea(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return ring.length >= 3 && Math.abs(area) > 1e-6;
}

function pointInRing(point, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[j];
    const b = ring[i];
    if (
      (b[1] > point[1]) !== (a[1] > point[1]) &&
      point[0] < ((a[0] - b[0]) * (point[1] - b[1])) / (a[1] - b[1]) + b[0]
    ) inside = !inside;
  }
  return inside;
}

function pointSegmentDistance(point, a, b) {
  const cosLat = Math.cos(radians((point[1] + a.lat + b.lat) / 3));
  const px = point[0] * cosLat;
  const py = point[1];
  const ax = a.lon * cosLat;
  const ay = a.lat;
  const bx = b.lon * cosLat;
  const by = b.lat;
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

const cities = Object.fromEntries(
  Object.entries(CITY_GEO).map(([name, position]) => {
    const [x, y] = geoToBoard([position.lon, position.lat]);
    const offset = CITY_LAYOUT_OFFSETS[name] ?? { x: 0, y: 0 };
    return [name, { lon: position.lon, lat: position.lat, x: x + offset.x, y: y + offset.y, label: CITY_LABELS[name] }];
  }),
);

const xValues = Object.values(cities).map((city) => city.x);
const yValues = Object.values(cities).map((city) => city.y);
const table = {
  x0: Math.floor(Math.min(...xValues) - TABLE_MARGIN),
  y0: Math.floor(Math.min(...yValues) - TABLE_MARGIN),
  x1: Math.ceil(Math.max(...xValues) + TABLE_MARGIN),
  y1: Math.ceil(Math.max(...yValues) + TABLE_MARGIN),
};

const worldCorners = [
  [VIEW.lon0, VIEW.lat0],
  [VIEW.lon1, VIEW.lat0],
  [VIEW.lon0, VIEW.lat1],
  [VIEW.lon1, VIEW.lat1],
].map(geoToBoard);
const view = {
  x0: Math.floor(Math.min(...worldCorners.map(([x]) => x))),
  y0: Math.floor(Math.min(...worldCorners.map(([, y]) => y))),
  x1: Math.ceil(Math.max(...worldCorners.map(([x]) => x))),
  y1: Math.ceil(Math.max(...worldCorners.map(([, y]) => y))),
};

const COUNTRY_COLORS = ['#96b2ae', '#a7b6aa', '#b8c09f', '#a9c2ae', '#c5b995'];

function hashName(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return hash;
}

const countries = [];

for (const feature of naturalEarth.features) {
  const geometry = feature.geometry;
  if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type)) continue;

  const sourcePolygons = geometry.type === 'Polygon'
    ? [geometry.coordinates]
    : geometry.coordinates;
  const polygons = [];

  for (const sourcePolygon of sourcePolygons) {
    if (!sourcePolygon?.[0]) continue;
    const exteriorPieces = splitAtAntimeridian(sourcePolygon[0]);
    const holes = sourcePolygon.slice(1).flatMap(splitAtAntimeridian).map(projectRing).filter(hasArea);
    for (const exterior of exteriorPieces) {
      const ring = projectRing(exterior);
      if (hasArea(ring)) polygons.push({ ring, holes });
    }
  }

  if (!polygons.length) continue;
  const name = feature.properties?.ADMIN ?? feature.properties?.NAME ?? 'Country';
  countries.push({
    name,
    fill: COUNTRY_COLORS[Math.abs(hashName(name)) % COUNTRY_COLORS.length],
    polygons,
  });
}

const mapSource = readFileSync(here('../shared/maps/europe.ts'), 'utf8');
const routeSegments = [];
for (const match of mapSource.matchAll(/from:\s*'([^']+)'\s*,\s*to:\s*'([^']+)'\s*,/g)) {
  const a = CITY_GEO[match[1]];
  const b = CITY_GEO[match[2]];
  if (a && b) routeSegments.push([a, b]);
}

function europeanMainPolygon(feature) {
  const geometry = feature?.geometry;
  if (!geometry || !['Polygon', 'MultiPolygon'].includes(geometry.type)) return null;
  const sourcePolygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  let best = null;
  let bestArea = 0;
  for (const sourcePolygon of sourcePolygons) {
    const exterior = sourcePolygon[0];
    if (!exterior) continue;
    const xs = exterior.map(([lon]) => lon);
    const ys = exterior.map(([, lat]) => lat);
    const minLon = Math.min(...xs);
    const maxLon = Math.max(...xs);
    const minLat = Math.min(...ys);
    const maxLat = Math.max(...ys);
    if (maxLon < -30 || minLon > 65 || maxLat < 25 || minLat > 72) continue;
    let area = 0;
    for (let i = 0; i < exterior.length; i++) {
      const a = exterior[i];
      const b = exterior[(i + 1) % exterior.length];
      area += a[0] * b[1] - b[0] * a[1];
    }
    if (Math.abs(area) > bestArea) {
      bestArea = Math.abs(area);
      best = sourcePolygon;
    }
  }
  return best;
}

function findLandmarkPosition(landmark) {
  if (Number.isFinite(landmark.lon) && Number.isFinite(landmark.lat)) {
    const [x, y] = geoToBoard([landmark.lon, landmark.lat]);
    return { ...landmark, x, y };
  }
  const feature = naturalEarth.features.find((item) =>
    (item.properties?.ADMIN ?? item.properties?.NAME) === landmark.country,
  );
  const sourcePolygon = europeanMainPolygon(feature);
  if (!sourcePolygon) return null;

  const exterior = sourcePolygon[0];
  const holes = sourcePolygon.slice(1);
  const xs = exterior.map(([lon]) => lon);
  const ys = exterior.map(([, lat]) => lat);
  let bestPoint = null;
  let bestScore = -Infinity;
  let candidateCount = 0;
  for (let lat = Math.max(25, Math.floor(Math.min(...ys) * 4) / 4); lat <= Math.min(72, Math.max(...ys)); lat += 0.25) {
    for (let lon = Math.max(-30, Math.floor(Math.min(...xs) * 4) / 4); lon <= Math.min(65, Math.max(...xs)); lon += 0.25) {
      const point = [lon, lat];
      if (!pointInRing(point, exterior) || holes.some((hole) => pointInRing(point, hole))) continue;
      candidateCount++;

      const cityDistance = Math.min(...Object.values(CITY_GEO).map((city) => {
        const dx = (city.lon - lon) * Math.cos(radians(lat));
        const dy = city.lat - lat;
        return Math.hypot(dx, dy);
      }));
      const routeDistance = Math.min(...routeSegments.map(([a, b]) => pointSegmentDistance(
        [lon, lat],
        a,
        b,
      )));
      const cityReserve = landmark.country === 'Belgium' ? 0.25 : 0.8;
      const routeReserve = landmark.country === 'Belgium' ? 0.25 : 0.45;
      if (cityDistance < cityReserve || routeDistance < routeReserve) continue;
      const score = cityDistance * 0.35 + routeDistance * 1.15;
      if (score > bestScore) {
        bestScore = score;
        bestPoint = point;
      }
    }
  }

  if (!bestPoint) return null;
  const [lon, lat] = bestPoint;
  const [x, y] = geoToBoard([lon, lat]);
  return { ...landmark, lon, lat, x, y };
}

const landmarks = LANDMARKS.map(findLandmarkPosition).filter(Boolean);

writeFileSync(here('../src/board3d/europe-land.json'), JSON.stringify({
  projection: { center: CENTER, view: VIEW, boardPerKm: BOARD_PER_KM },
  table,
  world: view,
  geometryBounds: {
    x0: Math.floor(Math.min(...countries.flatMap((country) => country.polygons.flatMap((polygon) => polygon.ring.map(([x]) => x))))),
    y0: Math.floor(Math.min(...countries.flatMap((country) => country.polygons.flatMap((polygon) => polygon.ring.map(([, y]) => y))))),
    x1: Math.ceil(Math.max(...countries.flatMap((country) => country.polygons.flatMap((polygon) => polygon.ring.map(([x]) => x))))),
    y1: Math.ceil(Math.max(...countries.flatMap((country) => country.polygons.flatMap((polygon) => polygon.ring.map(([, y]) => y))))),
  },
  countries,
  cities,
  landmarks,
  routeBends: ROUTE_BENDS,
}));

const pointCount = countries.reduce(
  (sum, country) => sum + country.polygons.reduce(
    (countrySum, polygon) => countrySum + polygon.ring.length + polygon.holes.reduce((n, hole) => n + hole.length, 0),
    0,
  ),
  0,
);
console.log(`${countries.length} country shapes, ${Object.keys(cities).length} cities, ${landmarks.length} landmarks, ${pointCount} projected points`);
