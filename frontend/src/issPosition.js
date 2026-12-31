
import {
  json2satrec,
  propagate,
  gstime,
  eciToGeodetic,
  radiansToDegrees,
} from "satellite.js";

export function calculateISSPosition(omm, date = new Date()) {
  if (!omm) {
    throw new Error("ISS orbital data is missing.");
  }

  const satrec = json2satrec(omm);

  const state = propagate(satrec, date);

  if (!state) {
    throw new Error(
      `ISS position calculation failed. Error code: ${satrec.error}`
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

    // Earth-Centred Inertial coordinates
    eciPosition: {
      x: state.position.x,
      y: state.position.y,
      z: state.position.z,
    },

    gmst: gmst,
    calculatedAt: date.toISOString(),
  };
}
