import { useEffect, useMemo, useState } from "react";
import { predictClosestApproach } from "./CollisionEngine";
import { analyzeCollisionRisk } from "./RiskAnalysis";

// SIMULATED SATELLITE ORBITAL PARAMETERS
export const SATELLITES = [
  {
    name: "ORBIT-01",
    radius: 2.55,
    inclination: 0.25,
    ascendingNode: 0,
    speed: 0.38,
    phase: 0,
  },
  {
    name: "ORBIT-02",
    radius: 2.95,
    inclination: 0.85,
    ascendingNode: 1.1,
    speed: 0.25,
    phase: 2,
  },
  {
    name: "ORBIT-03",
    radius: 3.35,
    inclination: 1.25,
    ascendingNode: 2,
    speed: 0.18,
    phase: 4,
  },
];

// SIMULATED DEBRIS ORBITAL PARAMETERS
export const DEBRIS_OBJECTS = [
  { name: "DEBRIS-01", radius: 2.35, speed: 0.48, phase: 0.5, inclination: 0.4, ascendingNode: 0.24 },
  { name: "DEBRIS-02", radius: 2.7, speed: -0.35, phase: 2, inclination: 0.9, ascendingNode: 0.54 },
  { name: "DEBRIS-03", radius: 3.05, speed: 0.28, phase: 4, inclination: 1.2, ascendingNode: 0.72 },
  { name: "DEBRIS-04", radius: 3.4, speed: -0.22, phase: 1.5, inclination: 0.65, ascendingNode: 0.39 },
  { name: "DEBRIS-05", radius: 2.85, speed: 0.4, phase: 5, inclination: 1.5, ascendingNode: 0.9 },
  { name: "DEBRIS-06", radius: 3.6, speed: 0.18, phase: 3, inclination: 0.3, ascendingNode: 0.18 },
];

function getThreatKey(event) {
  return event.isSpawnedHighRisk
    ? `manual:${event.manualEventId}:${event.satellite}:${event.debris}`
    : `natural:${event.satellite}:${event.debris}`;
}

