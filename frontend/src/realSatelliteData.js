// CelesTrak GP/OMM data. Orbital elements are refreshed at most once
// every two hours per catalog object and then propagated locally.
const CACHE_PREFIX = "orbital-defence:celestrak-omm:";
const CACHE_TTL_MS = 2 * 60 * 60 * 1000;
const pendingRequests = new Map();

export const TRACKED_SATELLITES = [
  {
    noradId: 25544,
    name: "INTERNATIONAL SPACE STATION",
    shortName: "ISS",
    mission: "Crewed orbital laboratory",
    category: "CREWED STATION",
  },
  {
    noradId: 20580,
    name: "HUBBLE SPACE TELESCOPE",
    shortName: "HUBBLE",
    mission: "Space astronomy observatory",
    category: "SPACE TELESCOPE",
  },
  {
    noradId: 33591,
    name: "NOAA 19",
    shortName: "NOAA-19",
    mission: "Polar-orbiting weather observation",
    category: "WEATHER",
  },
  {
    noradId: 25994,
    name: "TERRA",
    shortName: "TERRA",
    mission: "Earth observation and climate science",
    category: "EARTH OBSERVATION",
  },
];

function readCache(noradId) {
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${noradId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(noradId, payload) {
  try {
    window.localStorage.setItem(
      `${CACHE_PREFIX}${noradId}`,
      JSON.stringify(payload)
    );
  } catch {
    // Storage may be unavailable or full; network data can still be used.
  }
}

function toSatelliteRecord(omm, metadata, status, fetchedAt) {
  return {
    ...metadata,
    omm,
    epoch: omm.EPOCH,
    inclination: Number(omm.INCLINATION),
    eccentricity: Number(omm.ECCENTRICITY),
    meanMotion: Number(omm.MEAN_MOTION),
    source: "CelesTrak GP/OMM",
    status,
    fetchedAt,
  };
}

async function fetchCatalogObject(metadata) {
  const cached = readCache(metadata.noradId);
  const now = Date.now();

  if (
    cached?.omm &&
    Number.isFinite(cached.fetchedAt) &&
    now - cached.fetchedAt < CACHE_TTL_MS
  ) {
    return toSatelliteRecord(
      cached.omm,
      metadata,
      "CACHED GP/OMM DATA",
      cached.fetchedAt
    );
  }

  const existingRequest = pendingRequests.get(metadata.noradId);
  if (existingRequest) return existingRequest;

  const request = (async () => {
    const url =
      `https://celestrak.org/NORAD/elements/gp.php?CATNR=${metadata.noradId}&FORMAT=JSON`;

    try {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`CelesTrak HTTP ${response.status}`);
      }

      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error("CelesTrak returned no orbital element data.");
      }

      const omm = data[0];
      const fetchedAt = Date.now();
      writeCache(metadata.noradId, { omm, fetchedAt });

      return toSatelliteRecord(
        omm,
        metadata,
        "FRESH GP/OMM DATA",
        fetchedAt
      );
    } catch (error) {
      if (cached?.omm) {
        return toSatelliteRecord(
          cached.omm,
          metadata,
          "STALE CACHE — REFRESH FAILED",
          cached.fetchedAt
        );
      }
      throw error;
    } finally {
      pendingRequests.delete(metadata.noradId);
    }
  })();

  pendingRequests.set(metadata.noradId, request);
  return request;
}

export async function fetchISSData() {
  try {
    return await fetchCatalogObject(TRACKED_SATELLITES[0]);
  } catch (error) {
    console.error("ISS Data Error:", error);
    throw error;
  }
}

export async function fetchTrackedSatellites() {
  const results = await Promise.allSettled(
    TRACKED_SATELLITES.map(fetchCatalogObject)
  );

  const satellites = [];
  const errors = [];

  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      satellites.push(result.value);
    } else {
      errors.push(
        `${TRACKED_SATELLITES[index].shortName}: ${result.reason?.message || "Data unavailable"}`
      );
    }
  });

  if (satellites.length === 0) {
    throw new Error(errors.join(" | ") || "No satellite data available.");
  }

  return { satellites, errors };
}
