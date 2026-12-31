
import * as THREE from "three";

// Calculate the simulated 3D position of an orbiting object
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

// Predict the closest approach between two simulated objects
export function predictClosestApproach(satellite, debris, elapsedTime = 0) {
  let closestDistance = Infinity;
  let closestTime = 0;

  const predictionDuration = 120;
  const timeStep = 0.5;

  for (let time = 0; time <= predictionDuration; time += timeStep) {
   const satellitePosition = getOrbitalPosition(satellite, time + elapsedTime);
const debrisPosition = getOrbitalPosition(debris, time + elapsedTime);

    const distance = satellitePosition.distanceTo(debrisPosition);

    if (distance < closestDistance) {
      closestDistance = distance;
      closestTime = time;
    }
  }

  let riskLevel = "LOW";

  if (closestDistance < 0.12) {
    riskLevel = "HIGH";
  } else if (closestDistance < 0.3) {
    riskLevel = "MODERATE";
  }

  return {
    closestDistance: Number(closestDistance.toFixed(4)),
    closestTime,
    riskLevel,
  };
}
