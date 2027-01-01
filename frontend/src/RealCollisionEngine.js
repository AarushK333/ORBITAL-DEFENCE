import { json2satrec, propagate } from "satellite.js";

const DEFAULT_HORIZON_HOURS = 12;
const DEFAULT_STEP_MINUTES = 2;
const REFINEMENT_STEP_SECONDS = 10;
const MAX_RESULTS = 8;

// These are educational screening bands, not operational collision thresholds.
function classifySeparation(distanceKm) {
  if (distanceKm < 1) {
    return { level: "HIGH SCREENING ALERT", key: "high", explanation: "Predicted separation below 1 km in this screening model." };
  }
  if (distanceKm < 5) {
    return { level: "ELEVATED", key: "elevated", explanation: "Predicted separation below 5 km in this screening model." };
  }
  if (distanceKm < 25) {
    return { level: "WATCH", key: "watch", explanation: "Predicted separation below 25 km in this screening model." };
  }
  return { level: "DISTANT", key: "distant", explanation: "No close approach inside the 25 km screening band." };
}

function prepareObject(record, kind) {
  if (!record?.omm) return null;
  try {
    return { kind, record, satrec: json2satrec(record.omm), positions: null, valid: null };
  } catch {
    return null;
  }
}

function propagateSeries(object, startMs, stepMs, sampleCount) {
  const positions = new Float64Array(sampleCount * 3);
  const valid = new Uint8Array(sampleCount);
  const date = new Date(startMs);

  for (let index = 0; index < sampleCount; index += 1) {
    date.setTime(startMs + index * stepMs);
    try {
      const state = propagate(object.satrec, date);
      const p = state?.position;
      if (p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z)) {
        const offset = index * 3;
        positions[offset] = p.x;
        positions[offset + 1] = p.y;
        positions[offset + 2] = p.z;
        valid[index] = 1;
      }
    } catch {
      // Skip failed propagation samples.
    }
  }
  object.positions = positions;
  object.valid = valid;
}

function getStateAt(object, timeMs) {
  try {
    const state = propagate(object.satrec, new Date(timeMs));
    const p = state?.position;
    const v = state?.velocity;
    if (
      !p || !v ||
      ![p.x, p.y, p.z, v.x, v.y, v.z].every(Number.isFinite)
    ) return null;
    return { position: p, velocity: v };
  } catch {
    return null;
  }
}

function refineClosestApproach(satellite, debris, coarseTimeMs, startMs, endMs, coarseStepMs) {
  const halfWindow = coarseStepMs;
  const refineStart = Math.max(startMs, coarseTimeMs - halfWindow);
  const refineEnd = Math.min(endMs, coarseTimeMs + halfWindow);
  const fineStepMs = REFINEMENT_STEP_SECONDS * 1000;
  let best = null;

  // Re-sample only around each pair's coarse minimum, rather than increasing
  // the cost of the full catalogue-wide propagation grid.
  for (let timeMs = refineStart; timeMs <= refineEnd; timeMs += fineStepMs) {
    const satState = getStateAt(satellite, timeMs);
    const debrisState = getStateAt(debris, timeMs);
    if (!satState || !debrisState) continue;

    const dx = satState.position.x - debrisState.position.x;
    const dy = satState.position.y - debrisState.position.y;
    const dz = satState.position.z - debrisState.position.z;
    const distanceKm = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (!best || distanceKm < best.distanceKm) {
      const dvx = satState.velocity.x - debrisState.velocity.x;
      const dvy = satState.velocity.y - debrisState.velocity.y;
      const dvz = satState.velocity.z - debrisState.velocity.z;
      best = {
        distanceKm,
        timeMs,
        relativeVelocityKmS: Math.sqrt(dvx * dvx + dvy * dvy + dvz * dvz),
      };
    }
  }
  return best;
}

