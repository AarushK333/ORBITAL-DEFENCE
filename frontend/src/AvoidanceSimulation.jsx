import { useEffect, useState } from "react";

export default function AvoidanceSimulation({
  setActiveManeuver,
  activeManeuver,
  onResetManeuver,
}) {
  const [selectedSatellite, setSelectedSatellite] = useState("ORBIT-01");
  const [maneuverApplied, setManeuverApplied] = useState(false);
  const [maneuverResult, setManeuverResult] = useState(null);

  useEffect(() => {
    if (!activeManeuver) {
      setManeuverApplied(false);
      setManeuverResult(null);
      return;
    }

    if (activeManeuver.source === "EMERGENCY") {
      setSelectedSatellite(activeManeuver.satellite);
      setManeuverApplied(true);
      setManeuverResult({
        before: activeManeuver.separationBefore,
        after: activeManeuver.separationAfter,
        adjustment: activeManeuver.radialAdjustment,
        debris: activeManeuver.debris,
        improvement: activeManeuver.improvement,
      });
    }
  }, [activeManeuver]);

  const simulateManeuver = () => {
    const separationData = {
      "ORBIT-01": { before: 0.08, after: 0.45 },
      "ORBIT-02": { before: 0.15, after: 0.52 },
      "ORBIT-03": { before: 0.11, after: 0.48 },
    };

    const result = separationData[selectedSatellite];

    setManeuverResult(result);
    setManeuverApplied(true);
    setActiveManeuver({
      satellite: selectedSatellite,
      separationBefore: result.before,
      separationAfter: result.after,
      radialAdjustment: 0.15,
      source: "MANUAL",
    });
  };

  const resetManeuver = () => {
    setManeuverApplied(false);
    setManeuverResult(null);
    setActiveManeuver(null);

    if (onResetManeuver) {
      onResetManeuver();
    }
  };

  return (
    <div className="info-panel avoidance-panel">
      <h3>COLLISION AVOIDANCE SIMULATION</h3>
      <p>SIMULATED ORBITAL MANOEUVRE SYSTEM</p>

      <label>Select Satellite</label>
      <select
        value={selectedSatellite}
        onChange={(event) => {
          setSelectedSatellite(event.target.value);
          setManeuverApplied(false);
          setManeuverResult(null);
          setActiveManeuver(null);
        }}
      >
        <option value="ORBIT-01">ORBIT-01</option>
        <option value="ORBIT-02">ORBIT-02</option>
        <option value="ORBIT-03">ORBIT-03</option>
      </select>

      <button onClick={simulateManeuver}>
        SIMULATE AVOIDANCE MANOEUVRE
      </button>
      <button onClick={resetManeuver}>
        RESET MANOEUVRE
      </button>

      <p>Selected Satellite: {selectedSatellite}</p>
      <p>
        Manoeuvre Status:{" "}
        {maneuverApplied ? "SIMULATION APPLIED" : "STANDBY"}
      </p>

      {maneuverResult && (
        <div className="maneuver-results">
          <h4>MANOEUVRE ANALYSIS RESULTS</h4>
          <p>
            Separation Before: {Number(maneuverResult.before).toFixed(4)} model units
          </p>
          <p>
            Separation After: {Number(maneuverResult.after).toFixed(4)} model units
          </p>
          {maneuverResult.adjustment !== undefined && (
            <p>
              Selected Radial Adjustment: {Number(maneuverResult.adjustment).toFixed(2)} model units
            </p>
          )}
          {maneuverResult.debris && (
            <p>Target Debris: {maneuverResult.debris}</p>
          )}
          <p>
            Separation Improvement:{" "}
            {(maneuverResult.improvement ??
              (maneuverResult.after - maneuverResult.before)).toFixed(4)} model units
          </p>
          <h4>AVOIDANCE STATUS: SIMULATION COMPLETE</h4>
        </div>
      )}

      <p className="simulation-note">
        Results are simplified simulation estimates. Radial adjustment is a model parameter, not a real-world orbital burn recommendation.
      </p>
    </div>
  );
}
