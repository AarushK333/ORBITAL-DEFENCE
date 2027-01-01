import React, { useState } from "react";
import { calculateRealCollisionAssessment } from "./RealCollisionEngine";

function formatTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString();
}

function formatDistance(value) {
  if (!Number.isFinite(value)) return "—";
  if (value < 10) return value.toFixed(3);
  if (value < 1000) return value.toFixed(2);
  return value.toLocaleString(undefined, { maximumFractionDigits: 1 });
}

export default function RealCollisionAssessment({
  satellites = [],
  debris = [],
  loading = false,
  errors = [],
  onAssessmentChange = () => {},
}) {
  const [assessment, setAssessment] = useState(null);
  const [assessmentError, setAssessmentError] = useState("");
  const [running, setRunning] = useState(false);

  const canRun =
    !loading &&
    satellites.length > 0 &&
    debris.length > 0 &&
    !running;

  function runAssessment() {
    if (!canRun) return;

    setRunning(true);
    setAssessmentError("");
    setAssessment(null);
    onAssessmentChange(false);

    // Yield one frame so the button can display its running state before
    // the synchronous SGP4 screening calculation begins.
    requestAnimationFrame(() => {
      try {
        const result = calculateRealCollisionAssessment({
          satellites,
          debris,
          horizonHours: 12,
          stepMinutes: 2,
        });
        setAssessment(result);
        const hasHighScreeningAlert =
          result.closestApproach?.classification?.key === "high";
        onAssessmentChange(hasHighScreeningAlert);
      } catch (error) {
        setAssessmentError(error.message || "Assessment could not be completed.");
        onAssessmentChange(false);
      } finally {
        setRunning(false);
      }
    });
  }

  return (
    <section className="real-collision-board">
      <div className="real-collision-header">
        <div>
          <p className="real-collision-kicker">REAL ORBITAL SAFETY SYSTEM</p>
          <h3>REAL COLLISION ASSESSMENT</h3>
          <p className="real-collision-subtitle">
            SGP4 CLOSE-APPROACH SCREENING • REAL GP/OMM ELEMENTS
          </p>
        </div>
        <span className="real-collision-status">
          {loading ? "LOADING ORBITS" : running ? "SCREENING" : "READY"}
        </span>
      </div>

      <div className="real-collision-controls">
        <div>
          <strong>12-HOUR SCREENING WINDOW</strong>
          <span>2-minute propagation intervals</span>
        </div>
        <button
          type="button"
          className="real-collision-run"
          onClick={runAssessment}
          disabled={!canRun}
        >
          {running ? "ANALYSING ORBITS..." : "RUN COLLISION ASSESSMENT"}
        </button>
      </div>

      {loading && (
        <p className="real-collision-message">
          Waiting for real satellite and debris orbital elements...
        </p>
      )}

      {!loading && (satellites.length === 0 || debris.length === 0) && (
        <p className="real-collision-message">
          Assessment unavailable until both real satellite and debris datasets load.
        </p>
      )}

      {errors.length > 0 && (
        <div className="real-collision-warning">
          Some catalogue data could not be loaded. The assessment uses only
          records that are currently available.
        </div>
      )}

      {assessmentError && (
        <div className="real-collision-warning">{assessmentError}</div>
      )}

      {assessment && (
        <>
          <div className="real-collision-metrics">
            <div>
              <span>OBJECT PAIRS SCREENED</span>
              <strong>{assessment.screenedPairCount.toLocaleString()}</strong>
            </div>
            <div>
              <span>APPROACHES UNDER 25 KM</span>
              <strong>{assessment.closeApproachCount.toLocaleString()}</strong>
            </div>
            <div>
              <span>CLOSEST SEPARATION</span>
              <strong>
                {assessment.closestApproach
                  ? `${formatDistance(assessment.closestApproach.closestDistanceKm)} km`
                  : "—"}
              </strong>
            </div>
            <div>
              <span>SCREENING INTERVAL</span>
              <strong>{assessment.stepMinutes} min</strong>
            </div>
          </div>

          <div className="real-collision-table-wrap">
            <div className="real-collision-table-title">
              <strong>CLOSEST PREDICTED APPROACHES</strong>
              <span>TOP {assessment.reports.length} PAIRS</span>
            </div>

            {assessment.reports.length === 0 ? (
              <p className="real-collision-message">
                No valid satellite/debris pairs could be propagated.
              </p>
            ) : (
              <table className="real-collision-table">
                <thead>
                  <tr>
                    <th>SATELLITE</th>
                    <th>DEBRIS OBJECT</th>
                    <th>MIN SEPARATION</th>
                    <th>TIME OF CLOSEST SAMPLE</th>
                    <th>SCREENING</th>
                  </tr>
                </thead>
                <tbody>
                  {assessment.reports.map((report) => (
                    <tr key={`${report.satelliteNoradId}-${report.debrisNoradId}`}>
                      <td>
                        <strong>{report.satelliteName}</strong>
                        <small>NORAD {report.satelliteNoradId}</small>
                      </td>
                      <td>
                        <strong>{report.debrisName}</strong>
                        <small>{report.debrisGroup} • NORAD {report.debrisNoradId}</small>
                      </td>
                      <td className="real-collision-distance">
                        {formatDistance(report.closestDistanceKm)} km
                      </td>
                      <td>{formatTime(report.closestTime)}</td>
                      <td>
                        <span className={`real-collision-level ${report.classification.key}`}>
                          {report.classification.level}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <p className="real-collision-generated">
            GENERATED: {formatTime(assessment.generatedAt)} • WINDOW ENDS: {formatTime(assessment.windowEnd)}
          </p>
        </>
      )}

      <div className="real-collision-disclaimer">
        <strong>SCIENTIFIC LIMITATION</strong>
        <p>
          This is a preliminary educational close-approach screen, not a
          certified collision warning or probability-of-collision calculation.
          It compares SGP4-propagated ECI positions using the currently loaded
          satellites and a representative debris sample. The 2-minute sampling
          interval can miss a closer unsampled pass. Object covariance,
          uncertainty, size and manoeuvre data are not included. Do not use
          this output for real mission or avoidance decisions.
        </p>
      </div>
    </section>
  );
}
