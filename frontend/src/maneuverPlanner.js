import { SATELLITES, DEBRIS_OBJECTS } from "./CollisionAnalysis";
import { predictClosestApproach } from "./CollisionEngine";

// Find the radial adjustment that maximizes separation for a specific pair.
// This is a model-space simulation parameter, not a real orbital burn.
export function calculateTargetedManeuver(
  satelliteName,
  debrisName,
  elapsedTime = 0
) {
  const satellite = SATELLITES.find((item) => item.name === satelliteName);
  const debris = DEBRIS_OBJECTS.find((item) => item.name === debrisName);

  if (!satellite || !debris) return null;

  const original = predictClosestApproach(satellite, debris, elapsedTime);
  let bestAdjustment = 0;
  let bestPrediction = original;

  // Search a broad range in both radial directions.
  for (let step = -150; step <= 150; step += 1) {
    const adjustment = step * 0.02;
    const newRadius = satellite.radius + adjustment;
    if (newRadius <= 0.2) continue;

    const adjustedSatellite = {
      ...satellite,
      radius: newRadius,
    };

    const prediction = predictClosestApproach(
      adjustedSatellite,
      debris,
      elapsedTime
    );

    if (
      prediction.closestDistance > bestPrediction.closestDistance + 1e-9 ||
      (
        Math.abs(prediction.closestDistance - bestPrediction.closestDistance) <= 1e-9 &&
        Math.abs(adjustment) < Math.abs(bestAdjustment)
      )
    ) {
      bestAdjustment = adjustment;
      bestPrediction = prediction;
    }
  }

  return {
    satellite: satelliteName,
    debris: debrisName,
    radialAdjustment: bestAdjustment,
    separationBefore: original.closestDistance,
    separationAfter: bestPrediction.closestDistance,
    improvement: bestPrediction.closestDistance - original.closestDistance,
    timeBefore: original.closestTime,
    timeAfter: bestPrediction.closestTime,
    riskBefore: original.riskLevel,
    riskAfter: bestPrediction.riskLevel,
  };
}
