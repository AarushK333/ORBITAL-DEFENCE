
export function analyzeCollisionRisk(result) {
  const distance = result.closestDistance;
  const time = result.closestTime;

  let riskLevel;
  let explanation;
  let recommendation;

  if (distance < 0.12) {
    riskLevel = "HIGH";
    explanation =
      "Extremely close predicted approach. Immediate attention is required in this simulation.";
    recommendation =
      "Evaluate a simulated collision-avoidance manoeuvre.";
  } else if (distance < 0.3) {
    riskLevel = "MODERATE";
    explanation =
      "The predicted separation is relatively small. Continued monitoring is recommended.";
    recommendation =
      "Monitor the encounter and evaluate possible avoidance options.";
  } else {
    riskLevel = "LOW";
    explanation =
      "The predicted separation is comparatively large within the simulation.";
    recommendation =
      "Continue routine orbital monitoring.";
  }

  // Generate a stable pseudo-random score for each pair
  const ranges = {
    LOW: [20, 39],
    MODERATE: [40, 74],
    HIGH: [75, 100],
  };

  const [min, max] = ranges[riskLevel];

  const seed = `${result.satellite}-${result.debris}`;
  let hash = 0;

  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const riskScore = min + (hash % (max - min + 1));

  return {
    riskScore,
    riskLevel,
    explanation,
    recommendation,
    closestDistance: distance,
    closestTime: time,
  };
}
