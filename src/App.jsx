import { useState, useEffect, useMemo, useRef } from "react";

import { rad, sunPosition, scoreMission, antisolarAzimuth, arcTopElevation, toCompass, fmtTime, SPECTRUM } from "./arcoIris.js";

/* ============ Sky Compass with pot-of-gold markers ============ */
function SkyCompass({ sunAlt, sunAz, prob }) {
  const S = 300, C = S / 2, R = 128;
  const antisolar = (sunAz + 180) % 360;
  const sunR = R * Math.min(1, (90 - Math.max(sunAlt, 0)) / 90);
  const a = (sunAz - 90) * rad;
  const sx = C + sunR * Math.cos(a), sy = C + sunR * Math.sin(a);
  const belowHorizon = sunAlt <= 0;

  const showArc = sunAlt > 0 && sunAlt <= 42;
  const half = showArc ? Math.sqrt(Math.max(0, 42 * 42 - sunAlt * sunAlt)) : 0;
  const arcPath = (radius) => {
    const a1 = (antisolar - half - 90) * rad, a2 = (antisolar + half - 90) * rad;
    const x1 = C + radius * Math.cos(a1), y1 = C + radius * Math.sin(a1);
    const x2 = C + radius * Math.cos(a2), y2 = C + radius * Math.sin(a2);
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${half > 90 ? 1 : 0} 1 ${x2} ${y2}`;
  };
  // Pot-of-gold markers: where the arc feet touch the horizon
  const potAt = (azDeg) => {
    const t = (azDeg - 90) * rad;
    return { x: C + (R - 2) * Math.cos(t), y: C + (R - 2) * Math.sin(t) };
  };
  const potL = potAt(antisolar - half), potR = potAt(antisolar + half);

  return (
    <svg viewBox={`0 0 ${S} ${S}`} style={{ width: "100%", maxWidth: 340, display: "block", margin: "0 auto" }} role="img" aria-label="Sky compass showing sun position, rainbow arc, and pot-of-gold points">
      <defs>
        <radialGradient id="dome" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#33455A" />
          <stop offset="100%" stopColor="#1E2A38" />
        </radialGradient>
      </defs>

      <circle cx={C} cy={C} r={R} fill="url(#dome)" stroke="#46586C" strokeWidth="1.5" />
      {[0.33, 0.66].map((f) => <circle key={f} cx={C} cy={C} r={R * f} fill="none" stroke="#3A4B5E" strokeWidth="0.8" strokeDasharray="2 5" />)}

      {["N", "E", "S", "W"].map((d, i) => {
        const ang = (i * 90 - 90) * rad;
        return (
          <text key={d} x={C + (R + 16) * Math.cos(ang)} y={C + (R + 16) * Math.sin(ang) + 4}
            textAnchor="middle" fontSize="12" fill="#8FA0B0" fontWeight="600" fontFamily="inherit">{d}</text>
        );
      })}

      {showArc && SPECTRUM.map((c, i) => (
        <path key={c} d={arcPath(R - 4 - i * 3.4)} fill="none" stroke={c} strokeWidth="3"
          strokeLinecap="round" opacity={0.25 + 0.75 * (prob / 100)} />
      ))}
      {showArc && (
        <>
          <text x={potL.x} y={potL.y + 4} textAnchor="middle" fontSize="12">🪙</text>
          <text x={potR.x} y={potR.y + 4} textAnchor="middle" fontSize="12">🪙</text>
          <text x={C + (R - 36) * Math.cos((antisolar - 90) * rad)} y={C + (R - 36) * Math.sin((antisolar - 90) * rad) + 4}
            textAnchor="middle" fontSize="10" fill="#DCE3EA" opacity="0.9">gold here</text>
        </>
      )}

      <g opacity={belowHorizon ? 0.35 : 1}>
        <circle cx={sx} cy={sy} r="11" fill={belowHorizon ? "#5B6B7C" : "#E9B84E"} />
        {!belowHorizon && <circle cx={sx} cy={sy} r="17" fill="none" stroke="#E9B84E" strokeWidth="1.4" opacity="0.5" />}
      </g>
      <text x={sx} y={sy - 20} textAnchor="middle" fontSize="10" fill="#E9B84E">sun {belowHorizon ? "(set)" : ""}</text>

      <circle cx={C} cy={C} r="3" fill="#DCE3EA" />
      <text x={C} y={C + 15} textAnchor="middle" fontSize="9" fill="#8FA0B0">agent (zenith)</text>
    </svg>
  );
}

/* ============ GO-odds dial ============ */
function Dial({ p }) {
  const R = 52, CIRC = 2 * Math.PI * R;
  return (
    <div style={{ position: "relative", width: 140, height: 140 }}>
      <svg viewBox="0 0 130 130" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id="dialspec" x1="0" y1="0" x2="1" y2="1">
            {SPECTRUM.map((c, i) => <stop key={c} offset={`${(i / (SPECTRUM.length - 1)) * 100}%`} stopColor={c} />)}
          </linearGradient>
        </defs>
        <circle cx="65" cy="65" r={R} fill="none" stroke="#2E3D4E" strokeWidth="10" />
        <circle cx="65" cy="65" r={R} fill="none" stroke="url(#dialspec)" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${(p / 100) * CIRC} ${CIRC}`} style={{ transition: "stroke-dasharray 600ms ease" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 34, fontWeight: 700, color: "#F3F6F9", fontFamily: "var(--display)", lineHeight: 1 }}>{p}%</span>
        <span style={{ fontSize: 10, color: "#8FA0B0", letterSpacing: "0.12em", textTransform: "uppercase", marginTop: 4 }}>go odds</span>
      </div>
    </div>
  );
}

