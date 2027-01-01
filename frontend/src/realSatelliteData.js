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


// CelesTrak curated breakup catalogues. CSV is used to reduce transfer size.
// The full catalogue is retained for counts; a balanced visual sample is propagated.
export const TRACKED_DEBRIS_GROUPS = [
  { key: "fengyun-1c-debris", label: "FENGYUN 1C ASAT TEST", group: "fengyun-1c-debris" },
  { key: "iridium-33-debris", label: "IRIDIUM 33 COLLISION", group: "iridium-33-debris" },
  { key: "cosmos-2251-debris", label: "COSMOS 2251 COLLISION", group: "cosmos-2251-debris" },
  { key: "cosmos-1408-debris", label: "COSMOS 1408 ASAT TEST", group: "cosmos-1408-debris" },
];

const DEBRIS_CACHE_PREFIX = "orbital-defence:celestrak-debris:";
const DEBRIS_CACHE_TTL_MS = 2 * 60 * 60 * 1000;
const pendingDebrisRequests = new Map();

function parseCsvLine(line) {
  const fields = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];

    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === "," && !quoted) {
      fields.push(field);
      field = "";
    } else {
      field += character;
    }
  }

  fields.push(field);
  return fields;
}

function parseDebrisCsv(csv, group) {
  const lines = csv.replace(/^\uFEFF/, "").trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  const records = [];

  for (let index = 1; index < lines.length; index += 1) {
    if (!lines[index].trim()) continue;
    const values = parseCsvLine(lines[index]);
    const row = Object.fromEntries(
      headers.map((header, column) => [header, values[column] ?? ""])
    );

    const noradId = Number(row.NORAD_CAT_ID);
    if (!Number.isFinite(noradId) || !row.EPOCH) continue;

    const omm = {
      OBJECT_NAME: row.OBJECT_NAME,
      OBJECT_ID: row.OBJECT_ID,
      EPOCH: row.EPOCH,
      MEAN_MOTION: row.MEAN_MOTION,
      ECCENTRICITY: row.ECCENTRICITY,
      INCLINATION: row.INCLINATION,
      RA_OF_ASC_NODE: row.RA_OF_ASC_NODE,
      ARG_OF_PERICENTER: row.ARG_OF_PERICENTER,
      MEAN_ANOMALY: row.MEAN_ANOMALY,
      EPHEMERIS_TYPE: row.EPHEMERIS_TYPE || "0",
      CLASSIFICATION_TYPE: row.CLASSIFICATION_TYPE || "U",
      NORAD_CAT_ID: String(row.NORAD_CAT_ID),
      ELEMENT_SET_NO: row.ELEMENT_SET_NO || "0",
      REV_AT_EPOCH: row.REV_AT_EPOCH || "0",
      BSTAR: row.BSTAR || "0",
      MEAN_MOTION_DOT: row.MEAN_MOTION_DOT || "0",
      MEAN_MOTION_DDOT: row.MEAN_MOTION_DDOT || "0",
    };

    records.push({
      noradId,
      name: row.OBJECT_NAME || `DEBRIS ${noradId}`,
      internationalDesignator: row.OBJECT_ID || "Unknown",
      groupKey: group.key,
      groupLabel: group.label,
      omm,
      epoch: row.EPOCH,
      source: "CelesTrak GP/OMM",
    });
  }

  return records;
}

async function fetchDebrisGroup(group) {
  const cacheKey = `${DEBRIS_CACHE_PREFIX}${group.key}`;
  let cached = null;

  try {
    const raw = window.localStorage.getItem(cacheKey);
    cached = raw ? JSON.parse(raw) : null;
  } catch {
    cached = null;
  }

  const now = Date.now();
  if (
    Array.isArray(cached?.records) &&
    Number.isFinite(cached.fetchedAt) &&
    now - cached.fetchedAt < DEBRIS_CACHE_TTL_MS
  ) {
    return {
      group,
      records: cached.records,
      fetchedAt: cached.fetchedAt,
      status: "CACHED GP/OMM DATA",
    };
  }

  const existingRequest = pendingDebrisRequests.get(group.key);
  if (existingRequest) return existingRequest;

  const request = (async () => {
    try {
      const url =
        `https://celestrak.org/NORAD/elements/gp.php?GROUP=${encodeURIComponent(group.group)}&FORMAT=CSV`;
      const response = await fetch(url, {
        headers: { Accept: "text/csv" },
      });

      if (!response.ok) {
        throw new Error(`CelesTrak HTTP ${response.status}`);
      }

      const csv = await response.text();
      const records = parseDebrisCsv(csv, group);
      if (records.length === 0) {
        throw new Error("No current GP/OMM debris records were returned for this group.");
      }

      const fetchedAt = Date.now();
      try {
        window.localStorage.setItem(
          cacheKey,
          JSON.stringify({ records, fetchedAt })
        );
      } catch {
        // Continue if browser storage is unavailable or full.
      }

      return {
        group,
        records,
        fetchedAt,
        status: "FRESH GP/OMM DATA",
      };
    } catch (error) {
      if (Array.isArray(cached?.records) && cached.records.length > 0) {
        return {
          group,
          records: cached.records,
          fetchedAt: cached.fetchedAt,
          status: "STALE CACHE — REFRESH FAILED",
          error: error.message,
        };
      }
      throw error;
    } finally {
      pendingDebrisRequests.delete(group.key);
    }
  })();

  pendingDebrisRequests.set(group.key, request);
  return request;
}

function createDebrisDisplaySample(records, perGroupLimit = 100) {
  const sample = [];

  TRACKED_DEBRIS_GROUPS.forEach((group) => {
    const groupRecords = records.filter((record) => record.groupKey === group.key);
    const count = Math.min(perGroupLimit, groupRecords.length);

    for (let index = 0; index < count; index += 1) {
      const sourceIndex = count === 1
        ? 0
        : Math.floor((index * (groupRecords.length - 1)) / (count - 1));
      sample.push(groupRecords[sourceIndex]);
    }
  });

  return sample;
}

export async function fetchTrackedDebris() {
  const results = await Promise.allSettled(
    TRACKED_DEBRIS_GROUPS.map(fetchDebrisGroup)
  );

  const debris = [];
  const groups = [];
  const errors = [];

  results.forEach((result, index) => {
    const requestedGroup = TRACKED_DEBRIS_GROUPS[index];

    if (result.status === "fulfilled") {
      const value = result.value;
      debris.push(...value.records);
      groups.push({
        key: requestedGroup.key,
        label: requestedGroup.label,
        count: value.records.length,
        status: value.status,
        fetchedAt: value.fetchedAt,
      });
      if (value.error) {
        errors.push(`${requestedGroup.label}: ${value.error}`);
      }
    } else {
      const message = result.reason?.message || "Data unavailable";
      groups.push({
        key: requestedGroup.key,
        label: requestedGroup.label,
        count: 0,
        status: "UNAVAILABLE",
        fetchedAt: null,
      });
      errors.push(`${requestedGroup.label}: ${message}`);
    }
  });

  return {
    debris,
    displayDebris: createDebrisDisplaySample(debris),
    groups,
    errors,
  };
}
