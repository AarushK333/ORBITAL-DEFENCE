import React, { useEffect, useMemo, useState } from "react";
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

function satelliteLabel(satellite) {
  return satellite.shortName || satellite.name || satellite.omm?.OBJECT_NAME ||
    `NORAD ${satellite.noradId}`;
}

export default function RealCollisionAssessment({
  satellites = [],
  debris = [],
  loading = false,
  errors = [],
  selectedSatelliteId = "",
  onSatelliteSelect = () => {},
  onAssessmentChange = () => {},
}) {
  const [assessment, setAssessment] = useState(null);
  const [assessmentError, setAssessmentError] = useState("");
  const [running, setRunning] = useState(false);

  const selectedSatellite = useMemo(
    () => satellites.find((item) => String(item.noradId) === String(selectedSatelliteId)) || satellites[0] || null,
    [satellites, selectedSatelliteId]
  );

  useEffect(() => {
    if (satellites.length && selectedSatellite &&
      String(selectedSatellite.noradId) !== String(selectedSatelliteId)) {
      onSatelliteSelect(String(selectedSatellite.noradId));
    }
  }, [satellites, selectedSatellite, selectedSatelliteId, onSatelliteSelect]);

  // Clear stale results and active hardware alerts when a different satellite is selected.
  useEffect(() => {
    setAssessment(null);
    setAssessmentError("");
    onAssessmentChange(null);
  }, [selectedSatelliteId]);

  function handleSatelliteChange(event) {
    onSatelliteSelect(event.target.value);
    setAssessment(null);
    setAssessmentError("");
    onAssessmentChange(null);
  }

  const canRun = !loading && Boolean(selectedSatellite) && debris.length > 0 && !running;

  function runAssessment() {
    if (!canRun || !selectedSatellite) return;

    setRunning(true);
    setAssessmentError("");
    setAssessment(null);
    onAssessmentChange(null);

    requestAnimationFrame(() => {
      try {
        const result = calculateRealCollisionAssessment({
          satellites: [selectedSatellite],
          debris,
          horizonHours: 12,
          stepMinutes: 2,
        });
        setAssessment(result);
        const highReport = result.reports.find((report) => report.classification.key === "high");
        onAssessmentChange(highReport || null);
      } catch (error) {
        setAssessmentError(error.message || "Assessment could not be completed.");
        onAssessmentChange(null);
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
          <h3>SATELLITE COLLISION CENTRE</h3>
          <p className="real-collision-subtitle">
            SELECT ONE SATELLITE • SCREEN ITS APPROACHES TO TRACKED DEBRIS
          </p>
        </div>
        <span className="real-collision-status">
          {loading ? "LOADING ORBITS" : running ? "SCREENING" : "READY"}
        </span>
      </div>

      <div className="real-collision-controls real-collision-compact-controls">
        <label className="real-collision-select-wrap">
          <strong>SELECT SATELLITE</strong>
          <select
            value={selectedSatellite ? String(selectedSatellite.noradId) : ""}
            onChange={handleSatelliteChange}
            disabled={loading || satellites.length === 0 || running}
          >
            {satellites.map((satellite) => (
              <option key={satellite.noradId} value={String(satellite.noradId)}>
                {satelliteLabel(satellite)} — NORAD {satellite.noradId}
              </option>
            ))}
          </select>
          <span>{selectedSatellite ? `NORAD ${selectedSatellite.noradId} · 12-hour prediction window` : "Waiting for satellite data"}</span>
        </label>
        <button type="button" className="real-collision-run" onClick={runAssessment} disabled={!canRun}>
          {running ? "ANALYSING..." : "RUN ASSESSMENT"}
        </button>
      </div>

      {loading && <p className="real-collision-message">Waiting for real satellite and debris orbital elements...</p>}
      {!loading && (!selectedSatellite || debris.length === 0) && (
        <p className="real-collision-message">Assessment unavailable until a satellite and debris dataset are loaded.</p>
      )}
      {errors.length > 0 && (
        <div className="real-collision-warning">Some catalogue data could not be loaded. Only currently available records can be screened.</div>
      )}
      {assessmentError && <div className="real-collision-warning">{assessmentError}</div>}

      {assessment && (
        <div className="real-collision-results">
          <div className="real-collision-results-heading">
            <div>
              <span>ASSESSMENT RESULTS FOR</span>
              <strong>{satelliteLabel(selectedSatellite)} · NORAD {selectedSatellite?.noradId}</strong>
            </div>
            <span className="real-collision-result-count">{assessment.screenedPairCount.toLocaleString()} PAIRS</span>
          </div>

          <div className="real-collision-metrics">
            <div><span>CLOSEST SEPARATION</span><strong>{assessment.closestApproach ? `${formatDistance(assessment.closestApproach.closestDistanceKm)} km` : "—"}</strong></div>
            <div><span>RELATIVE VELOCITY</span><strong>{assessment.closestApproach?.relativeVelocityKmS == null ? "—" : `${assessment.closestApproach.relativeVelocityKmS.toFixed(3)} km/s`}</strong></div>
            <div><span>CLOSEST APPROACH TIME</span><strong>{assessment.closestApproach ? formatTime(assessment.closestApproach.closestTime) : "—"}</strong></div>
            <div><span>UNDER 25 KM</span><strong>{assessment.closeApproachCount.toLocaleString()}</strong></div>
          </div>

          {assessment.reports.length === 0 ? (
            <p className="real-collision-message">No valid satellite/debris pairs could be propagated.</p>
          ) : (
            <div className="real-collision-result-list">
              <div className="real-collision-result-list-heading">
                <strong>CLOSEST DEBRIS APPROACHES</strong>
                <span>TOP {assessment.reports.length}</span>
              </div>
              {assessment.reports.map((report) => (
                <div className="real-collision-result-row" key={`${report.satelliteNoradId}-${report.debrisNoradId}`}>
                  <div className="real-collision-result-object">
                    <strong>{report.debrisName}</strong>
                    <span>{report.debrisGroup} · NORAD {report.debrisNoradId}</span>
                  </div>
                  <div className="real-collision-result-distance">
                    <strong>{formatDistance(report.closestDistanceKm)} km</strong>
                    <span>{report.relativeVelocityKmS == null ? "Relative speed unavailable" : `${report.relativeVelocityKmS.toFixed(3)} km/s relative speed`}</span>
                  </div>
                  <span className={`real-collision-level ${report.classification.key}`}>{report.classification.level}</span>
                </div>
              ))}
            </div>
          )}

          <p className="real-collision-generated">
            GENERATED: {formatTime(assessment.generatedAt)} · COARSE STEP: {assessment.stepMinutes} MIN · LOCAL REFINEMENT: {assessment.refinementStepSeconds} SEC
          </p>
        </div>
      )}

      <div className="real-collision-disclaimer">
        <strong>EDUCATIONAL SCREENING ONLY</strong>
        <p>
          SGP4-propagated GP/OMM positions are screened against the currently loaded representative debris sample.
          A 2-minute coarse scan is locally refined at 10-second intervals around each sampled minimum.
          This is not a certified collision warning or probability calculation: covariance, object size and orbital
          uncertainty are not included. Do not use these estimates for real mission or avoidance decisions.
        </p>
      </div>
    </section>
  );
}
