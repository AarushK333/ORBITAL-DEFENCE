import { useEffect, useMemo, useState } from "react";
import { LAUNCH_COUNTRIES } from "./launchSites";
import { findLaunchWindows } from "./launchWindowEngine";

const DESTINATIONS = {
  LEO: {
    name: "Low Earth Orbit",
    shortName: "LEO",
    deltaV: 9.4,
    transferDays: 0.1,
    distance: "Approx. 200–2,000 km altitude",
    description: "Earth-orbit insertion reference mission.",
    phases: ["Launch and ascent", "Orbital insertion", "Orbit checkout"],
    path: "M 45 150 C 90 30, 230 30, 275 150",
  },
  MOON: {
    name: "Moon",
    shortName: "LUNAR",
    deltaV: 12.6,
    transferDays: 5,
    distance: "Approx. 384,400 km average distance",
    description: "Simplified Earth-to-Moon transfer reference.",
    phases: ["Launch and parking orbit", "Trans-lunar injection", "Lunar transfer", "Arrival and orbit insertion"],
    path: "M 45 150 C 95 20, 225 20, 275 150",
  },
  MARS: {
    name: "Mars",
    shortName: "MARS",
    deltaV: 13.6,
    transferDays: 210,
    distance: "Varies with planetary positions",
    description: "Simplified interplanetary transfer reference.",
    phases: ["Launch and Earth departure", "Interplanetary cruise", "Mars approach", "Arrival and capture"],
    path: "M 45 150 C 75 8, 245 8, 275 150",
  },
};

const PROPULSION = {
  hydrolox: { name: "Hydrolox chemical", isp: 450 },
  kerolox: { name: "Kerolox chemical", isp: 330 },
  solid: { name: "Solid rocket", isp: 280 },
};

const G0 = 9.80665;

function formatMass(value) {
  if (!Number.isFinite(value)) return "—";
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function formatDateTime(timestamp, timeZone) {
  const date = new Date(timestamp);
  const dateText = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(date);
  const timeText = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  }).format(date);
  return { dateText, timeText };
}

function formatCountdown(timestamp, now) {
  const remaining = Math.max(0, timestamp - now);
  const days = Math.floor(remaining / 86400000);
  const hours = Math.floor((remaining % 86400000) / 3600000);
  const minutes = Math.floor((remaining % 3600000) / 60000);
  return days > 0 ? `${days}d ${hours}h ${minutes}m` : `${hours}h ${minutes}m`;
}

