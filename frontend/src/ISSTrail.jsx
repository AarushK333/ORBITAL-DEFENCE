
import { useMemo, useState, useEffect } from "react";
import * as THREE from "three";
import { json2satrec, propagate } from "satellite.js";

export default function ISSTrail({ omm }) {
    const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 30000);

    return () => clearInterval(interval);
  }, []);
  const geometry = useMemo(() => {
    if (!omm) return null;

    const satrec = json2satrec(omm);
    const points = [];
    const startTime = new Date(currentTime);

    // Predict the ISS path for approximately 90 minutes
    for (let i = 0; i <= 180; i++) {
      const futureTime = new Date(
        startTime.getTime() + i * 30 * 1000
      );

      const state = propagate(satrec, futureTime);

      if (!state?.position) continue;

      const { x, y, z } = state.position;

      const position = new THREE.Vector3(x, z, -y);
      position.normalize();
position.multiplyScalar(
  (Math.sqrt(x * x + y * y + z * z) / 6371) * 2 + 0.025
);

      points.push(position);
    }

    if (points.length < 2) return null;

    return new THREE.BufferGeometry().setFromPoints(points);
  }, [omm, currentTime]);

  if (!geometry) return null;

  return (
  <>
    {/* OUTER GLOW */}
    <line geometry={geometry}>
      <lineBasicMaterial
        color="#00aaff"
        transparent
        opacity={0.18}
        depthTest={true}
      />
    </line>

    {/* BRIGHT ORBITAL CORE */}
    <line geometry={geometry}>
      <lineBasicMaterial
        color="#00eaff"
        transparent
        opacity={1}
        depthTest={true}
      />
    </line>
  </>
);
}