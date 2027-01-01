import React from "react";

export default function RealDebrisMonitor({
  totalCount = 0,
  displayedCount = 0,
  groups = [],
  loading = false,
  errors = [],
}) {
  return (
    <section className="real-debris-monitor">
      <div className="real-debris-heading">
        <div>
          <p className="real-debris-kicker">REAL ORBITAL OBJECT CATALOGUE</p>
          <h3>TRACKED SPACE DEBRIS</h3>
        </div>
        <span className="real-debris-count">
          {loading ? "LOADING DATA" : `${totalCount.toLocaleString()} CATALOGUED`}
        </span>
      </div>

      <div className="real-debris-summary">
        <div>
          <span>CATALOGUED OBJECTS</span>
          <strong>{totalCount.toLocaleString()}</strong>
        </div>
        <div>
          <span>3D OBJECTS DISPLAYED</span>
          <strong>{displayedCount.toLocaleString()}</strong>
        </div>
        <div>
          <span>DATA COLLECTIONS</span>
          <strong>{groups.filter((group) => group.count > 0).length}/${groups.length || 4}</strong>
        </div>
      </div>

      <div className="real-debris-groups">
        {groups.map((group) => (
          <div className="real-debris-group" key={group.key}>
            <span>{group.label}</span>
            <strong>{group.count.toLocaleString()}</strong>
          </div>
        ))}
      </div>

      {loading && <p className="real-debris-note">Retrieving current CelesTrak GP/OMM debris catalogues...</p>}
      {!loading && errors.length > 0 && (
        <div className="real-debris-error">
          {errors.map((error) => <p key={error}>{error}</p>)}
        </div>
      )}

      <p className="real-debris-source">
        SOURCE: CELESTRAK GP/OMM • REFRESH/CACHE INTERVAL: 2 HOURS
      </p>
      <p className="real-debris-note">
        Orbital positions are propagated from published element sets using SGP4. The 3D view displays a balanced sample of up to 100 objects per debris event to preserve performance; catalogue counts include all records returned. This is tracking visualization, not a conjunction warning or collision probability.
      </p>
    </section>
  );
}
