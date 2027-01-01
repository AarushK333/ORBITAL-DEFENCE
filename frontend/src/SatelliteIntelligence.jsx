import { useState } from "react";

function formatNumber(value, digits = 2) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(digits) : "—";
}

function formatAge(timestamp) {
  if (!timestamp) return "Unknown";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Just updated";
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} hr ${minutes % 60} min ago`;
}

function getOrbitAnalytics(satellite) {
  const meanMotion = Number(satellite?.meanMotion);
  const eccentricity = Number(satellite?.eccentricity);

  if (!(meanMotion > 0) || !Number.isFinite(eccentricity)) {
    return null;
  }

  const earthMu = 398600.4418;
  const earthRadius = 6371;
  const meanMotionRadians = meanMotion * (2 * Math.PI / 86400);
  const semiMajorAxis = Math.cbrt(earthMu / (meanMotionRadians ** 2));

  return {
    periodMinutes: 1440 / meanMotion,
    perigeeKm: semiMajorAxis * (1 - eccentricity) - earthRadius,
    apogeeKm: semiMajorAxis * (1 + eccentricity) - earthRadius,
  };
}

export default function SatelliteIntelligence({
  satellites = [],
  positions = {},
  loading,
  errors = [],
  selectedId,
  onSelect,
}) {
  const [compareId, setCompareId] = useState("20580");
  const selected = satellites.find(
    (satellite) => String(satellite.noradId) === String(selectedId)
  ) || satellites[0];
  const position = selected ? positions[String(selected.noradId)] : null;
  const comparison = satellites.find(
    (satellite) => String(satellite.noradId) === String(compareId) &&
      String(satellite.noradId) !== String(selected?.noradId)
  ) || satellites.find(
    (satellite) => String(satellite.noradId) !== String(selected?.noradId)
  );
  const comparisonPosition = comparison
    ? positions[String(comparison.noradId)]
    : null;
  const selectedOrbit = getOrbitAnalytics(selected);
  const comparisonOrbit = getOrbitAnalytics(comparison);

  return (
    <section className="satellite-intelligence">
      <div className="satintel-heading">
        <div>
          <p className="satintel-kicker">REAL OBJECT CATALOGUE</p>
          <h3>SATELLITE INTELLIGENCE CENTRE</h3>
          <p>Public orbital elements propagated locally using SGP4.</p>
        </div>
        <span className="satintel-count">
          {satellites.length} OBJECT{satellites.length === 1 ? "" : "S"}
        </span>
      </div>

      {loading && satellites.length === 0 && (
        <p className="satintel-message">Retrieving CelesTrak orbital elements...</p>
      )}

      {errors.length > 0 && (
        <div className="satintel-warning">
          Some catalogue records could not be refreshed: {errors.join(" · ")}
        </div>
      )}

      {satellites.length === 0 && !loading && (
        <p className="satintel-message">
          No real satellite records are currently available. Check the connection and retry.
        </p>
      )}

      {satellites.length > 0 && (
        <>
          <div className="satintel-list">
            {satellites.map((satellite) => {
              const active =
                String(satellite.noradId) === String(selected?.noradId);
              const currentPosition = positions[String(satellite.noradId)];

              return (
                <button
                  type="button"
                  key={satellite.noradId}
                  className={`satintel-card ${active ? "active" : ""}`}
                  onClick={() => onSelect?.(String(satellite.noradId))}
                >
                  <span className="satintel-card-top">
                    <strong>{satellite.shortName}</strong>
                    <span className="satintel-real-tag">REAL</span>
                  </span>
                  <span className="satintel-card-name">{satellite.name}</span>
                  <span className="satintel-card-meta">
                    NORAD {satellite.noradId} · {satellite.category}
                  </span>
                  <span className="satintel-card-position">
                    {currentPosition
                      ? `${formatNumber(currentPosition.altitude, 0)} km altitude`
                      : "Calculating position..."}
                  </span>
                </button>
              );
            })}
          </div>

          {selected && (
            <>
              <div className="satintel-profile">
                <div className="satintel-profile-title">
                  <div>
                    <span>SELECTED REAL SATELLITE</span>
                    <h4>{selected.name}</h4>
                  </div>
                  <span className="satintel-norad">NORAD {selected.noradId}</span>
                </div>

                <p className="satintel-mission">{selected.mission}</p>

                <div className="satintel-metrics">
                  <div><span>ALTITUDE</span><strong>{position ? `${formatNumber(position.altitude)} km` : "—"}</strong></div>
                  <div><span>VELOCITY</span><strong>{position ? `${formatNumber(position.velocity, 3)} km/s` : "—"}</strong></div>
                  <div><span>LATITUDE</span><strong>{position ? `${formatNumber(position.latitude, 3)}°` : "—"}</strong></div>
                  <div><span>LONGITUDE</span><strong>{position ? `${formatNumber(position.longitude, 3)}°` : "—"}</strong></div>
                  <div><span>INCLINATION</span><strong>{formatNumber(selected.inclination)}°</strong></div>
                  <div><span>ECCENTRICITY</span><strong>{formatNumber(selected.eccentricity, 5)}</strong></div>
                </div>

                {selectedOrbit && (
                  <div className="satintel-orbit-analytics">
                    <span>ORBITAL ANALYTICS</span>
                    <div>
                      <p>Period <strong>{formatNumber(selectedOrbit.periodMinutes, 1)} min</strong></p>
                      <p>Perigee altitude <strong>{formatNumber(selectedOrbit.perigeeKm, 1)} km</strong></p>
                      <p>Apogee altitude <strong>{formatNumber(selectedOrbit.apogeeKm, 1)} km</strong></p>
                    </div>
                  </div>
                )}

                <div className="satintel-source">
                  <span>DATA: {selected.source}</span>
                  <span>{selected.status}</span>
                  <span>ELEMENT EPOCH: {selected.epoch || "Unknown"}</span>
                  <span>RETRIEVED: {formatAge(selected.fetchedAt)}</span>
                </div>

                <p className="satintel-disclaimer">
                  Position and orbit analytics are estimates propagated from the latest available GP/OMM orbital elements,
                  not live onboard telemetry. Perigee/apogee values are derived from the element set.
                </p>
              </div>

              {satellites.length > 1 && (
                <div className="satintel-comparison">
                  <div className="satintel-compare-heading">
                    <div>
                      <span>ORBITAL COMPARISON</span>
                      <h4>Compare tracked objects</h4>
                    </div>
                    <select
                      value={comparison?.noradId ?? ""}
                      onChange={(event) => setCompareId(event.target.value)}
                      aria-label="Choose a satellite to compare"
                    >
                      {satellites
                        .filter((satellite) => String(satellite.noradId) !== String(selected.noradId))
                        .map((satellite) => (
                          <option key={satellite.noradId} value={satellite.noradId}>
                            {satellite.shortName}
                          </option>
                        ))}
                    </select>
                  </div>

                  {comparison && (
                    <div className="satintel-compare-grid">
                      <div className="satintel-compare-object">
                        <strong>{selected.shortName}</strong>
                        <span>{selected.name}</span>
                      </div>
                      <div className="satintel-compare-object">
                        <strong>{comparison.shortName}</strong>
                        <span>{comparison.name}</span>
                      </div>
                      <div><span>Altitude</span><strong>{position ? `${formatNumber(position.altitude)} km` : "—"}</strong><strong>{comparisonPosition ? `${formatNumber(comparisonPosition.altitude)} km` : "—"}</strong></div>
                      <div><span>Velocity</span><strong>{position ? `${formatNumber(position.velocity, 3)} km/s` : "—"}</strong><strong>{comparisonPosition ? `${formatNumber(comparisonPosition.velocity, 3)} km/s` : "—"}</strong></div>
                      <div><span>Inclination</span><strong>{formatNumber(selected.inclination)}°</strong><strong>{formatNumber(comparison.inclination)}°</strong></div>
                      <div><span>Orbital period</span><strong>{selectedOrbit ? `${formatNumber(selectedOrbit.periodMinutes, 1)} min` : "—"}</strong><strong>{comparisonOrbit ? `${formatNumber(comparisonOrbit.periodMinutes, 1)} min` : "—"}</strong></div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
