import {
  json2satrec,
  propagate,
  gstime,
  eciToGeodetic,
  radiansToDegrees,
} from "satellite.js";

export function calculateSatellitePosition(omm, date = new Date()) {
  if (!omm) {
    throw new Error("Satellite orbital data is missing.");
  }

  const satrec = json2satrec(omm);
  const state = propagate(satrec, date);

  if (!state?.position || !state?.velocity) {
    throw new Error(
      `Satellite position calculation failed. Error code: ${satrec.error}`
    );
  }

  const gmst = gstime(date);
  const geodetic = eciToGeodetic(state.position, gmst);

  return {
    latitude: radiansToDegrees(geodetic.latitude),
    longitude: radiansToDegrees(geodetic.longitude),
    altitude: geodetic.height,
    velocity: Math.sqrt(
      state.velocity.x ** 2 +
      state.velocity.y ** 2 +
      state.velocity.z ** 2
    ),
    eciPosition: {
      x: state.position.x,
      y: state.position.y,
      z: state.position.z,
    },
    gmst,
    calculatedAt: date.toISOString(),
  };
}

// Keep the existing ISS export working for the current dashboard and planner.
export function calculateISSPosition(omm, date = new Date()) {
  return calculateSatellitePosition(omm, date);
}
