import {
  json2satrec,
  propagate,
  gstime,
  eciToGeodetic,
} from "satellite.js";

const SEARCH_DAYS = 7;
const STEP_MINUTES = 10;
const EARTH_RADIUS_KM = 6371.0088;

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const toRadians = (degrees) => (degrees * Math.PI) / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1, a)));
}

function classifyDistance(distanceKm) {
  if (distanceKm < 500) return "HIGH";
  if (distanceKm < 1500) return "MODERATE";
  return "LOW";
}

export function findLaunchWindows(omm, launchSite, now = new Date()) {
  if (!omm || !launchSite) {
    throw new Error("Live ISS orbital elements and a launch site are required.");
  }

  const satrec = json2satrec(omm);
  const epoch = omm.EPOCH ? new Date(omm.EPOCH) : null;
  if (!epoch || Number.isNaN(epoch.getTime())) {
    throw new Error("The ISS orbital data does not contain a valid epoch.");
  }

  const firstTimestamp = Math.ceil(now.getTime() / (STEP_MINUTES * 60000)) * STEP_MINUTES * 60000;
  const totalSamples = (SEARCH_DAYS * 24 * 60) / STEP_MINUTES;
  const samples = [];
  let recommended = null;
  let lowCount = 0;

  for (let index = 0; index < totalSamples; index += 1) {
    const timestamp = firstTimestamp + index * STEP_MINUTES * 60000;
    const date = new Date(timestamp);
    const state = propagate(satrec, date);

    if (!state?.position || satrec.error) {
      continue;
    }

    const gmst = gstime(date);
    const geodetic = eciToGeodetic(state.position, gmst);
    const issLatitude = (geodetic.latitude * 180) / Math.PI;
    const issLongitude = (geodetic.longitude * 180) / Math.PI;
    const distanceKm = haversineDistanceKm(
      launchSite.latitude,
      launchSite.longitude,
      issLatitude,
      issLongitude
    );
    const riskLevel = classifyDistance(distanceKm);
    const sample = { timestamp, distanceKm, riskLevel };
    samples.push(sample);

    if (riskLevel === "LOW") {
      lowCount += 1;
      if (!recommended) recommended = sample;
    }
  }

  if (samples.length === 0) {
    throw new Error("ISS propagation returned no usable positions for the selected search period.");
  }

  return {
    recommended,
    samples,
    evaluated: samples.length,
    lowCount,
    dataEpoch: epoch.toISOString(),
    searchDays: SEARCH_DAYS,
    stepMinutes: STEP_MINUTES,
  };
}
