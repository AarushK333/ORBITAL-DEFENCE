import * as THREE from "three";

// Simplified orbital-model prediction. Distances are model units;
// times are simulation seconds, not real orbital units.
const PREDICTION_DURATION = 120;
const COARSE_STEP = 0.25;
const REFINEMENT_ITERATIONS = 32;

function getOrbitalPosition(object, time) {
  const angle = object.phase + object.speed * time;
  const position = new THREE.Vector3(
    object.radius * Math.cos(angle),
    object.radius * Math.sin(angle),
    0
  );
  const rotation = new THREE.Euler(
    object.inclination,
    0,
    object.ascendingNode
  );
  return position.applyEuler(rotation);
}

function separationAt(satellite, debris, time, elapsedTime) {
  const satellitePosition = getOrbitalPosition(satellite, time + elapsedTime);
  const debrisPosition = getOrbitalPosition(debris, time + elapsedTime);
  return satellitePosition.distanceTo(debrisPosition);
}

function refineMinimum(satellite, debris, left, right, elapsedTime) {
  const ratio = (Math.sqrt(5) - 1) / 2;
  let x1 = right - ratio * (right - left);
  let x2 = left + ratio * (right - left);
  let f1 = separationAt(satellite, debris, x1, elapsedTime);
  let f2 = separationAt(satellite, debris, x2, elapsedTime);

  for (let i = 0; i < REFINEMENT_ITERATIONS; i += 1) {
    if (f1 <= f2) {
      right = x2;
      x2 = x1;
      f2 = f1;
      x1 = right - ratio * (right - left);
      f1 = separationAt(satellite, debris, x1, elapsedTime);
    } else {
      left = x1;
      x1 = x2;
      f1 = f2;
      x2 = left + ratio * (right - left);
      f2 = separationAt(satellite, debris, x2, elapsedTime);
    }
  }

  const candidates = [
    { time: left, distance: separationAt(satellite, debris, left, elapsedTime) },
    { time: right, distance: separationAt(satellite, debris, right, elapsedTime) },
    { time: x1, distance: f1 },
    { time: x2, distance: f2 },
  ];

  return candidates.reduce((best, candidate) =>
    candidate.distance < best.distance ? candidate : best
  );
}

// Scan the prediction window, then refine the best sampled interval.
export function predictClosestApproach(satellite, debris, elapsedTime = 0) {
  let best = { distance: Infinity, time: 0 };

  for (let time = 0; time <= PREDICTION_DURATION + Number.EPSILON; time += COARSE_STEP) {
    const boundedTime = Math.min(time, PREDICTION_DURATION);
    const distance = separationAt(satellite, debris, boundedTime, elapsedTime);
    if (distance < best.distance) best = { distance, time: boundedTime };
  }

  const left = Math.max(0, best.time - COARSE_STEP);
  const right = Math.min(PREDICTION_DURATION, best.time + COARSE_STEP);

  if (right > left) {
    const refined = refineMinimum(satellite, debris, left, right, elapsedTime);
    if (refined.distance < best.distance) best = refined;
  }

  let riskLevel = "LOW";
  if (best.distance < 0.12) riskLevel = "HIGH";
  else if (best.distance < 0.3) riskLevel = "MODERATE";

  return {
    closestDistance: Number(best.distance.toFixed(5)),
    closestTime: Number(best.time.toFixed(3)),
    riskLevel,
    predictionDuration: PREDICTION_DURATION,
    samplingStep: COARSE_STEP,
  };
}
