// Heuristic risk classification for the simplified orbital simulation.
// The score is a model index, not a real collision probability.

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function calculateRiskScore(distance, riskLevel) {
  if (!Number.isFinite(distance)) return 20;

  if (riskLevel === "HIGH") {
    return Math.round(clamp(100 - (distance / 0.12) * 25, 75, 100));
  }

  if (riskLevel === "MODERATE") {
    const progress = (distance - 0.12) / (0.3 - 0.12);
    return Math.round(clamp(74 - progress * 34, 40, 74));
  }

  const progress = (distance - 0.3) / (1.5 - 0.3);
  return Math.round(clamp(39 - progress * 19, 20, 39));
}

export function analyzeCollisionRisk(result) {
  const distance = result.closestDistance;
  const time = result.closestTime;

  let riskLevel;
  let explanation;
  let recommendation;

  if (distance < 0.12) {
    riskLevel = "HIGH";
    explanation =
      "The model predicts an extremely close approach. Immediate attention is required in this simulation.";
    recommendation =
      "Evaluate a simulated collision-avoidance manoeuvre.";
  } else if (distance < 0.3) {
    riskLevel = "MODERATE";
    explanation =
      "The model predicts relatively small separation. Continued monitoring is recommended.";
    recommendation =
      "Monitor the encounter and evaluate possible avoidance options.";
  } else {
    riskLevel = "LOW";
    explanation =
      "The predicted separation is comparatively large within this simulation.";
    recommendation =
      "Continue routine simulated orbital monitoring.";
  }

  return {
    riskScore: calculateRiskScore(distance, riskLevel),
    riskLevel,
    explanation,
    recommendation,
    closestDistance: distance,
    closestTime: time,
  };
}