/* ============ Mission windows timeline ============ */
function DayTimeline({ lat, lon, date, nowMins, onScrub }) {
  const segs = useMemo(() => {
    const out = [];
    for (let m = 0; m < 1440; m += 10) {
      const d = new Date(date); d.setHours(0, 0, 0, 0); d.setMinutes(m);
      const { altitude } = sunPosition(d, lat, lon);
      out.push(altitude <= 0 ? 0 : altitude > 42 ? 2 : 1);
    }
    return out;
  }, [lat, lon, date.toDateString()]);

  const windows = useMemo(() => {
    const w = []; let start = null;
    segs.forEach((s, i) => {
      if (s === 1 && start === null) start = i * 10;
      if (s !== 1 && start !== null) { w.push([start, i * 10]); start = null; }
    });
    if (start !== null) w.push([start, 1440]);
    return w;
  }, [segs]);

  const colors = ["#1A2330", "#E9B84E", "#54677C"];
  return (
    <div>
      <div style={{ display: "flex", borderRadius: 8, overflow: "hidden", height: 26, cursor: "pointer", position: "relative" }}
        onClick={(ev) => {
          const r = ev.currentTarget.getBoundingClientRect();
          onScrub(Math.round(((ev.clientX - r.left) / r.width) * 1440));
        }}>
        {segs.map((s, i) => <div key={i} style={{ flex: 1, background: colors[s], opacity: s === 1 ? 0.95 : 1 }} />)}
        <div style={{ position: "absolute", left: `${(nowMins / 1440) * 100}%`, top: -3, bottom: -3, width: 2, background: "#F3F6F9", borderRadius: 2 }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#8FA0B0", marginTop: 5 }}>
        <span>12 AM</span><span>6 AM</span><span>NOON</span><span>6 PM</span><span>12 AM</span>
      </div>
      <div style={{ marginTop: 10, fontSize: 13, color: "#B9C5D0", lineHeight: 1.6 }}>
        {windows.length ? (
          <>
            <span style={{ color: "#E9B84E", fontWeight: 600 }}>Mission windows today: </span>
            {windows.map(([a, b]) => `${fmtTime(a)}–${fmtTime(b)}`).join("  ·  ")}
            <span style={{ color: "#8FA0B0" }}> — the only hours the gold can appear. Tap the bar to time-travel.</span>
          </>
        ) : "No mission window today at this latitude."}
      </div>
    </div>
  );
}

/* ============ App ============ */
export default function App() {
  const [lat, setLat] = useState(38.905);
  const [lon, setLon] = useState(-77.03);
  const [live, setLive] = useState(true);
  const [scrubMins, setScrubMins] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [sunlit, setSunlit] = useState(true);
  const [rainOpposite, setRainOpposite] = useState(75);
  const [geoMsg, setGeoMsg] = useState("");
  const tick = useRef(null);

  useEffect(() => {
    tick.current = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(tick.current);
  }, []);

  const date = useMemo(() => {
    if (live || scrubMins === null) return now;
    const d = new Date(now); d.setHours(0, 0, 0, 0); d.setMinutes(scrubMins);
    return d;
  }, [live, scrubMins, now]);

  const nowMins = date.getHours() * 60 + date.getMinutes();
  const sun = useMemo(() => sunPosition(date, lat, lon), [date, lat, lon]);
  const antisolar = antisolarAzimuth(sun.azimuth);
  const result = useMemo(() => scoreMission({ sunAlt: sun.altitude, sunlit, rainOpposite }), [sun.altitude, sunlit, rainOpposite]);
  const arcTop = arcTopElevation(sun.altitude);

  const locate = () => {
    if (!navigator.geolocation) { setGeoMsg("Location unavailable here — enter coordinates manually."); return; }
    setGeoMsg("Locating…");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(+pos.coords.latitude.toFixed(3)); setLon(+pos.coords.longitude.toFixed(3)); setGeoMsg("Agent position updated."); },
      () => setGeoMsg("Couldn't get location — enter coordinates manually.")
    );
  };

  const label = { fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase", color: "#8FA0B0", fontWeight: 600, marginBottom: 6, display: "block" };
  const card = { background: "#212D3B", border: "1px solid #33445733", borderRadius: 14, padding: "18px 20px" };
  const input = { background: "#1A2430", border: "1px solid #3A4B5E", borderRadius: 8, color: "#F3F6F9", padding: "8px 10px", fontSize: 14, width: 90, fontFamily: "inherit" };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(178deg, #16202C 0%, #1E2A38 55%, #26333F 100%)", color: "#DCE3EA", fontFamily: "var(--body)", padding: "28px 18px 48px" }}>
      <style>{`
        :root { --display: 'Fraunces', Georgia, 'Times New Roman', serif; --body: 'Inter', -apple-system, 'Segoe UI', sans-serif; }
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;600&display=swap');
        input[type=range] { accent-color: #E9B84E; }
        button:focus-visible, input:focus-visible { outline: 2px solid #E9B84E; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
      `}</style>

      <div style={{ maxWidth: 720, margin: "0 auto" }}>
        {/* Header */}
        <header style={{ marginBottom: 26 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.22em", textTransform: "uppercase", color: "#E9B84E", fontWeight: 600 }}>S.A.T. Labs · Field Operations</div>
          <h1 style={{ fontFamily: "var(--display)", fontSize: 40, fontWeight: 700, margin: "6px 0 2px", color: "#F3F6F9", lineHeight: 1.05 }}>Mission Leprechaun ☘️</h1>
          <p style={{ margin: 0, fontSize: 14, color: "#8FA0B0" }}>Powered by the Arco Iris engine · ¿Dónde estará el arco iris? Find the gold before it fades.</p>
        </header>

        {/* Mission status */}
        <section style={{ ...card, display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
          <Dial p={result.p} />
          <div style={{ flex: 1, minWidth: 220 }}>
            <div style={{ fontFamily: "var(--display)", fontSize: 24, fontWeight: 700, color: result.p >= 50 ? "#E9B84E" : "#F3F6F9", marginBottom: 6 }}>{result.verdict}</div>
            {result.p > 0 && sun.altitude > 0 && sun.altitude <= 42 && (
              <div style={{ fontSize: 15, color: "#DCE3EA", marginBottom: 8 }}>
                Deploy facing <strong style={{ color: "#E9B84E" }}>{toCompass(antisolar)}</strong> ({antisolar.toFixed(0)}°). Arc top ≈ <strong>{arcTop.toFixed(0)}°</strong> up. The gold sits where the arc feet meet the ground. 🪙
              </div>
            )}
            <ul style={{ margin: 0, paddingLeft: 16, fontSize: 13, color: "#B9C5D0", lineHeight: 1.55 }}>
              {result.reasons.map((r, i) => <li key={i}>{r}</li>)}
            </ul>
          </div>
        </section>

        {/* Compass */}
        <section style={{ ...card, marginBottom: 14 }}>
          <span style={label}>Field map — {live ? "live" : `simulating ${fmtTime(nowMins)}`}</span>
          <SkyCompass sunAlt={sun.altitude} sunAz={sun.azimuth} prob={result.p} />
          <div style={{ display: "flex", justifyContent: "center", gap: 26, fontSize: 12, color: "#8FA0B0", marginTop: 4, flexWrap: "wrap" }}>
            <span>☀ elevation <strong style={{ color: "#DCE3EA" }}>{sun.altitude.toFixed(1)}°</strong></span>
            <span>☀ azimuth <strong style={{ color: "#DCE3EA" }}>{sun.azimuth.toFixed(0)}° {toCompass(sun.azimuth)}</strong></span>
            <span>gold bearing <strong style={{ color: "#DCE3EA" }}>{antisolar.toFixed(0)}° {toCompass(antisolar)}</strong></span>
          </div>
        </section>

        {/* Field conditions */}
        <section style={{ ...card, marginBottom: 14 }}>
          <span style={label}>Field conditions</span>
          <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 240px" }}>
              <div style={{ fontSize: 13, marginBottom: 8 }}>Rain screen opposite the sun ({toCompass(antisolar)} sky): <strong style={{ color: "#E9B84E" }}>{rainOpposite}%</strong></div>
              <input type="range" min="0" max="100" value={rainOpposite} onChange={(ev) => setRainOpposite(+ev.target.value)} style={{ width: "100%" }} aria-label="Rain opposite the sun" />
            </div>
            <button onClick={() => setSunlit(!sunlit)}
              style={{ background: sunlit ? "#E9B84E" : "#1A2430", color: sunlit ? "#1A2430" : "#8FA0B0", border: "1px solid #3A4B5E", borderRadius: 10, padding: "10px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              {sunlit ? "☀ Beam confirmed" : "☁ Beam blocked"}
            </button>
          </div>
        </section>

        {/* Mission windows */}
        <section style={{ ...card, marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ ...label, marginBottom: 0 }}>Mission windows today</span>
            <button onClick={() => { setLive(true); setScrubMins(null); }}
              style={{ background: live ? "#2E3D4E" : "#E9B84E", color: live ? "#8FA0B0" : "#1A2430", border: "none", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              {live ? "● live" : "↺ back to now"}
            </button>
          </div>
          <DayTimeline lat={lat} lon={lon} date={now} nowMins={nowMins} onScrub={(m) => { setLive(false); setScrubMins(m); }} />
        </section>

        {/* Agent position */}
        <section style={card}>
          <span style={label}>Agent position</span>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <label style={{ fontSize: 13 }}>Lat <input style={input} type="number" step="0.01" value={lat} onChange={(ev) => setLat(+ev.target.value)} /></label>
            <label style={{ fontSize: 13 }}>Lon <input style={input} type="number" step="0.01" value={lon} onChange={(ev) => setLon(+ev.target.value)} /></label>
            <button onClick={locate} style={{ background: "#1A2430", color: "#E9B84E", border: "1px solid #E9B84E66", borderRadius: 8, padding: "9px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>◎ Use my location</button>
            {geoMsg && <span style={{ fontSize: 12, color: "#8FA0B0" }}>{geoMsg}</span>}
          </div>
        </section>

        <footer style={{ marginTop: 22, fontSize: 12, color: "#5F7186", lineHeight: 1.6 }}>
          Mission briefing: the gold is a 42° circle around the antisolar point — the shadow of your own head. Solar position computed from your coordinates in real time. Verified sightings earn the Pot of Gold badge 🪙 (v2: live radar, alerts, and the agent logbook).
        </footer>
      </div>
    </div>
  );
}