export default function CollisionAnalysis({
  activeManeuver,
  onRiskChange,
  spawnedHighRisk = false,
  manualEventId = 0,
  dismissedThreatKeys = [],
}) {
  const [elapsedTime, setElapsedTime] = useState(0);

  // SIMULATION CLOCK
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedTime((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // COLLISION ANALYSIS
  const {
    analyzedResults,
    highRiskCount,
    moderateRiskCount,
    lowRiskCount,
    highRiskSatellites,
    highRiskEvents,
  } = useMemo(() => {
    const results = [];

    SATELLITES.forEach((satellite) => {
      const adjustedSatellite =
        activeManeuver?.satellite === satellite.name
          ? {
              ...satellite,
              radius:
                satellite.radius +
                (activeManeuver.radialAdjustment ?? 0.15),
            }
          : satellite;

      DEBRIS_OBJECTS.forEach((debris) => {
        const prediction = predictClosestApproach(
          adjustedSatellite,
          debris,
          elapsedTime
        );

        results.push({
          satellite: satellite.name,
          debris: debris.name,
          ...prediction,
        });
      });
    });

    // ANALYZE NORMAL COLLISION PREDICTIONS
    const analyzed = results.map((result) => ({
      ...result,
      ...analyzeCollisionRisk(result),
      isSpawnedHighRisk: false,
    }));

    // ADD MANUALLY SPAWNED HIGH-RISK EVENT
    if (spawnedHighRisk) {
      analyzed.push({
        satellite: "ORBIT-01",
        debris: "DEBRIS-02",
        closestDistance: 0.08,
        closestTime: elapsedTime + 5,
        riskLevel: "HIGH",
        riskScore: 96,
        explanation:
          "A manually generated emergency scenario has created a simulated close approach between ORBIT-01 and DEBRIS-02.",
        recommendation:
          "Initiate collision avoidance analysis and evaluate a simulated orbital manoeuvre.",
        isSpawnedHighRisk: true,
        manualEventId,
      });
    }

    // REMOVE ENCOUNTERS THAT THE USER HAS DISMISSED
    const visibleResults = analyzed.filter(
      (item) => !dismissedThreatKeys.includes(getThreatKey(item))
    );

    // SORT CLOSEST APPROACHES FIRST
    visibleResults.sort(
      (a, b) => a.closestDistance - b.closestDistance
    );

    // COUNT RISK CATEGORIES AFTER DISMISSALS
    const detectedHigh = visibleResults.filter(
      (item) => item.riskLevel === "HIGH"
    );

    const moderateCount = visibleResults.filter(
      (item) => item.riskLevel === "MODERATE"
    ).length;

    const lowCount = visibleResults.filter(
      (item) => item.riskLevel === "LOW"
    ).length;

    // IDENTIFY SATELLITES WITH HIGH RISK
    const satSet = new Set(
      detectedHigh.map((item) => item.satellite)
    );

    if (
      spawnedHighRisk &&
      !dismissedThreatKeys.includes(
        `manual:${manualEventId}:ORBIT-01:DEBRIS-02`
      )
    ) {
      satSet.add("SIMULATED-SPAWN");
    }

    const events = detectedHigh.map((item) => ({
      ...item,
      elapsedTime,
      manualEventId: item.isSpawnedHighRisk
        ? manualEventId
        : undefined,
    }));

    return {
      analyzedResults: visibleResults,
      highRiskCount: detectedHigh.length,
      moderateRiskCount: moderateCount,
      lowRiskCount: lowCount,
      highRiskSatellites: Array.from(satSet),
      highRiskEvents: events,
    };
  }, [
    activeManeuver,
    elapsedTime,
    spawnedHighRisk,
    manualEventId,
    dismissedThreatKeys,
  ]);

  // SEND RISK INFORMATION TO APP.JSX
  useEffect(() => {
    if (!onRiskChange) return;

    onRiskChange({
      hasHighRisk: highRiskCount > 0,
      highRiskCount,
      highRiskSatellites,
      highRiskEvents,
    });
  }, [
    highRiskCount,
    highRiskSatellites,
    highRiskEvents,
    onRiskChange,
  ]);

  return (
    <div className="info-panel collision-panel">
      <h3>COLLISION RISK ASSESSMENT</h3>
      <p>SIMULATED CLOSE APPROACH ANALYSIS</p>

      {/* RISK SUMMARY */}
      <div className="risk-summary">
        <div className="risk-summary-item">
          <h4>{highRiskCount}</h4>
          <p>HIGH RISK</p>
        </div>

        <div className="risk-summary-item">
          <h4>{moderateRiskCount}</h4>
          <p>MODERATE RISK</p>
        </div>

        <div className="risk-summary-item">
          <h4>{lowRiskCount}</h4>
          <p>LOW RISK</p>
        </div>
      </div>

      {/* COLLISION RESULTS */}
      {analyzedResults.slice(0, 5).map((result) => (
        <div
          className="collision-result"
          key={getThreatKey(result)}
        >
          <h4>
            {result.satellite} / {result.debris}
          </h4>

          <p>
            Closest Separation: {result.closestDistance.toFixed(3)} model units
          </p>

          <p>
            Predicted Time: {result.closestTime} simulation seconds
          </p>

          <strong className={`risk-${result.riskLevel.toLowerCase()}`}>
            {result.riskLevel} RISK
          </strong>

          <div className="ai-risk-details">
            <h4>MODEL RISK ANALYSIS</h4>

            <p>Model Risk Index: {result.riskScore}/100</p>
            <p className="simulation-note">Heuristic score, not a collision probability.</p>

            <div className="risk-score-track">
              <div
                className={`risk-score-fill risk-${result.riskLevel.toLowerCase()}`}
                style={{
                  width: `${result.riskScore}%`,
                }}
              />
            </div>

            <p>Analysis: {result.explanation}</p>
            <p>Recommendation: {result.recommendation}</p>
          </div>
        </div>
      ))}

      <p className="simulation-note">
        All results are simplified simulation estimates, not operational collision warnings.
      </p>
    </div>
  );
}
