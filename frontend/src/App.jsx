
import { useState, useEffect, useCallback, useRef } from "react";

import "./App.css";
import { Canvas } from "@react-three/fiber";
import Earth from "./Earth";
import CollisionAnalysis from "./CollisionAnalysis";
import AvoidanceSimulation from "./AvoidanceSimulation";
import EmergencyEventLog from "./EmergencyEventLog";
import MissionPlanner from "./MissionPlanner";
import { fetchISSData, fetchTrackedSatellites, fetchTrackedDebris } from "./realSatelliteData";
import { calculateISSPosition, calculateSatellitePosition } from "./issPosition";
import SatelliteIntelligence from "./SatelliteIntelligence";
import RealDebrisMonitor from "./RealDebrisMonitor";
import RealCollisionAssessment from "./RealCollisionAssessment";
import {
  connectSerialAlert,
  syncHighRiskHardware,
} from "./hardwareAlert";
import { calculateTargetedManeuver } from "./maneuverPlanner";

function getThreatKey(event) {
  return event.isSpawnedHighRisk
    ? `manual:${event.manualEventId}:${event.satellite}:${event.debris}`
    : `natural:${event.satellite}:${event.debris}`;
}

function App() {
  const [selectedSatellite, setSelectedSatellite] = useState(null);
  const [activeManeuver, setActiveManeuver] = useState(null);
  const [earthMode, setEarthMode] = useState("REAL-TIME");
  const [trackingMode, setTrackingMode] = useState("REAL");

  const [highRiskCount, setHighRiskCount] = useState(0);
  const [highRiskSatellites, setHighRiskSatellites] = useState([]);
  const [spawnedHighRisk, setSpawnedHighRisk] = useState(false);
  const [manualEventId, setManualEventId] = useState(0);
  const [dismissedThreatKeys, setDismissedThreatKeys] = useState([]);
  const [currentHighRiskEvents, setCurrentHighRiskEvents] = useState([]);
  const [emergencyPopup, setEmergencyPopup] = useState(null);
  const [countdown, setCountdown] = useState(5);
  const triggeredThreatKeysRef = useRef(new Set());
  const [alertMuted, setAlertMuted] = useState(false);
  const [hardwareConnected, setHardwareConnected] = useState(false);
  const [hardwareError, setHardwareError] = useState(null);
  const [realAssessmentHighRisk, setRealAssessmentHighRisk] = useState(false);
  const [realAssessmentNotification, setRealAssessmentNotification] = useState(null);
  const [activeNav, setActiveNav] = useState("overview");
  const [openUtilityPanel, setOpenUtilityPanel] = useState(null);

  // EMERGENCY EVENT LOG
  const [riskEvents, setRiskEvents] = useState([]);
  const previousRiskState = useRef(false);

  // ISS DATA
  const [issData, setIssData] = useState(null);
  const [issLoading, setIssLoading] = useState(true);
  const [issError, setIssError] = useState(null);
  const [issPosition, setIssPosition] = useState(null);
  const [positionError, setPositionError] = useState(null);
  const [trackedSatellites, setTrackedSatellites] = useState([]);
  const [trackedPositions, setTrackedPositions] = useState({});
  const [trackedLoading, setTrackedLoading] = useState(true);
  const [trackedErrors, setTrackedErrors] = useState([]);
  const [selectedTrackedSatelliteId, setSelectedTrackedSatelliteId] = useState("25544");
  const [trackedDebris, setTrackedDebris] = useState([]);
  const [trackedDebrisDisplay, setTrackedDebrisDisplay] = useState([]);
  const [trackedDebrisPositions, setTrackedDebrisPositions] = useState([]);
  const [trackedDebrisGroups, setTrackedDebrisGroups] = useState([]);
  const [trackedDebrisLoading, setTrackedDebrisLoading] = useState(true);
  const [trackedDebrisErrors, setTrackedDebrisErrors] = useState([]);

  const highRiskAlert = highRiskCount > 0;
  const hardwareHighRisk = trackingMode === "REAL" ? realAssessmentHighRisk : highRiskAlert;

  // DASHBOARD OBJECT COUNTS
  // REAL mode uses the complete returned catalogues, not only the 3D debris sample.
  const simulationSatelliteCount = 3;
  const simulationDebrisCount = 6;
  const realSatelliteCount = trackedSatellites.length;
  const realDebrisCount = trackedDebris.length;
  const realTrackedObjectCount = realSatelliteCount + realDebrisCount;
  const realCountsLoading = trackedLoading || trackedDebrisLoading;
  const realCountsPartial = !realCountsLoading &&
    (trackedErrors.length > 0 || trackedDebrisErrors.length > 0);
  const formatCount = (count) => count.toLocaleString("en-US");

  // FETCH ISS DATA
  useEffect(() => {
    let isMounted = true;

    async function loadISSData() {
      try {
        setIssLoading(true);
        setIssError(null);

        const data = await fetchISSData();

        if (isMounted) {
          setIssData(data);
        }
      } catch (error) {
        if (isMounted) {
          setIssError(error.message);
        }
      } finally {
        if (isMounted) {
          setIssLoading(false);
        }
      }
    }

    loadISSData();

    return () => {
      isMounted = false;
    };
  }, []);

  // CALCULATE ISS POSITION
  useEffect(() => {
    if (!issData?.omm) return;

    function updateISSPosition() {
      try {
        const position = calculateISSPosition(issData.omm);

        setIssPosition(position);
        setPositionError(null);
      } catch (error) {
        console.error("ISS Position Error:", error);
        setPositionError(error.message);
      }
    }

    updateISSPosition();

    const interval = setInterval(updateISSPosition, 1000);

    return () => clearInterval(interval);
  }, [issData]);

  // FETCH THE REAL SATELLITE CATALOGUE (GP/OMM RECORDS ARE CACHED FOR TWO HOURS)
  useEffect(() => {
    let isMounted = true;

    async function loadTrackedSatellites() {
      try {
        setTrackedLoading(true);
        const result = await fetchTrackedSatellites();
        if (isMounted) {
          setTrackedSatellites(result.satellites);
          setTrackedErrors(result.errors);
          if (
            !result.satellites.some(
              (satellite) => String(satellite.noradId) === selectedTrackedSatelliteId
            )
          ) {
            setSelectedTrackedSatelliteId(String(result.satellites[0].noradId));
          }
        }
      } catch (error) {
        if (isMounted) setTrackedErrors([error.message]);
      } finally {
        if (isMounted) setTrackedLoading(false);
      }
    }

    loadTrackedSatellites();
    return () => {
      isMounted = false;
    };
  }, []);

  // FETCH REAL CATALOGUED DEBRIS GROUPS (CACHED FOR TWO HOURS)
  useEffect(() => {
    let isMounted = true;

    async function loadTrackedDebris() {
      try {
        setTrackedDebrisLoading(true);
        const result = await fetchTrackedDebris();

        if (isMounted) {
          setTrackedDebris(result.debris);
          setTrackedDebrisDisplay(result.displayDebris);
          setTrackedDebrisGroups(result.groups);
          setTrackedDebrisErrors(result.errors);
        }
      } catch (error) {
        if (isMounted) setTrackedDebrisErrors([error.message]);
      } finally {
        if (isMounted) setTrackedDebrisLoading(false);
      }
    }

    loadTrackedDebris();
    return () => {
      isMounted = false;
    };
  }, []);

  // PROPAGATE A BALANCED VISUAL SAMPLE OF REAL DEBRIS ONCE PER SECOND.
  // The full catalogue remains available for counts; only a limited sample
  // is drawn to keep the 3D scene responsive.
  useEffect(() => {
    if (trackedDebrisDisplay.length === 0) {
      setTrackedDebrisPositions([]);
      return;
    }

    function updateDebrisPositions() {
      const positions = [];

      trackedDebrisDisplay.forEach((object) => {
        try {
          const position = calculateSatellitePosition(object.omm);
          if (position?.eciPosition) {
            positions.push({
              noradId: object.noradId,
              groupKey: object.groupKey,
              position,
            });
          }
        } catch (error) {
          // Skip an individual element set that cannot currently propagate.
        }
      });

      setTrackedDebrisPositions(positions);
    }

    updateDebrisPositions();
    const interval = setInterval(updateDebrisPositions, 1000);
    return () => clearInterval(interval);
  }, [trackedDebrisDisplay]);

  // PROPAGATE EACH CACHED ORBITAL ELEMENT SET LOCALLY ONCE PER SECOND
  useEffect(() => {
    if (trackedSatellites.length === 0) return;

    function updateTrackedPositions() {
      const nextPositions = {};
      trackedSatellites.forEach((satellite) => {
        try {
          nextPositions[String(satellite.noradId)] =
            calculateSatellitePosition(satellite.omm);
        } catch (error) {
          console.error(`Position calculation failed for ${satellite.shortName}:`, error);
        }
      });
      setTrackedPositions(nextPositions);
    }

    updateTrackedPositions();
    const interval = setInterval(updateTrackedPositions, 1000);
    return () => clearInterval(interval);
  }, [trackedSatellites]);

  // SHORTCUT: SHIFT + H OR ALT + H
  // TO SPAWN/CLEAR A SIMULATED HIGH-RISK ALERT
  useEffect(() => {
    function handleKeyDown(event) {
      if (trackingMode !== "SIMULATION") return;
      const target = event.target;

      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if (isTyping) return;

      const key = event.key.toLowerCase();

      if (key === "h" && (event.shiftKey || event.altKey)) {
        event.preventDefault();
        if (!spawnedHighRisk) {
          setManualEventId((previous) => previous + 1);
        }
        setSpawnedHighRisk((previous) => !previous);
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [spawnedHighRisk, trackingMode]);

  // SYNC BUZZER + LED WITH HIGH-RISK STATE
  useEffect(() => {
    syncHighRiskHardware(hardwareHighRisk, alertMuted).catch((error) => {
      console.error("Hardware alert error:", error);
      setHardwareError(error.message);
    });
  }, [hardwareHighRisk, alertMuted, hardwareConnected]);

  // COLLISION RISK CHANGE + EMERGENCY EVENT LOG
  const handleRiskChange = useCallback((data) => {
    setCurrentHighRiskEvents(data.highRiskEvents || []);

    const count = data.highRiskCount;

    setHighRiskCount(count);

    const satellites = data.highRiskSatellites || [];

    setHighRiskSatellites(satellites);

    const currentlyHighRisk = data.hasHighRisk;

    // Record an event only when the overall risk state changes
    if (currentlyHighRisk !== previousRiskState.current) {
      previousRiskState.current = currentlyHighRisk;

      const isManualEvent = satellites.includes("SIMULATED-SPAWN");
      const timestamp = new Date().toLocaleTimeString();

      const event = currentlyHighRisk
        ? {
            id: `${Date.now()}-HIGH`,
            time: timestamp,
            type: "HIGH RISK DETECTED",
            level: "HIGH",
            details: isManualEvent
              ? `Manually triggered emergency event. Affected objects: ${satellites.join(", ")}`
              : `Collision risk detected. Affected satellites: ${satellites.join(", ")}`,
          }
        : {
            id: `${Date.now()}-NORMAL`,
            time: timestamp,
            type: "SYSTEM NORMAL",
            level: "NORMAL",
            details:
              "High-risk condition has cleared. Orbital monitoring continues.",
          };

      setRiskEvents((previous) =>
        [event, ...previous].slice(0, 30)
      );
    }
  }, []);

  // DISMISS A THREAT SO IT CANNOT IMMEDIATELY RE-TRIGGER
  function dismissThreat(event) {
    if (!event) return;

    const key = getThreatKey(event);
    triggeredThreatKeysRef.current.add(key);

    setDismissedThreatKeys((previous) =>
      previous.includes(key) ? previous : [...previous, key]
    );
  }

  // EXECUTE THE SIMULATED TARGETED AVOIDANCE MANOEUVRE
  function executeEmergencyManeuver(event) {
    if (!event) return;

    dismissThreat(event);

    const maneuver = calculateTargetedManeuver(
      event.satellite,
      event.debris,
      event.elapsedTime ?? 0
    );

    if (maneuver) {
      setSelectedSatellite(event.satellite);
      setActiveManeuver({
        ...maneuver,
        source: "EMERGENCY",
      });
    }

    setEmergencyPopup(null);
    setCountdown(5);
  }

  // RESET MANOEUVRE AND DISMISS THE ENCOUNTER THAT CAUSED IT
  function handleResetManeuver() {
    const keysToDismiss = currentHighRiskEvents.map(getThreatKey);

    keysToDismiss.forEach((key) =>
      triggeredThreatKeysRef.current.add(key)
    );

    setDismissedThreatKeys((previous) =>
      Array.from(new Set([...previous, ...keysToDismiss]))
    );

    setEmergencyPopup(null);
    setCountdown(5);
    setActiveManeuver(null);
  }

  // WAIT FIVE SECONDS AFTER A NEW HIGH-RISK DETECTION BEFORE SHOWING THE POPUP
  const pendingEmergencyEvent =
    currentHighRiskEvents.find(
      (event) => !dismissedThreatKeys.includes(getThreatKey(event))
    ) || null;
  const pendingThreatKey = pendingEmergencyEvent
    ? getThreatKey(pendingEmergencyEvent)
    : null;

  useEffect(() => {
    if (!pendingEmergencyEvent || !pendingThreatKey) {
      return;
    }

    if (triggeredThreatKeysRef.current.has(pendingThreatKey)) {
      return;
    }

    triggeredThreatKeysRef.current.add(pendingThreatKey);

    const eventSnapshot = pendingEmergencyEvent;
    const timer = setTimeout(() => {
      setEmergencyPopup(eventSnapshot);
      setCountdown(5);
    }, 5000);

    return () => clearTimeout(timer);
  }, [pendingThreatKey]);

  // COUNT DOWN FOR FIVE SECONDS, THEN EXECUTE AUTOMATICALLY
  useEffect(() => {
    if (!emergencyPopup) return;

    if (countdown <= 0) {
      executeEmergencyManeuver(emergencyPopup);
      return;
    }

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [emergencyPopup, countdown]);

  // SWITCH BETWEEN REAL CATALOGUE TRACKING AND THE ORIGINAL SIMULATION
  function switchTrackingMode(nextMode) {
    if (nextMode === trackingMode) return;
    setRealAssessmentHighRisk(false);
    setRealAssessmentNotification(null);
    if (nextMode === "REAL") {
      setSpawnedHighRisk(false);
      setActiveManeuver(null);
      setEmergencyPopup(null);
      setCountdown(5);
      setHighRiskCount(0);
      setHighRiskSatellites([]);
      setCurrentHighRiskEvents([]);
      setDismissedThreatKeys([]);
      triggeredThreatKeysRef.current.clear();
      previousRiskState.current = false;
      setSelectedSatellite(null);
    }
    setTrackingMode(nextMode);
    // Keep the Earth rotation behaviour paired with the selected tracking mode.
    setEarthMode(nextMode === "REAL" ? "REAL-TIME" : "DEMO");
  }

  function navigateToSection(sectionId, navKey, requiredMode = null) {
    setOpenUtilityPanel(null);
    setActiveNav(navKey);

    if (requiredMode && trackingMode !== requiredMode) {
      switchTrackingMode(requiredMode);
    }

    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, requiredMode && trackingMode !== requiredMode ? 120 : 0);
  }

  // CONNECT ARDUINO HARDWARE
  async function handleConnectHardware() {
    try {
      setHardwareError(null);

      await connectSerialAlert();

      setHardwareConnected(true);
    } catch (error) {
      setHardwareError(error.message);
    }
  }

  // SATELLITE DATABASE
  const satelliteDatabase = {
    "ORBIT-01": {
      altitude: "550 km",
      velocity: "7.60 km/s",
      inclination: "53°",
      mission: "Earth Observation",
    },
    "ORBIT-02": {
      altitude: "800 km",
      velocity: "7.45 km/s",
      inclination: "70°",
      mission: "Communication",
    },
    "ORBIT-03": {
      altitude: "1200 km",
      velocity: "7.25 km/s",
      inclination: "98°",
      mission: "Scientific Research",
    },
  };

  return (
    <div className="app">
      {/* TOP NAVIGATION */}
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">◎</div>

          <div>
            <h1>ORBITAL DEFENCE</h1>
            <span>SPACE SITUATIONAL AWARENESS SYSTEM</span>
          </div>
        </div>

        <div className="system-status">
          <span className="status-dot"></span>
          SYSTEM OPERATIONAL
        </div>

        <div className="top-right">MISSION CONTROL</div>
      </header>

      {/* MAIN DASHBOARD */}
      <main className="dashboard">
        {/* LEFT SIDEBAR */}
        <aside className="sidebar">
          <p className="section-label">MAIN SYSTEMS</p>

          <button type="button" className={`nav-item ${activeNav === "overview" ? "active" : ""}`} onClick={() => navigateToSection("overview-section", "overview")}>◉ Overview</button>
          <button type="button" className={`nav-item ${activeNav === "earth" ? "active" : ""}`} onClick={() => navigateToSection("earth-monitor-section", "earth")}>◎ Earth Monitor</button>
          <button type="button" className={`nav-item ${activeNav === "satellites" ? "active" : ""}`} onClick={() => navigateToSection("satellite-tracking-section", "satellites", "REAL")}>✦ Satellite Tracking</button>
          <button type="button" className={`nav-item ${activeNav === "debris" ? "active" : ""}`} onClick={() => navigateToSection("space-debris-section", "debris", "REAL")}>◇ Space Debris</button>
          <button type="button" className={`nav-item ${activeNav === "collision" ? "active" : ""}`} onClick={() => navigateToSection("collision-analysis-section", "collision")}>⚠ Collision Analysis</button>
          <button type="button" className={`nav-item ${activeNav === "mission" ? "active" : ""}`} onClick={() => navigateToSection("mission-planning-section", "mission")}>⌁ Mission Planning</button>

          <div className="sidebar-bottom">
            <p className="section-label">SYSTEM</p>
            <button type="button" className={`nav-item ${openUtilityPanel === "settings" ? "active" : ""}`} onClick={() => setOpenUtilityPanel("settings")}>⚙ Settings</button>
            <button type="button" className={`nav-item ${openUtilityPanel === "about" ? "active" : ""}`} onClick={() => setOpenUtilityPanel("about")}>ⓘ About Project</button>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <section className="main-content" id="overview-section">
          <div className="page-heading">
            <div>
              <p className="eyebrow">GLOBAL SPACE SURVEILLANCE</p>
              <h2>Mission Overview</h2>
              <p className="subtitle">
                Monitoring Earth's orbital environment
              </p>
            </div>

            <div className="earth-mode-controls">
              <button
                className={`mode-btn ${hardwareConnected ? "active" : ""}`}
                onClick={handleConnectHardware}
                disabled={hardwareConnected}
              >
                {hardwareConnected
                  ? "BUZZER/LED CONNECTED"
                  : "CONNECT BUZZER/LED"}
              </button>

              <button
                className={`mode-btn ${alertMuted ? "active" : ""}`}
                onClick={() => setAlertMuted((prev) => !prev)}
              >
                {alertMuted ? "UNMUTE ALARM" : "MUTE ALARM"}
              </button>

              <div className={`live-indicator ${hardwareHighRisk ? "high-risk-active" : ""}`}>
                <span className="status-dot"></span>
                {hardwareHighRisk
                  ? trackingMode === "REAL" ? "HIGH SCREENING ALERT" : `HIGH RISK (${highRiskCount})`
                  : "LIVE MONITORING"}
              </div>
            </div>
          </div>

          {hardwareError && (
            <p className="subtitle">
              Hardware Error: {hardwareError}
            </p>
          )}

          {/* THE LARGE INLINE ALERT IS RESERVED FOR THE SIMULATION DEMO.
              REAL-MODE ALERTS USE THE COMPACT BOTTOM-RIGHT NOTIFICATION. */}
          {trackingMode === "SIMULATION" && (
            highRiskAlert ? (
              <div className="dashboard-risk-alert">
                <div className="dashboard-risk-icon">⚠</div>
                <div className="dashboard-risk-content">
                  <h3>HIGH RISK COLLISION ALERT</h3>
                  <p>{highRiskCount} high-risk encounter(s) currently detected.</p>
                  <p>
                    Affected Satellites:{" "}
                    {highRiskSatellites
                      .filter((name) => name !== "SIMULATED-SPAWN")
                      .join(", ") || "Simulation alert active"}
                  </p>
                  {spawnedHighRisk && <strong>MANUAL EMERGENCY SIMULATION ACTIVE</strong>}
                </div>
                <div className="dashboard-risk-status">ALERT ACTIVE</div>
              </div>
            ) : (
              <div className="dashboard-risk-normal">
                <span>●</span>
                NO HIGH-RISK ENCOUNTERS — SYSTEM MONITORING
              </div>
            )
          )}

          {/* LIVE OBJECT STATISTICS */}
          <div className="stats-grid">
            <div className="stat-card">
              <span>TRACKED OBJECTS</span>
              <strong>
                {trackingMode === "REAL"
                  ? realCountsLoading
                    ? "…"
                    : realTrackedObjectCount > 0 || !realCountsPartial
                      ? formatCount(realTrackedObjectCount)
                      : "—"
                  : formatCount(simulationSatelliteCount + simulationDebrisCount)}
              </strong>
              <small>
                {trackingMode === "REAL"
                  ? realCountsLoading
                    ? "Loading satellite and debris catalogues"
                    : realCountsPartial
                      ? "Partial catalogue — some sources unavailable"
                      : "Total catalogue records returned"
                  : "Simulated orbital objects"}
              </small>
            </div>

            <div className="stat-card">
              <span>ACTIVE SATELLITES</span>
              <strong>
                {trackingMode === "REAL"
                  ? trackedLoading
                    ? "…"
                    : trackedSatellites.length > 0 || trackedErrors.length === 0
                      ? formatCount(realSatelliteCount)
                      : "—"
                  : formatCount(simulationSatelliteCount)}
              </strong>
              <small>
                {trackingMode === "REAL"
                  ? trackedLoading
                    ? "Loading satellite catalogue"
                    : trackedErrors.length > 0
                      ? "Satellite catalogue partially unavailable"
                      : "Tracked satellite catalogue"
                  : "Simulated satellites"}
              </small>
            </div>

            <div className="stat-card">
              <span>DEBRIS OBJECTS</span>
              <strong>
                {trackingMode === "REAL"
                  ? trackedDebrisLoading
                    ? "…"
                    : realDebrisCount > 0 || trackedDebrisErrors.length === 0
                      ? formatCount(realDebrisCount)
                      : "—"
                  : formatCount(simulationDebrisCount)}
              </strong>
              <small>
                {trackingMode === "REAL"
                  ? trackedDebrisLoading
                    ? "Loading debris catalogues"
                    : trackedDebrisErrors.length > 0
                      ? "Partial debris catalogue"
                      : "Full returned catalogue · not just 3D sample"
                  : "Simulated debris objects"}
              </small>
            </div>

            <div className="stat-card">
              <span>COLLISION ALERTS</span>
              <strong>{trackingMode === "REAL" ? (realAssessmentHighRisk ? "1" : "0") : highRiskCount}</strong>

              <small>
                {trackingMode === "REAL"
                  ? realAssessmentHighRisk ? "Real-data screening alert active" : "No active screening alert"
                  : spawnedHighRisk
                    ? "Simulated high-risk spawned"
                    : highRiskAlert
                      ? "High-risk encounter active"
                      : "No high-risk alerts"}
              </small>
            </div>
          </div>

          {/* EARTH VIEW */}
          <div className="earth-panel" id="earth-monitor-section">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">
                  THREE-DIMENSIONAL VISUALIZATION
                </p>

                <h3>Earth Orbital Monitor</h3>
              </div>

              <div className="tracking-mode-controls">
                <span className="tracking-mode-label">TRACKING MODE</span>
                <button className={trackingMode === "REAL" ? "mode-btn active" : "mode-btn"} onClick={() => switchTrackingMode("REAL")}>
                  REAL SATELLITES
                </button>
                <button className={trackingMode === "SIMULATION" ? "mode-btn active" : "mode-btn"} onClick={() => switchTrackingMode("SIMULATION")}>
                  SIMULATION DEMO
                </button>
              </div>
            </div>

            {/* 3D EARTH VIEWER */}
            <div className="earth-viewer">
              <Canvas
                camera={{ position: [0, 0, 6], fov: 45 }}
                dpr={[1, 1.5]}
              >
                <Earth
                  onSelect={setSelectedSatellite}
                  activeManeuver={activeManeuver}
                  issPosition={issPosition}
                  earthRotation={issPosition?.gmst ?? 0}
                  earthMode={earthMode}
                  trackingMode={trackingMode}
                  issOmm={issData?.omm}
                  realSatellites={trackedSatellites.map((satellite) => ({ ...satellite, position: trackedPositions[String(satellite.noradId)] }))}
                  realDebris={trackedDebrisPositions}
                  onRealSatelliteSelect={setSelectedTrackedSatelliteId}
                />
              </Canvas>
            </div>

            {/* REAL SATELLITE DATA PANELS */}
            {trackingMode === "REAL" && (
            <>
            <div className="iss-panel">
              <h3>LIVE ISS TRACKING</h3>

              {issLoading && (
                <p>Retrieving ISS orbital data...</p>
              )}

              {issError && (
                <p>ISS Data Unavailable: {issError}</p>
              )}

              {issData && (
                <>
                  <h2>{issData.name}</h2>

                  <p>NORAD ID: {issData.noradId}</p>
                  <p>
                    Inclination:{" "}
                    {Number(issData.inclination).toFixed(2)}°
                  </p>
                  <p>Eccentricity: {issData.eccentricity}</p>
                  <p>Mean Motion: {issData.meanMotion} rev/day</p>
                  <p>Orbital Epoch: {issData.epoch}</p>
                  <p>Data Source: {issData.source}</p>
                  <p>Status: {issData.status}</p>

                  {positionError && (
                    <p>
                      Position Calculation Error: {positionError}
                    </p>
                  )}

                  {issPosition && (
                    <div className="iss-position">
                      <h3>CALCULATED ISS POSITION</h3>

                      <p>
                        Latitude: {issPosition.latitude.toFixed(4)}°
                      </p>

                      <p>
                        Longitude: {issPosition.longitude.toFixed(4)}°
                      </p>

                      <p>
                        Altitude: {issPosition.altitude.toFixed(2)} km
                      </p>

                      <p>
                        Orbital Velocity:{" "}
                        {issPosition.velocity.toFixed(3)} km/s
                      </p>

                      <p>
                        Last Calculation: {issPosition.calculatedAt}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>

            <div id="satellite-tracking-section" className="sidebar-anchor">
            <SatelliteIntelligence
              satellites={trackedSatellites}
              positions={trackedPositions}
              loading={trackedLoading}
              errors={trackedErrors}
              selectedId={selectedTrackedSatelliteId}
              onSelect={setSelectedTrackedSatelliteId}
            />
            </div>

            <div id="space-debris-section" className="sidebar-anchor">
            <RealDebrisMonitor
              totalCount={trackedDebris.length}
              displayedCount={trackedDebrisPositions.length}
              groups={trackedDebrisGroups}
              loading={trackedDebrisLoading}
              errors={trackedDebrisErrors}
            />
            </div>

            <div id="collision-analysis-section" className="sidebar-anchor">
            <RealCollisionAssessment
              satellites={trackedSatellites}
              debris={trackedDebrisDisplay}
              loading={trackedLoading || trackedDebrisLoading}
              errors={[...trackedErrors, ...trackedDebrisErrors]}
              selectedSatelliteId={selectedTrackedSatelliteId}
              onSatelliteSelect={setSelectedTrackedSatelliteId}
              onAssessmentChange={(report) => {
                const isHigh = Boolean(report && report.classification?.key === "high");
                setRealAssessmentHighRisk(isHigh);
                setRealAssessmentNotification(isHigh ? report : null);
              }}
            />
            </div>
            </>
            )}

            {/* SELECTED SIMULATED SATELLITE */}
            {trackingMode === "SIMULATION" && selectedSatellite && (
              <div className="satellite-info">
                <h3>SELECTED SATELLITE</h3>
                <h2>{selectedSatellite}</h2>

                <div className="satellite-details">
                  <p>
                    Altitude:{" "}
                    {satelliteDatabase[selectedSatellite]?.altitude ?? "N/A"}
                  </p>

                  <p>
                    Velocity:{" "}
                    {satelliteDatabase[selectedSatellite]?.velocity ?? "N/A"}
                  </p>

                  <p>
                    Inclination:{" "}
                    {satelliteDatabase[selectedSatellite]?.inclination ?? "N/A"}
                  </p>

                  <p>
                    Mission:{" "}
                    {satelliteDatabase[selectedSatellite]?.mission ?? "N/A"}
                  </p>

                  <p>
                    Status:{" "}
                    {activeManeuver?.satellite === selectedSatellite
                      ? "Avoidance Manoeuvre Applied"
                      : "Active Simulation"}
                  </p>

                  <p>Tracking: Orbital Monitoring</p>

                  {activeManeuver?.satellite === selectedSatellite && (
                    <div className="maneuver-info">
                      <h4>AVOIDANCE MANOEUVRE DATA</h4>

                      <p>Manoeuvre Status: Successfully Applied</p>

                      <p>
                        Separation Before:{" "}
                        {activeManeuver.separationBefore} model units
                      </p>

                      <p>
                        Separation After:{" "}
                        {activeManeuver.separationAfter} model units
                      </p>

                      <p>
                        Separation Improvement:{" "}
                        {(
                          activeManeuver.separationAfter -
                          activeManeuver.separationBefore
                        ).toFixed(2)}{" "}
                        model units
                      </p>
                    </div>
                  )}
                </div>

                <button onClick={() => setSelectedSatellite(null)}>
                  Clear Selection
                </button>
              </div>
            )}

            {/* MODE-SPECIFIC OBJECT STATUS */}
            {trackingMode === "SIMULATION" ? (
              <div className="debris-info" id="space-debris-section">
                <h3>SPACE DEBRIS MONITOR</h3>
                <h2>06 SIMULATED OBJECTS</h2>
                <p>Tracking Status: Active Simulation</p>
                <p>Object Type: Orbital Debris</p>
                <p>Data Source: Simulated Environment</p>
              </div>
            ) : (
              <div className="debris-info">
                <h3>REAL OBJECT MONITOR</h3>
                <h2>{trackedSatellites.length} CATALOGUE OBJECTS</h2>
                <p>Tracking Status: {trackedLoading ? "Retrieving orbital elements" : trackedSatellites.length ? "Orbital propagation active" : "Data unavailable"}</p>
                <p>Object Type: Publicly catalogued satellites</p>
                <p>Data Source: CelesTrak GP/OMM · SGP4 propagation</p>
              </div>
            )}

            {/* EARTH FOOTER */}
            <div className="earth-footer">
              <span>VIEW: GLOBAL</span>
              <span>MODE: {trackingMode === "REAL" ? "REAL SATELLITE TRACKING" : "SIMULATION DEMO"}</span>
              <span>DATA: {trackingMode === "REAL" ? "CELESTRAK GP/OMM" : "SIMULATED ENVIRONMENT"}</span>
            </div>
          </div>

          {/* BOTTOM PANELS */}
          <div className="bottom-grid">
            {/* SIMULATION-ONLY COLLISION AND AVOIDANCE SYSTEM */}
            {trackingMode === "SIMULATION" && (
            <div className="info-panel sidebar-anchor" id="collision-analysis-section">
              <h3>Collision Risk Assessment</h3>
              <p>Waiting for orbital data and analysis.</p>

              <CollisionAnalysis
                activeManeuver={activeManeuver}
                onRiskChange={handleRiskChange}
                spawnedHighRisk={spawnedHighRisk}
                manualEventId={manualEventId}
                dismissedThreatKeys={dismissedThreatKeys}
              />

              <AvoidanceSimulation
                setActiveManeuver={setActiveManeuver}
                activeManeuver={activeManeuver}
                onResetManeuver={handleResetManeuver}
              />
            </div>
            )}

            {/* MISSION PLANNING */}
            <div id="mission-planning-section" className="sidebar-anchor">
            <MissionPlanner
              issOmm={issData?.omm}
              issLoading={issLoading}
              issError={issError}
            />
            </div>

            {/* EMERGENCY EVENT LOG */}
            <EmergencyEventLog events={riskEvents} />
          </div>
        </section>
      </main>

      {openUtilityPanel && (
        <div
          className="utility-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpenUtilityPanel(null);
          }}
        >
          <section
            className="utility-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="utility-modal-title"
          >
            <button
              type="button"
              className="utility-modal-close"
              aria-label="Close panel"
              onClick={() => setOpenUtilityPanel(null)}
            >×</button>

            {openUtilityPanel === "settings" ? (
              <>
                <p className="utility-modal-kicker">SYSTEM CONFIGURATION</p>
                <h2 id="utility-modal-title">Settings</h2>
                <p className="utility-modal-description">Manage the dashboard's active monitoring mode and hardware alert controls.</p>

                <div className="utility-setting-row">
                  <div><strong>Tracking mode</strong><span>Choose live catalogue tracking or the simulation environment.</span></div>
                  <div className="utility-setting-actions">
                    <button type="button" className={trackingMode === "REAL" ? "mode-btn active" : "mode-btn"} onClick={() => switchTrackingMode("REAL")}>REAL</button>
                    <button type="button" className={trackingMode === "SIMULATION" ? "mode-btn active" : "mode-btn"} onClick={() => switchTrackingMode("SIMULATION")}>SIMULATION</button>
                  </div>
                </div>

                <div className="utility-setting-row">
                  <div><strong>Arduino alert hardware</strong><span>{hardwareConnected ? "Arduino connection is active." : "Connect the buzzer and LED using a supported browser and serial port."}</span></div>
                  <button type="button" className="mode-btn" onClick={handleConnectHardware} disabled={hardwareConnected}>{hardwareConnected ? "CONNECTED" : "CONNECT"}</button>
                </div>

                <div className="utility-setting-row">
                  <div><strong>Audible alert</strong><span>{alertMuted ? "The buzzer output is currently muted." : "The buzzer output is currently enabled."}</span></div>
                  <button type="button" className="mode-btn" onClick={() => setAlertMuted((previous) => !previous)}>{alertMuted ? "UNMUTE" : "MUTE"}</button>
                </div>

                {hardwareError && <p className="utility-modal-warning">Hardware message: {hardwareError}</p>}
                <p className="utility-modal-note">Dismissing a collision notification does not silence an active hardware alert. Use the mute control to mute the buzzer.</p>
              </>
            ) : (
              <>
                <p className="utility-modal-kicker">PROJECT INFORMATION</p>
                <h2 id="utility-modal-title">ORBITAL DEFENCE</h2>
                <p className="utility-modal-description">A space situational-awareness prototype for visualising orbital objects, screening close approaches, and exploring mission-planning concepts.</p>
                <div className="utility-about-grid">
                  <div><span>REAL ORBIT DATA</span><strong>CelesTrak GP/OMM</strong></div>
                  <div><span>ORBIT PROPAGATION</span><strong>SGP4</strong></div>
                  <div><span>3D VISUALISATION</span><strong>React Three Fiber</strong></div>
                  <div><span>HARDWARE ALERTS</span><strong>Arduino Uno</strong></div>
                </div>
                <div className="utility-about-note">
                  <strong>Scientific limitations</strong>
                  <p>Real-data close-approach results are preliminary screening estimates using available orbital elements and sampled propagation. They are not certified collision probabilities or operational spacecraft warnings. Mission-planning calculations are simplified educational estimates, not launch guidance.</p>
                </div>
                <p className="utility-modal-note">Built as an educational hardware-and-software exhibition prototype.</p>
              </>
            )}
          </section>
        </div>
      )}

      {/* AUTOMATIC HIGH-RISK EMERGENCY POPUP */}
      {trackingMode === "SIMULATION" && emergencyPopup && (
        <div className="emergency-modal-backdrop">
          <div
            className="emergency-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="emergency-modal-title"
          >
            <div className="emergency-modal-icon">⚠</div>
            <p className="emergency-modal-eyebrow">AUTOMATED COLLISION RESPONSE</p>
            <h2 id="emergency-modal-title">HIGH RISK ENCOUNTER DETECTED</h2>
            <p className="emergency-modal-pair">
              {emergencyPopup.satellite} <span>/</span> {emergencyPopup.debris}
            </p>
            <div className="emergency-modal-details">
              <div>
                <span>PREDICTED SEPARATION</span>
                <strong>{Number(emergencyPopup.closestDistance).toFixed(3)} model units</strong>
              </div>
              <div>
                <span>TIME TO CLOSE APPROACH</span>
                <strong>{emergencyPopup.closestTime} simulation seconds</strong>
              </div>
            </div>
            <p className="emergency-modal-countdown">
              SIMULATED AVOIDANCE MANOEUVRE IN
              <strong>{countdown}</strong>
              SECONDS
            </p>
            <button
              className="emergency-modal-action"
              onClick={() => executeEmergencyManeuver(emergencyPopup)}
            >
              EXECUTE MANOEUVRE NOW
            </button>
            <p className="emergency-modal-note">
              Simulation only — this is not a real spacecraft command or operational burn recommendation.
            </p>
          </div>
        </div>
      )}

      {/* REAL-MODE HIGH SCREENING ALERT TOAST. Dismissing the toast does not silence an active Arduino alarm. */}
      {trackingMode === "REAL" && realAssessmentNotification && (
        <div className="real-collision-toast" role="alert" aria-live="assertive">
          <div className="real-collision-toast-top">
            <span className="real-collision-toast-icon">⚠</span>
            <strong>HIGH SCREENING ALERT</strong>
            <button type="button" aria-label="Dismiss notification" onClick={() => setRealAssessmentNotification(null)}>×</button>
          </div>
          <h3>Potential close approach detected</h3>
          <p>{realAssessmentNotification.satelliteName} / {realAssessmentNotification.debrisName}</p>
          <div className="real-collision-toast-details">
            <span>Predicted separation</span>
            <strong>{Number(realAssessmentNotification.closestDistanceKm).toFixed(3)} km</strong>
            <span>Relative velocity</span>
            <strong>{Number.isFinite(realAssessmentNotification.relativeVelocityKmS) ? realAssessmentNotification.relativeVelocityKmS.toFixed(3) + " km/s" : "Unavailable"}</strong>
          </div>
          <small>Arduino alert remains active until the assessment clears or a new assessment is run.</small>
        </div>
      )}

      {/* FOOTER */}
      <footer className="footer">
        ORBITAL DEFENCE © 2026

        <span>
          SCIENTIFIC SIMULATION • NOT OPERATIONAL SPACE CONTROL
        </span>
      </footer>
    </div>
  );
}

export default App;
