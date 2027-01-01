import { SATELLITES, DEBRIS_OBJECTS } from "./CollisionAnalysis";
import { predictClosestApproach } from "./CollisionEngine";

// This radial adjustment is a model-space simulation parameter,
// not a real orbital burn.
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

  // Test radial adjustments in both directions using the same refined predictor.
  for (let step = -150; step <= 150; step += 1) {
    const adjustment = step * 0.02;
    const newRadius = satellite.radius + adjustment;
    if (newRadius <= 0.2) continue;

    const prediction = predictClosestApproach(
      { ...satellite, radius: newRadius },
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

  const improvement = bestPrediction.closestDistance - original.closestDistance;

  return {
    satellite: satelliteName,
    debris: debrisName,
    radialAdjustment: bestAdjustment,
    separationBefore: original.closestDistance,
    separationAfter: bestPrediction.closestDistance,
    improvement,
    improved: improvement > 1e-6,
    timeBefore: original.closestTime,
    timeAfter: bestPrediction.closestTime,
    riskBefore: original.riskLevel,
    riskAfter: bestPrediction.riskLevel,
  };
}
