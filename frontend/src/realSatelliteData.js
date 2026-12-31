
const ISS_DATA_URL =
  "https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=JSON";

export async function fetchISSData() {
  try {
    const response = await fetch(ISS_DATA_URL);

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      throw new Error("No ISS orbital data received.");
    }

    const iss = data[0];

    return {
      name: iss.OBJECT_NAME,
      omm: iss,
      noradId: iss.NORAD_CAT_ID,
      epoch: iss.EPOCH,
      inclination: iss.INCLINATION,
      eccentricity: iss.ECCENTRICITY,
      meanMotion: iss.MEAN_MOTION,
      rightAscension: iss.RA_OF_ASC_NODE,
      argumentOfPericenter: iss.ARG_OF_PERICENTER,
      meanAnomaly: iss.MEAN_ANOMALY,
      bstar: iss.BSTAR,
      source: "CelesTrak",
      status: "LIVE DATA RECEIVED",
    };
  } catch (error) {
    console.error("ISS Data Error:", error);
    throw error;
  }
}