export function calculateRealCollisionAssessment({
  satellites = [],
  debris = [],
  startDate = new Date(),
  horizonHours = DEFAULT_HORIZON_HOURS,
  stepMinutes = DEFAULT_STEP_MINUTES,
} = {}) {
  if (!Array.isArray(satellites) || satellites.length === 0) {
    throw new Error("Select a real satellite with valid orbital elements.");
  }
  if (!Array.isArray(debris) || debris.length === 0) {
    throw new Error("No real debris orbital elements are available for screening.");
  }

  const startMs = startDate.getTime();
  const stepMs = stepMinutes * 60 * 1000;
  const sampleCount = Math.floor((horizonHours * 60) / stepMinutes) + 1;
  const endMs = startMs + (sampleCount - 1) * stepMs;

  const preparedSatellites = satellites.map((record) => prepareObject(record, "SATELLITE")).filter(Boolean);
  const preparedDebris = debris.map((record) => prepareObject(record, "DEBRIS")).filter(Boolean);

  if (!preparedSatellites.length || !preparedDebris.length) {
    throw new Error("Could not initialise valid SGP4 records for both object groups.");
  }

  preparedSatellites.forEach((object) => propagateSeries(object, startMs, stepMs, sampleCount));
  preparedDebris.forEach((object) => propagateSeries(object, startMs, stepMs, sampleCount));

  const reports = [];
  preparedSatellites.forEach((satellite) => {
    preparedDebris.forEach((debrisObject) => {
      let closestDistanceSquared = Infinity;
      let closestIndex = -1;

      for (let index = 0; index < sampleCount; index += 1) {
        if (!satellite.valid[index] || !debrisObject.valid[index]) continue;
        const offset = index * 3;
        const dx = satellite.positions[offset] - debrisObject.positions[offset];
        const dy = satellite.positions[offset + 1] - debrisObject.positions[offset + 1];
        const dz = satellite.positions[offset + 2] - debrisObject.positions[offset + 2];
        const distanceSquared = dx * dx + dy * dy + dz * dz;
        if (distanceSquared < closestDistanceSquared) {
          closestDistanceSquared = distanceSquared;
          closestIndex = index;
        }
      }

      if (closestIndex < 0) return;

      const coarseTimeMs = startMs + closestIndex * stepMs;
      const refined = refineClosestApproach(
        satellite, debrisObject, coarseTimeMs, startMs, endMs, stepMs
      );
      const closestDistanceKm = refined?.distanceKm ?? Math.sqrt(closestDistanceSquared);
      const closestTimeMs = refined?.timeMs ?? coarseTimeMs;
      const relativeVelocityKmS = refined?.relativeVelocityKmS ?? null;

      reports.push({
        satelliteName: satellite.record.shortName || satellite.record.name ||
          satellite.record.omm.OBJECT_NAME || `NORAD ${satellite.record.noradId}`,
        satelliteNoradId: satellite.record.noradId,
        debrisName: debrisObject.record.name || debrisObject.record.omm.OBJECT_NAME ||
          `NORAD ${debrisObject.record.noradId}`,
        debrisNoradId: debrisObject.record.noradId,
        debrisGroup: debrisObject.record.groupLabel || "CATALOGUED DEBRIS",
        closestDistanceKm,
        closestTime: new Date(closestTimeMs).toISOString(),
        relativeVelocityKmS,
        classification: classifySeparation(closestDistanceKm),
        refinementStepSeconds: REFINEMENT_STEP_SECONDS,
      });
    });
  });

  reports.sort((a, b) => a.closestDistanceKm - b.closestDistanceKm);
  const closeApproaches = reports.filter((report) => report.closestDistanceKm < 25);

  return {
    generatedAt: new Date().toISOString(),
    windowStart: new Date(startMs).toISOString(),
    windowEnd: new Date(endMs).toISOString(),
    horizonHours,
    stepMinutes,
    refinementStepSeconds: REFINEMENT_STEP_SECONDS,
    sampleCount,
    satelliteCount: preparedSatellites.length,
    debrisCount: preparedDebris.length,
    screenedPairCount: reports.length,
    closeApproachCount: closeApproaches.length,
    closestApproach: reports[0] || null,
    reports: reports.slice(0, MAX_RESULTS),
    screeningBandKm: 25,
    method: "SGP4 ECI position screening with a coarse grid and local 10-second refinement around each sampled minimum.",
    limitations: [
      "Only the selected satellite and the currently loaded representative debris sample are screened.",
      "Local refinement is performed around the coarse sampled minimum; this is still an estimate.",
      "No covariance, object-size, attitude, manoeuvre, or probability-of-collision calculation is included.",
      "This is an educational screening estimate, not an operational conjunction assessment."
    ]
  };
}
