import { useState } from "react";

export default function AvoidanceSimulation({
  setActiveManeuver,
  onResetManeuver,
}) {
  const [selectedSatellite, setSelectedSatellite] =
    useState("ORBIT-01");

  const [maneuverApplied, setManeuverApplied] =
    useState(false);
const [maneuverResult, setManeuverResult] = useState(null);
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
        }}
      >
        <option value="ORBIT-01">ORBIT-01</option>
        <option value="ORBIT-02">ORBIT-02</option>
        <option value="ORBIT-03">ORBIT-03</option>
      </select>

      <button
        onClick={simulateManeuver}
      >
        SIMULATE AVOIDANCE MANOEUVRE
      </button>
      <button onClick={resetManeuver}>
  RESET MANOEUVRE
</button>

      <p>
        Selected Satellite: {selectedSatellite}
      </p>

      <p>
        Manoeuvre Status:{" "}
        {maneuverApplied ? "SIMULATION APPLIED" : "STANDBY"}
      </p>
      {maneuverResult && (
  <div className="maneuver-results">
    <h4>MANOEUVRE ANALYSIS RESULTS</h4>

    <p>
      Separation Before: {maneuverResult.before} model units
    </p>

    <p>
      Separation After: {maneuverResult.after} model units
    </p>

    <p>
      Separation Improvement:{" "}
      {(maneuverResult.after - maneuverResult.before).toFixed(2)} model units
    </p>

    <h4>AVOIDANCE STATUS: SIMULATION COMPLETE</h4>
  </div>
)}
    </div>
  );
}