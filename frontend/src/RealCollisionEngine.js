import { json2satrec, propagate } from "satellite.js";

const DEFAULT_HORIZON_HOURS = 12;
const DEFAULT_STEP_MINUTES = 2;
const MAX_RESULTS = 12;

// Screening bands only. They are not operational collision-risk thresholds.
function classifySeparation(distanceKm) {
  if (distanceKm < 1) {
    return {
      level: "HIGH SCREENING ALERT",
      key: "high",
      explanation: "Predicted separation below 1 km in this screening model.",
    };
  }
  if (distanceKm < 5) {
    return {
      level: "ELEVATED",
      key: "elevated",
      explanation: "Predicted separation below 5 km in this screening model.",
    };
  }
  if (distanceKm < 25) {
    return {
      level: "WATCH",
      key: "watch",
      explanation: "Predicted separation below 25 km in this screening model.",
    };
  }
  return {
    level: "DISTANT",
    key: "distant",
    explanation: "No close approach inside the 25 km screening band.",
  };
}

function prepareObject(record, kind) {
  if (!record?.omm) return null;

  try {
    return {
      kind,
      record,
      satrec: json2satrec(record.omm),
      positions: null,
    };
  } catch (error) {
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
      const position = state?.position;

      if (
        position &&
        Number.isFinite(position.x) &&
        Number.isFinite(position.y) &&
        Number.isFinite(position.z)
      ) {
        const offset = index * 3;
        positions[offset] = position.x;
        positions[offset + 1] = position.y;
        positions[offset + 2] = position.z;
        valid[index] = 1;
      }
    } catch (error) {
      // A failed propagation sample is skipped, not treated as zero position.
    }
  }

  object.positions = positions;
  object.valid = valid;
}

export function calculateRealCollisionAssessment({
  satellites = [],
  debris = [],
  startDate = new Date(),
  horizonHours = DEFAULT_HORIZON_HOURS,
  stepMinutes = DEFAULT_STEP_MINUTES,
} = {}) {
  if (!Array.isArray(satellites) || satellites.length === 0) {
    throw new Error("No real satellite orbital elements are available.");
  }
  if (!Array.isArray(debris) || debris.length === 0) {
    throw new Error("No real debris orbital elements are available for screening.");
  }

  const startMs = startDate.getTime();
  const stepMs = stepMinutes * 60 * 1000;
  const sampleCount = Math.floor((horizonHours * 60) / stepMinutes) + 1;
  const endMs = startMs + (sampleCount - 1) * stepMs;

  const preparedSatellites = satellites
    .map((record) => prepareObject(record, "SATELLITE"))
    .filter(Boolean);
  const preparedDebris = debris
    .map((record) => prepareObject(record, "DEBRIS"))
    .filter(Boolean);

  if (preparedSatellites.length === 0 || preparedDebris.length === 0) {
    throw new Error("Could not initialise valid SGP4 records for both object groups.");
  }

  // Propagate each object once per time sample, then compare all pairs.
  // This avoids repeating SGP4 calculations for every satellite/debris pair.
  preparedSatellites.forEach((object) =>
    propagateSeries(object, startMs, stepMs, sampleCount)
  );
  preparedDebris.forEach((object) =>
    propagateSeries(object, startMs, stepMs, sampleCount)
  );

  const reports = [];

  preparedSatellites.forEach((satellite) => {
    preparedDebris.forEach((debrisObject) => {
      let closestDistanceSquared = Infinity;
      let closestIndex = -1;

      for (let index = 0; index < sampleCount; index += 1) {
        if (!satellite.valid[index] || !debrisObject.valid[index]) continue;

        const offset = index * 3;
        const dx =
          satellite.positions[offset] - debrisObject.positions[offset];
        const dy =
          satellite.positions[offset + 1] - debrisObject.positions[offset + 1];
        const dz =
          satellite.positions[offset + 2] - debrisObject.positions[offset + 2];
        const distanceSquared = dx * dx + dy * dy + dz * dz;

        if (distanceSquared < closestDistanceSquared) {
          closestDistanceSquared = distanceSquared;
          closestIndex = index;
        }
      }

      if (closestIndex < 0) return;

      const distanceKm = Math.sqrt(closestDistanceSquared);
      const classification = classifySeparation(distanceKm);
      const closestTime = new Date(startMs + closestIndex * stepMs);

      reports.push({
        satelliteName:
          satellite.record.shortName ||
          satellite.record.name ||
          satellite.record.omm.OBJECT_NAME ||
          `NORAD ${satellite.record.noradId}`,
        satelliteNoradId: satellite.record.noradId,
        debrisName:
          debrisObject.record.name ||
          debrisObject.record.omm.OBJECT_NAME ||
          `NORAD ${debrisObject.record.noradId}`,
        debrisNoradId: debrisObject.record.noradId,
        debrisGroup: debrisObject.record.groupLabel || "CATALOGUED DEBRIS",
        closestDistanceKm: distanceKm,
        closestTime: closestTime.toISOString(),
        classification,
      });
    });
  });

  reports.sort((a, b) => a.closestDistanceKm - b.closestDistanceKm);

  const validPairCount = reports.length;
  const closeApproaches = reports.filter(
    (report) => report.closestDistanceKm < 25
  );

  return {
    generatedAt: new Date().toISOString(),
    windowStart: new Date(startMs).toISOString(),
    windowEnd: new Date(endMs).toISOString(),
    horizonHours,
    stepMinutes,
    sampleCount,
    satelliteCount: preparedSatellites.length,
    debrisCount: preparedDebris.length,
    screenedPairCount: validPairCount,
    closeApproachCount: closeApproaches.length,
    closestApproach: reports[0] || null,
    reports: reports.slice(0, MAX_RESULTS),
    screeningBandKm: 25,
    method:
      "SGP4 ECI position screening using published GP/OMM elements; discrete time samples.",
    limitations: [
      "Only the selected tracked satellite catalogue and the displayed representative debris sample are screened.",
      "Closest approach is sampled at the configured time step; an unsampled minimum may be closer.",
      "No covariance, object-size, attitude, or probability-of-collision calculation is included.",
      "This is an educational screening estimate, not an operational conjunction assessment.",
    ],
  };
}
