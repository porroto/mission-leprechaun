# ☘️ Mission Leprechaun

**Find the gold before it fades.**

A live rainbow mission app: real solar geometry + your sky conditions = a GO/NO-GO call, the exact compass bearing to face, and 🪙 markers where the arc feet touch the ground.

Powered by the **Arco Iris engine** (`src/arcoIris.js`) — the pure-physics core, kept separate so it can drive other faces: classroom dashboards, a Spanish-language version, whatever comes next.

Built by [S.A.T. Labs / OpenLab](https://github.com/porroto). Field-tested on a Washington, D.C. balcony on July 9, 2026 — predicted 82% GO facing ESE; the sky delivered. 🌈

## The mission briefing (a.k.a. the physics)

A rainbow is not an object — it's a **42° circle of refracted light centered on the antisolar point**: the shadow of your own head. That single fact makes the mission mostly deterministic:

1. **Light source** — the engine computes the sun's elevation and azimuth from your coordinates in real time (NOAA-derived algorithm, refreshed every 30 s).
2. **The mission window** — gold is only possible while the sun sits **between 0° and 42°** above the horizon. Higher, and the arc is pushed underground.
3. **The rain screen** — direct sunlight must hit rain falling **opposite the sun**. You report the beam and the screen (v2 automates this with live radar).

The engine fuses all three into GO odds, a gold bearing, and the arc-top height.

## Using the engine directly

```js
import { sunPosition, scoreMission, antisolarAzimuth, toCompass } from "./src/arcoIris.js";

const sun = sunPosition(new Date(), 38.905, -77.03);
const mission = scoreMission({ sunAlt: sun.altitude, sunlit: true, rainOpposite: 80 });

console.log(mission.verdict);                          // "MISSION IS GO — deploy now ☘️"
console.log(toCompass(antisolarAzimuth(sun.azimuth))); // "ESE" — face this way
```

No dependencies, ~100 lines, MIT. Fork it into your own sky projects.

## Features

- **Mission status** — GO odds dial with plain-language reasoning ("Gold forming — stand by")
- **Field map** — zenith-projected sky compass: sun position, the spectral arc, 🪙 pot-of-gold markers at the arc feet, and a live gold bearing
- **Mission windows** — the only hours today the gold can physically appear at your position; tap the timeline to time-travel
- **Field conditions** — rain-screen slider and beam-confirmed toggle
- **Agent position** — geolocation or manual coordinates (defaults to Washington, D.C.)

## Run it locally

```bash
npm install
npm run dev
```

## Deploy to GitHub Pages

```bash
npm run deploy
```

Then set **Settings → Pages → Source → gh-pages branch**. The mission goes live at `https://<username>.github.io/mission-leprechaun/`. If you rename the repo, update `base` in `vite.config.js`.

## For the classroom

Mission Leprechaun is a stealth optics lesson. Agents (students) predict a sighting — bearing plus arc height — then verify outside. Prediction vs. observation, with photo evidence, is the learning receipt:

- The 42° rule ties circle geometry, refraction, and the antisolar point to something you can point at
- The time-travel bar makes solar elevation tangible: *why is gold a morning-and-evening phenomenon?*
- Verified sightings earn the **Pot of Gold badge 🪙** — a natural first credential for proof-of-learning portfolios

## Roadmap (v2)

- [ ] Live precipitation radar sampled from the antisolar sector (auto rain score)
- [ ] Deploy alerts when GO odds cross a threshold
- [ ] Agent logbook: predicted vs. verified sightings with photos → Pot of Gold badges
- [ ] Double rainbow (51°) and supernumerary arc predictions

## License

MIT — see [LICENSE](LICENSE). Engine and app © 2026 Roger Vargas / S.A.T. Labs · OpenLab.
