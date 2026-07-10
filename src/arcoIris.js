/**
 * Arco Iris Engine — solar geometry + rainbow mission scoring
 * S.A.T. Labs / OpenLab · MIT
 *
 * A rainbow is a 42° circle centered on the antisolar point (the shadow
 * of your own head). Everything here follows from that single fact.
 */

export const rad = Math.PI / 180;
const dayMs = 86400000, J1970 = 2440588, J2000 = 2451545;
const e = rad * 23.4397; // obliquity of the Earth

const toDays = (date) => date.valueOf() / dayMs - 0.5 + J1970 - J2000;
const declination = (l) => Math.asin(Math.sin(e) * Math.sin(l));
const rightAscension = (l) => Math.atan2(Math.sin(l) * Math.cos(e), Math.cos(l));
const siderealTime = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;

/**
 * Sun position for a date and observer location.
 * @returns {{altitude:number, azimuth:number}} degrees; azimuth 0=N, clockwise
 */
export function sunPosition(date, lat, lng) {
  const lw = rad * -lng, phi = rad * lat, d = toDays(date);
  const M = rad * (357.5291 + 0.98560028 * d);
  const L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
  const dec = declination(L), ra = rightAscension(L);
  const H = siderealTime(d, lw) - ra;
  const altitude = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  return { altitude: altitude / rad, azimuth: ((az / rad + 180) % 360 + 360) % 360 };
}

/**
 * Mission score: combines the 0–42° geometry window, direct sunlight,
 * and rain opposite the sun into a 0–100 probability with reasons.
 */
export function scoreMission({ sunAlt, sunlit, rainOpposite }) {
  const reasons = [];
  if (sunAlt <= -0.8) return { p: 0, verdict: "Mission on hold — light source down", reasons: ["The sun is below the horizon. No beam, no bow. Mission resumes at sunrise."] };
  if (sunAlt > 42) return { p: 0, verdict: "Mission scrubbed — sun too high", reasons: ["Above 42° the arc is pushed below the horizon. Regroup when the sun drops."] };

  const geo = 1.0;
  if (sunAlt < 15) reasons.push(`Sun at ${sunAlt.toFixed(0)}° — low-angle light means a tall, vivid target (arc top near ${(42 - sunAlt).toFixed(0)}° up).`);
  else reasons.push(`Sun at ${sunAlt.toFixed(0)}° — inside the 0–42° mission window.`);

  const light = sunlit ? 1.0 : 0.12;
  reasons.push(sunlit ? "Direct sunlight confirmed — the beam has a clear path." : "Beam blocked by cloud — mission odds collapse without direct sun.");

  const rain = Math.pow(rainOpposite / 100, 0.9);
  if (rainOpposite >= 70) reasons.push("Strong rain screen opposite the sun — the canvas is up.");
  else if (rainOpposite >= 35) reasons.push("Partial rain screen — expect a fragment of the arc.");
  else reasons.push("Rain screen too thin in the antisolar sector — nothing to paint on.");

  const p = Math.round(geo * light * rain * 100);
  let verdict;
  if (p >= 75) verdict = "MISSION IS GO — deploy now ☘️";
  else if (p >= 50) verdict = "Gold forming — stand by";
  else if (p >= 25) verdict = "Scouting phase — conditions close";
  else verdict = "No gold on radar";
  return { p, verdict, reasons };
}

/** Antisolar (gold) bearing in degrees. */
export const antisolarAzimuth = (sunAzimuth) => (sunAzimuth + 180) % 360;

/** Height of the arc top above the horizon, degrees. */
export const arcTopElevation = (sunAlt) => Math.max(0, 42 - sunAlt);

const compass16 = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
export const toCompass = (deg) => compass16[Math.round(deg / 22.5) % 16];

export const fmtTime = (mins) => {
  const h = Math.floor(mins / 60) % 24, m = Math.round(mins % 60);
  const ampm = h >= 12 ? "PM" : "AM"; const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${ampm}`;
};

/** The only place the full spectrum lives. */
export const SPECTRUM = ["#FF5E5B", "#FFA94D", "#FFE066", "#69DB7C", "#4DABF7", "#B197FC"];