export default function MissionPlanner({ issOmm, issLoading = false, issError = null }) {
  const [destination, setDestination] = useState("LEO");
  const [payloadMass, setPayloadMass] = useState("500");
  const [dryMass, setDryMass] = useState("1200");
  const [propulsion, setPropulsion] = useState("hydrolox");
  const [countryCode, setCountryCode] = useState("IN");
  const [siteId, setSiteId] = useState("sriharikota");
  const [planned, setPlanned] = useState(false);
  const [windowResults, setWindowResults] = useState(null);
  const [windowError, setWindowError] = useState("");
  const [now, setNow] = useState(Date.now());

  const mission = DESTINATIONS[destination];
  const engine = PROPULSION[propulsion];
  const selectedCountry = LAUNCH_COUNTRIES.find((country) => country.code === countryCode) ?? LAUNCH_COUNTRIES[0];
  const launchSites = selectedCountry.sites;
  const selectedSite = launchSites.find((site) => site.id === siteId) ?? launchSites[0];

  const results = useMemo(() => {
    const payload = Number(payloadMass);
    const dry = Number(dryMass);
    const valid = Number.isFinite(payload) && payload > 0 &&
      Number.isFinite(dry) && dry > 0;
    if (!valid) return { valid: false };

    const initialMass = payload + dry;
    const massRatio = Math.exp((mission.deltaV * 1000) / (engine.isp * G0));
    const propellant = initialMass * (massRatio - 1);
    const totalLaunchMass = initialMass + propellant;

    return {
      valid: Number.isFinite(propellant) && Number.isFinite(totalLaunchMass),
      initialMass,
      propellant,
      totalLaunchMass,
      massRatio,
    };
  }, [payloadMass, dryMass, mission.deltaV, engine.isp]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  function invalidatePlan() {
    setPlanned(false);
    setWindowResults(null);
    setWindowError("");
  }

  function selectDestination(value) {
    setDestination(value);
    invalidatePlan();
  }

  function selectCountry(value) {
    const country = LAUNCH_COUNTRIES.find((item) => item.code === value);
    setCountryCode(value);
    setSiteId(country?.sites[0]?.id ?? "");
    invalidatePlan();
  }

  function calculateMission() {
    setPlanned(true);
    setWindowResults(null);
    setWindowError("");

    if (!issOmm) {
      setWindowError(issLoading
        ? "Waiting for live ISS orbital elements. Try again when data loading finishes."
        : `Live ISS orbital elements are unavailable${issError ? `: ${issError}` : "."} A hybrid launch-window screening cannot be calculated right now.`);
      return;
    }

    try {
      const result = findLaunchWindows(issOmm, selectedSite);
      setWindowResults(result);
    } catch (error) {
      setWindowError(error.message || "Launch-window calculation failed.");
    }
  }

  const recommendedWindow = windowResults?.recommended ?? null;
  const recommendedLocal = recommendedWindow
    ? formatDateTime(recommendedWindow.timestamp, selectedSite.timeZone)
    : null;
  const recommendedUtc = recommendedWindow
    ? formatDateTime(recommendedWindow.timestamp, "UTC")
    : null;

  return (
    <section className="mission-planner-panel">
      <div className="mission-planner-heading">
        <div>
          <p className="mission-kicker">SIMULATED MISSION DESIGN</p>
          <h3>Mission Planner</h3>
          <p className="mission-description">
            Configure a destination, launch facility and conceptual propulsion budget.
          </p>
        </div>
        <span className="mission-status">HYBRID SCREENING</span>
      </div>

      <div className="mission-destination-grid" role="group" aria-label="Mission destination">
        {Object.entries(DESTINATIONS).map(([key, item]) => (
          <button
            type="button"
            key={key}
            className={destination === key ? "mission-destination active" : "mission-destination"}
            onClick={() => selectDestination(key)}
            aria-pressed={destination === key}
          >
            <span>{item.shortName}</span>
            <strong>{item.name}</strong>
          </button>
        ))}
      </div>

      <div className="mission-planner-layout">
        <div className="mission-inputs">
          <label className="mission-field">
            <span>Launch country / region</span>
            <select value={countryCode} onChange={(event) => selectCountry(event.target.value)}>
              {LAUNCH_COUNTRIES.map((country) => (
                <option value={country.code} key={country.code}>{country.name}</option>
              ))}
            </select>
          </label>

          <label className="mission-field">
            <span>Launch facility</span>
            <select
              value={selectedSite.id}
              onChange={(event) => { setSiteId(event.target.value); invalidatePlan(); }}
            >
              {launchSites.map((site) => (
                <option value={site.id} key={site.id}>{site.name}</option>
              ))}
            </select>
          </label>

          <div className="mission-site-details">
            <span>SELECTED LAUNCH SITE</span>
            <strong>{selectedSite.name}</strong>
            <p>{selectedSite.latitude.toFixed(4)}°, {selectedSite.longitude.toFixed(4)}° · {selectedSite.elevationM} m elevation</p>
            <p>Local timezone: {selectedSite.timeZone}</p>
          </div>

          <label className="mission-field">
            <span>Payload mass (kg)</span>
            <input
              type="number"
              min="1"
              max="100000"
              value={payloadMass}
              onChange={(event) => { setPayloadMass(event.target.value); invalidatePlan(); }}
            />
          </label>

          <label className="mission-field">
            <span>Spacecraft dry mass (kg)</span>
            <input
              type="number"
              min="1"
              max="1000000"
              value={dryMass}
              onChange={(event) => { setDryMass(event.target.value); invalidatePlan(); }}
            />
          </label>

          <label className="mission-field">
            <span>Propulsion preset</span>
            <select
              value={propulsion}
              onChange={(event) => { setPropulsion(event.target.value); invalidatePlan(); }}
            >
              {Object.entries(PROPULSION).map(([key, item]) => (
                <option value={key} key={key}>{item.name} — {item.isp} s Isp</option>
              ))}
            </select>
          </label>

          <div className="mission-reference">
            <span>REFERENCE DELTA-V</span>
            <strong>{mission.deltaV.toFixed(1)} km/s</strong>
            <p>{mission.description}</p>
          </div>

          <button
            type="button"
            className="mission-calculate-btn"
            onClick={calculateMission}
            disabled={!results.valid || issLoading}
          >
            {issLoading ? "LOADING LIVE ORBITAL DATA..." : "CALCULATE MISSION + LAUNCH WINDOW"}
          </button>
        </div>

        <div className="mission-trajectory-card">
          <div className="mission-trajectory-title">
            <span>CONCEPTUAL TRAJECTORY</span>
            <span>{mission.shortName}</span>
          </div>
          <svg className="mission-trajectory" viewBox="0 0 320 190" role="img" aria-label={`Conceptual Earth to ${mission.name} trajectory illustration`}>
            <defs>
              <radialGradient id="missionEarthGlow">
                <stop offset="0%" stopColor="#45c8ff" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#45c8ff" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="missionOrbitLine">
                <stop offset="0%" stopColor="#45c8ff" />
                <stop offset="100%" stopColor="#a58bff" />
              </linearGradient>
            </defs>
            <circle cx="45" cy="150" r="38" fill="url(#missionEarthGlow)" />
            <circle cx="45" cy="150" r="17" fill="#1479b8" stroke="#65d7ff" strokeWidth="1.5" />
            <path d="M 31 145 Q 44 132 58 145 M 30 154 Q 44 163 59 151" fill="none" stroke="#8ce4ff" strokeWidth="2" opacity="0.8" />
            <path d={mission.path} fill="none" stroke="url(#missionOrbitLine)" strokeWidth="2.5" strokeDasharray="5 5" />
            <circle cx="275" cy="150" r={destination === "LEO" ? 7 : destination === "MOON" ? 10 : 13} fill={destination === "MARS" ? "#d87850" : "#aab5c2"} stroke="#ffffff" strokeWidth="1" />
            <circle cx="275" cy="150" r="22" fill="none" stroke="#6d8ba9" strokeDasharray="3 5" opacity="0.6" />
            <text x="45" y="184" fill="#9eb7ce" textAnchor="middle" fontSize="10">EARTH</text>
            <text x="275" y="184" fill="#9eb7ce" textAnchor="middle" fontSize="10">{destination === "LEO" ? "ORBIT" : mission.shortName}</text>
            <text x="160" y="25" fill="#9eb7ce" textAnchor="middle" fontSize="9">NOT TO SCALE</text>
          </svg>
          <p>{mission.distance}</p>
        </div>
      </div>

      {planned && results.valid && (
        <div className="mission-results">
          <div className="mission-results-heading">
            <h4>MISSION ESTIMATE</h4>
            <span>CALCULATED LOCALLY</span>
          </div>
          <div className="mission-metrics">
            <div><span>TRANSFER TIME</span><strong>{mission.transferDays < 1 ? "Orbit insertion" : `~${mission.transferDays} days`}</strong></div>
            <div><span>PROPELLANT ESTIMATE</span><strong>{formatMass(results.propellant)} kg</strong></div>
            <div><span>INITIAL MASS + PROPELLANT</span><strong>{formatMass(results.totalLaunchMass)} kg</strong></div>
            <div><span>MASS RATIO</span><strong>{results.massRatio.toFixed(2)} : 1</strong></div>
          </div>
          <div className="mission-phase-list">
            <h4>SIMULATED MISSION PROFILE</h4>
            <ol>
              {mission.phases.map((phase, index) => <li key={phase}><span>{String(index + 1).padStart(2, "0")}</span>{phase}</li>)}
            </ol>
          </div>
        </div>
      )}

      {planned && (
        <div className="launch-window-panel">
          <div className="mission-results-heading">
            <h4>LAUNCH WINDOW ANALYSIS</h4>
            <span>7-DAY SEARCH · 10-MINUTE STEPS</span>
          </div>

          {windowError && <p className="launch-window-message">{windowError}</p>}

          {windowResults && (
            <>
              <div className="launch-data-status">
                <span className="data-live-dot" />
                LIVE INPUT: ISS GP ORBITAL ELEMENTS
                <span className="launch-data-epoch">Epoch: {windowResults.dataEpoch}</span>
              </div>

              {recommendedWindow ? (
                <>
                  <div className="launch-recommendation">
                    <div className="launch-recommendation-top">
                      <span>EARLIEST LOW-EXPOSURE CANDIDATE</span>
                      <strong className={`launch-risk-${recommendedWindow.riskLevel.toLowerCase()}`}>{recommendedWindow.riskLevel} SCREENING</strong>
                    </div>
                    <div className="launch-recommendation-date">{recommendedLocal.dateText}</div>
                    <div className="launch-recommendation-time">{recommendedLocal.timeText} · {selectedSite.timeZone}</div>
                    <div className="launch-utc-time">UTC: {recommendedUtc.dateText} · {recommendedUtc.timeText}</div>
                    <div className="launch-countdown">Window begins in: <strong>{formatCountdown(recommendedWindow.timestamp, now)}</strong></div>
                  </div>

                  <div className="launch-window-metrics">
                    <div><span>ISS SUBPOINT DISTANCE</span><strong>{Math.round(recommendedWindow.distanceKm).toLocaleString()} km</strong></div>
                    <div><span>WINDOWS EVALUATED</span><strong>{windowResults.evaluated.toLocaleString()}</strong></div>
                    <div><span>LOW-EXPOSURE CANDIDATES</span><strong>{windowResults.lowCount.toLocaleString()}</strong></div>
                  </div>
                </>
              ) : (
                <p className="launch-window-message">
                  No low-exposure candidate was found in this seven-day screening period. This does not mean no launch opportunity exists; try recalculating later or use a longer analysis period in a future version.
                </p>
              )}

              <div className="launch-timeline">
                <div className="launch-timeline-heading">
                  <strong>SCREENING TIMELINE</strong>
                  <span>Each block = 10 minutes</span>
                </div>
                <div className="launch-timeline-track">
                  {windowResults.samples.map((sample, index) => (
                    <span
                      key={sample.timestamp}
                      title={`${new Date(sample.timestamp).toISOString()} · ${sample.riskLevel}`}
                      className={`launch-timeline-cell launch-cell-${sample.riskLevel.toLowerCase()}`}
                    />
                  ))}
                </div>
                <div className="launch-timeline-legend">
                  <span><i className="launch-cell-low" /> Low proximity</span>
                  <span><i className="launch-cell-moderate" /> Moderate proximity</span>
                  <span><i className="launch-cell-high" /> High proximity</span>
                </div>
              </div>
              <p className="launch-method-note">
                Screening uses the live ISS GP/OMM elements to estimate the ISS ground-track distance from the selected launch site. It is a simple proximity screen, not a launch-trajectory conjunction analysis. Other satellites and debris are not fully represented by this data source.
              </p>
            </>
          )}
        </div>
      )}

      <p className="mission-disclaimer">
        Educational model only. Delta-v and transfer times are broad reference assumptions.
        The rocket-equation propellant estimate omits staging, tankage, reserves, gravity/drag
        modelling, trajectory optimisation and real launch-window geometry. The launch-window
        feature is an ISS ground-track proximity screen, not a prediction that a launch is
        collision-free or an operational launch recommendation.
      </p>
    </section>
  );
}
