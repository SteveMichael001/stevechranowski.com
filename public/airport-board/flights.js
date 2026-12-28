// Made-up flights for the demo. They move a little every few seconds: arrivals come in and
// land, departures climb away, and each one that finishes is replaced by another.
const ROUTES = [
  ["WN", "SAN FRANCISCO", "737"], ["AS", "SEATTLE", "737 MAX"], ["DL", "NEW YORK", "A321NEO"], ["UA", "DENVER", "A320NEO"],
  ["WN", "OAKLAND", "737 MAX"], ["AA", "DALLAS", "A321"], ["DL", "ATLANTA", "A321NEO"], ["HA", "HONOLULU", "A330"],
  ["B6", "BOSTON", "A321NEO"], ["UA", "CHICAGO", "737 MAX"], ["WN", "LAS VEGAS", "737"], ["AA", "PHOENIX", "A320"],
  ["Y4", "GUADALAJARA", "A321NEO"], ["VB", "MEXICO CITY", "A320NEO"], ["Y4", "TEPIC", "A320NEO"], ["AM", "MEXICO CITY", "737 MAX"],
  ["Y4", "CULIACAN", "A320"], ["VB", "MONTERREY", "A321"],
];
const MEXICO = 12; // routes from here on use Tijuana
const FIRST = [[0, true, 6], [2, false, 4], [1, true, 24], [3, false, 19], [13, false, 27], [12, true, 8], [4, true, 31]];

function newFlight(route, arriving, miles) {
  const [code, city, plane] = ROUTES[route], ours = route >= MEXICO ? "TIJUANA" : "SAN DIEGO";
  return { route, arriving, miles, angle: Math.random() * 6.2832, plane, flight: code + " " + (100 + Math.floor(Math.random() * 2800)), from: arriving ? city : ours, to: arriving ? ours : city };
}
function anotherFlight(now) {
  const free = ROUTES.map((_, i) => i).filter((i) => !now.some((f) => f && f.route === i));
  const arriving = Math.random() < 0.55;
  return newFlight(free[Math.floor(Math.random() * free.length)], arriving, arriving ? 30 + Math.random() * 10 : 2 + Math.random() * 2);
}

const sky = FIRST.map((f) => newFlight(...f)).concat([null]);

function moveFlights() {
  for (let i = 0; i < sky.length; i++) {
    const f = sky[i];
    if (!f) { if (Math.random() < 0.25) sky[i] = anotherFlight(sky); continue; }
    f.miles += (f.arriving ? -1 : 1) * (0.8 + Math.random() * 0.8);
    if (f.miles < 1.5 || f.miles > 40) sky[i] = Math.random() < 0.8 ? anotherFlight(sky) : null;
  }
}
function newSky() {
  sky.fill(null);
  for (let i = 0; i < 8; i++) { sky[i] = anotherFlight(sky); sky[i].miles = 3 + Math.random() * 31; }
}
function view() {
  const rows = sky.map((f) => f && Object.assign({}, f, {
    status: f.arriving ? (f.miles < 10 ? "LANDING" : "ARRIVING") : f.miles < 8 ? "TAKEOFF" : "DEPARTED",
    alt: Math.round((f.miles * 310) / 25) * 25 + 200,
  }));
  const near = rows.filter(Boolean).sort((a, b) => a.miles - b.miles)[0] || null;
  return { rows, closest: near, blips: sky.filter(Boolean).map((f) => [(Math.cos(f.angle) * f.miles) / 45, (Math.sin(f.angle) * f.miles) / 45]) };
}
