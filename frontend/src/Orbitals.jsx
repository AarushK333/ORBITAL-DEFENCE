
import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CatalogSatelliteModel } from "./SatelliteModels";

// ==========================================
// DETAILED SPACECRAFT MODEL
// ==========================================

function SatelliteModel({ onSelect, satelliteName }) {
  const leftPanelRef = useRef();
  const rightPanelRef = useRef();
  // NAVIGATION LIGHT REFERENCES
  const redLightRef = useRef();
  const greenLightRef = useRef();

  // ==========================================
  // SIMULATED SOLAR PANEL TRACKING
  // ==========================================

  useFrame((state) => {
    const trackingAngle =
      Math.sin(state.clock.elapsedTime * 0.2) * 0.18;

    if (leftPanelRef.current) {
      leftPanelRef.current.rotation.x = trackingAngle;
    }

    if (rightPanelRef.current) {
      rightPanelRef.current.rotation.x = trackingAngle;
    }
    // ALTERNATING NAVIGATION LIGHTS
const blink = Math.sin(state.clock.elapsedTime * 4);

if (redLightRef.current) {
  redLightRef.current.material.emissiveIntensity =
    blink > 0 ? 3 : 0.15;
}

if (greenLightRef.current) {
  greenLightRef.current.material.emissiveIntensity =
    blink <= 0 ? 3 : 0.15;
} 
  });

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        onSelect?.(satelliteName);
      }}
    >
      {/* ================================== */}
      {/* MAIN SPACECRAFT BODY */}
      {/* ================================== */}

      <mesh>
        <boxGeometry args={[0.15, 0.15, 0.2]} />
        <meshStandardMaterial
          color="#b9c8d8"
          metalness={0.72}
          roughness={0.32}
          envMapIntensity={1.3}
        />
      </mesh>

      {/* GOLD THERMAL INSULATION */}

      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[0, side * 0.078, 0]}
        >
          <boxGeometry args={[0.13, 0.012, 0.17]} />
          <meshStandardMaterial
            color="#d6a64c"
            metalness={0.82}
            roughness={0.42}
            emissive="#281600"
            emissiveIntensity={0.12}
          />
        </mesh>
      ))}

      {/* ================================== */}
      {/* SOLAR PANEL ARRAYS */}
      {/* ================================== */}

      {[-1, 1].map((side) => (
        <group
          key={side}
          ref={side === -1 ? leftPanelRef : rightPanelRef}
          position={[side * 0.34, 0, 0]}
        >
          {/* SOLAR PANEL BASE */}

          <mesh>
            <boxGeometry args={[0.42, 0.025, 0.22]} />
            <meshStandardMaterial
              color="#103b78"
              metalness={0.75}
              roughness={0.28}
              emissive="#06204b"
              emissiveIntensity={0.18}
            />
          </mesh>

          {/* SOLAR CELL GRID */}

          {[-1, 1].map((row) =>
            [0, 1, 2, 3].map((index) => (
              <mesh
                key={`${row}-${index}`}
                position={[
                  -0.15 + index * 0.1,
                  0.014,
                  row * 0.07,
                ]}
              >
                <boxGeometry args={[0.004, 0.003, 0.065]} />
                <meshStandardMaterial
                  color="#b5d9f5"
                  metalness={0.65}
                  roughness={0.25}
                  emissive="#244d78"
                  emissiveIntensity={0.12}
                />
              </mesh>
            ))
          )}

          {/* PANEL CENTRAL GRID LINE */}

          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.4, 0.003, 0.005]} />
            <meshStandardMaterial
              color="#d0e0ed"
              metalness={0.8}
              roughness={0.25}
            />
          </mesh>

          {/* PANEL FRAME */}

          {[-1, 1].map((edge) => (
            <mesh
              key={edge}
              position={[edge * 0.205, 0.014, 0]}
            >
              <boxGeometry args={[0.009, 0.004, 0.22]} />
              <meshStandardMaterial
                color="#aebdca"
                metalness={0.85}
                roughness={0.3}
              />
            </mesh>
          ))}

        </group>
      ))}

      {/* ================================== */}
      {/* SOLAR PANEL SUPPORT ARMS */}
      {/* ================================== */}

      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * 0.13, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.009, 0.009, 0.12, 8]} />
          <meshStandardMaterial
            color="#c2d0dc"
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>
      ))}

      {/* ================================== */}
      {/* COMMUNICATION ANTENNA BOOM */}
      {/* ================================== */}

      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.13, 8]} />
        <meshStandardMaterial
          color="#e1eaf2"
          metalness={0.92}
          roughness={0.2}
        />
      </mesh>

      {/* ================================== */}
      {/* CURVED PARABOLIC COMMUNICATION DISH */}
      {/* ================================== */}

      <group position={[0, 0.21, 0]}>
        <mesh scale={[1, 0.45, 1]}>
          <sphereGeometry
            args={[
              0.075,
              32,
              16,
              0,
              Math.PI * 2,
              Math.PI / 2,
              Math.PI / 2,
            ]}
          />
          <meshStandardMaterial
            color="#e7edf3"
            metalness={0.92}
            roughness={0.18}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* DISH SUPPORT */}

        <mesh position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.09, 8]} />
          <meshStandardMaterial
            color="#bdcbd7"
            metalness={0.9}
            roughness={0.25}
          />
        </mesh>

        {/* SIGNAL FEED */}

        <mesh position={[0, 0.09, 0]}>
          <sphereGeometry args={[0.009, 12, 12]} />
          <meshStandardMaterial
            color="#e6f5ff"
            emissive="#268dff"
            emissiveIntensity={0.7}
          />
        </mesh>
      </group>

      {/* ================================== */}
      {/* SMALL COMMUNICATION EQUIPMENT */}
      {/* ================================== */}

      <mesh position={[0.085, 0.025, 0.04]}>
        <boxGeometry args={[0.035, 0.055, 0.045]} />
        <meshStandardMaterial
          color="#899baa"
          metalness={0.85}
          roughness={0.28}
        />
      </mesh>

      {/* REAR COMMUNICATION ANTENNA */}

      <mesh position={[0, 0, -0.14]}>
        <cylinderGeometry args={[0.008, 0.008, 0.12, 8]} />
        <meshStandardMaterial
          color="#dce8f5"
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>

      {/* GOLD SIDE EQUIPMENT */}

      <mesh position={[-0.085, 0, 0]}>
        <boxGeometry args={[0.025, 0.075, 0.08]} />
        <meshStandardMaterial
          color="#d5a64b"
          metalness={0.82}
          roughness={0.4}
        />
      </mesh>

      {/* ================================== */}
      {/* SPACECRAFT STATUS LIGHT */}
      {/* ================================== */}

      <mesh position={[0, 0, 0.105]}>
        <sphereGeometry args={[0.012, 8, 8]} />
        <meshStandardMaterial
          color="#43d9ff"
          emissive="#087ca5"
          emissiveIntensity={1.5}
        />
      </mesh>

      {/* ================================== */}
      {/* OPTICAL EARTH OBSERVATION CAMERA */}
      {/* ================================== */}

      <group position={[0.045, -0.025, 0.115]}>
        {/* CAMERA HOUSING */}

        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.027, 0.027, 0.035, 16]} />
          <meshStandardMaterial
            color="#899baa"
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>

        {/* CAMERA LENS */}

        <mesh
          position={[0, 0, 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.018, 0.018, 0.006, 24]} />
          <meshStandardMaterial
            color="#102c55"
            metalness={0.85}
            roughness={0.12}
            emissive="#064c91"
            emissiveIntensity={0.5}
          />
        </mesh>

        {/* LENS REFLECTION */}

        <mesh position={[0, 0, 0.024]}>
          <circleGeometry args={[0.007, 16]} />
          <meshBasicMaterial color="#65caff" />
        </mesh>
      </group>

      {/* ================================== */}
      {/* STAR TRACKER NAVIGATION SENSOR */}
      {/* ================================== */}

      <group position={[-0.085, 0.075, 0.09]}>
        {/* SENSOR HOUSING */}

        <mesh>
          <boxGeometry args={[0.045, 0.045, 0.045]} />
          <meshStandardMaterial
            color="#aebdca"
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>

        {/* SENSOR LENS */}

        <mesh
          position={[0, 0, 0.025]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.014, 0.014, 0.008, 20]} />
          <meshStandardMaterial
            color="#102c55"
            metalness={0.85}
            roughness={0.12}
            emissive="#07518c"
            emissiveIntensity={0.6}
          />
        </mesh>

        {/* LENS REFLECTION */}

        <mesh position={[0, 0, 0.03]}>
          <circleGeometry args={[0.005, 12]} />
          <meshBasicMaterial color="#8bdcff" />
        </mesh>
      </group>

      {/* ================================== */}
      {/* EXTERNAL SPACECRAFT EQUIPMENT BAY */}
      {/* ================================== */}

      <group position={[0.105, -0.045, -0.035]}>
        {/* MAIN EQUIPMENT CASING */}

        <mesh>
          <boxGeometry args={[0.055, 0.075, 0.065]} />
          <meshStandardMaterial
            color="#718397"
            metalness={0.9}
            roughness={0.28}
          />
        </mesh>

        {/* GOLD THERMAL COVER */}

        <mesh position={[0, 0.039, 0]}>
          <boxGeometry args={[0.05, 0.008, 0.06]} />
          <meshStandardMaterial
            color="#d5a64b"
            metalness={0.85}
            roughness={0.35}
          />
        </mesh>

        {/* VENTILATION GROOVES */}

        {[-1, 0, 1].map((index) => (
          <mesh
            key={index}
            position={[0, -0.012 + index * 0.016, 0.034]}
          >
            <boxGeometry args={[0.035, 0.003, 0.002]} />
            <meshStandardMaterial color="#263747" />
          </mesh>
        ))}

        {/* STATUS INDICATORS */}

        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.018, -0.045, 0.034]}
          >
            <sphereGeometry args={[0.004, 8, 8]} />
            <meshStandardMaterial
              color={side === 1 ? "#42eaff" : "#42ff91"}
              emissive={side === 1 ? "#087ca5" : "#087c35"}
              emissiveIntensity={1.2}
            />
          </mesh>
        ))}
      </group>

      {/* ================================== */}
      {/* SPACECRAFT STRUCTURAL FRAMEWORK */}
      {/* ================================== */}

      <group>
        {/* FRONT STRUCTURAL RAIL */}

        <mesh position={[0, 0, 0.108]}>
          <boxGeometry args={[0.17, 0.012, 0.012]} />
          <meshStandardMaterial
            color="#b9c8d6"
            metalness={0.92}
            roughness={0.2}
          />
        </mesh>

        {/* REAR STRUCTURAL RAIL */}

        <mesh position={[0, 0, -0.108]}>
          <boxGeometry args={[0.17, 0.012, 0.012]} />
          <meshStandardMaterial
            color="#b9c8d6"
            metalness={0.92}
            roughness={0.2}
          />
        </mesh>

        {/* SIDE SUPPORT RAILS */}

        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.078, 0, 0]}
          >
            <boxGeometry args={[0.012, 0.15, 0.012]} />
            <meshStandardMaterial
              color="#c4d0dc"
              metalness={0.92}
              roughness={0.22}
            />
          </mesh>
        ))}

        {/* MECHANICAL CONNECTORS */}

        {[-1, 1].map((x) =>
          [-1, 1].map((y) => (
            <mesh
              key={`${x}-${y}`}
              position={[x * 0.075, y * 0.065, 0.112]}
            >
              <cylinderGeometry args={[0.009, 0.009, 0.008, 8]} />
              <meshStandardMaterial
                color="#d2d9df"
                metalness={0.95}
                roughness={0.2}
              />
            </mesh>
          ))
        )}
      </group>

      {/* ================================== */}
      {/* SOLAR PANEL MOUNTING MECHANISMS */}
      {/* ================================== */}

      <group>
        {[-1, 1].map((side) => (
          <group
            key={side}
            position={[side * 0.15, 0, 0]}
          >
            {/* MAIN ROTATING HINGE */}

            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.045, 16]} />
              <meshStandardMaterial
                color="#b9c8d6"
                metalness={0.92}
                roughness={0.2}
              />
            </mesh>

            {/* HINGE CENTER */}

            <mesh position={[0, 0, 0.025]}>
              <cylinderGeometry args={[0.012, 0.012, 0.012, 12]} />
              <meshStandardMaterial
                color="#d6a94e"
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>

            {/* CONNECTING ARM */}

            <mesh position={[side * 0.045, 0, 0]}>
              <boxGeometry args={[0.09, 0.018, 0.018]} />
              <meshStandardMaterial
                color="#c1ccd5"
                metalness={0.9}
                roughness={0.22}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ==========================================
// ANIMATED SATELLITE AND ORBITAL PATH
// ==========================================

function OrbitalSatellite({
  radius,
  inclination,
  ascendingNode,
  speed,
  phase,
  satelliteName,
  onSelect,
  activeManeuver,
}) {
  const satelliteRef = useRef();
  const angle = useRef(phase);

  const maneuverApplied =
    activeManeuver?.satellite === satelliteName;

  const adjustedRadius = maneuverApplied
    ? radius + 0.15
    : radius;

  useFrame((state, delta) => {
    const safeDelta = Math.min(delta, 0.05);

    angle.current += speed * safeDelta;

    if (satelliteRef.current) {
      // ORBITAL POSITION

      satelliteRef.current.position.set(
        adjustedRadius * Math.cos(angle.current),
        adjustedRadius * Math.sin(angle.current),
        0
      );

      // DIRECTION OF ORBITAL TRAVEL

      const direction = speed >= 0 ? 1 : -1;

      satelliteRef.current.rotation.z =
        angle.current + direction * Math.PI / 2;
    }
  });

  return (
    <group rotation={[inclination, 0, ascendingNode]}>
      {/* ORIGINAL ORBITAL PATH */}

      <mesh>
        <torusGeometry args={[radius, 0.006, 8, 256]} />
        <meshBasicMaterial
          color="#28aaff"
          transparent
          opacity={0.48}
        />
      </mesh>

      {/* ADJUSTED ORBITAL PATH */}

      {maneuverApplied && (
        <mesh>
          <torusGeometry
            args={[adjustedRadius, 0.012, 8, 256]}
          />
          <meshBasicMaterial
            color="#ffcc33"
            transparent
            opacity={0.95}
          />
        </mesh>
      )}

      {/* MOVING SATELLITE */}

      <group ref={satelliteRef} scale={0.418}>
        <SatelliteModel
          satelliteName={satelliteName}
          onSelect={onSelect}
        />
      </group>
    </group>
  );
}

// ==========================================
// REAL SATELLITE MARKERS (SGP4-PROPAGATED ECI POSITIONS)
// ==========================================

function RealSatelliteMarker({ satellite, onSelect }) {
  const eci = satellite.position?.eciPosition;
  if (!eci) return null;

  const vector = new THREE.Vector3(eci.x, eci.z, -eci.y);
  const radius = (vector.length() / 6371) * 2 + 0.04;
  const markerPosition = vector.normalize().multiplyScalar(radius);
  const satelliteId = String(satellite.noradId);

  return (
    <group position={markerPosition}>
      <group
        onClick={(event) => {
          event.stopPropagation();
          onSelect?.(satelliteId);
        }}
      >
        <CatalogSatelliteModel
          noradId={satellite.noradId}
          scale={satellite.noradId === 25544 ? 0.2808 : 0.352}
        />
        <mesh>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial
            color="#45f2c2"
            transparent
            opacity={0.001}
            depthWrite={false}
          />
        </mesh>
      </group>
      <mesh>
        <ringGeometry args={[0.09, 0.098, 32]} />
        <meshBasicMaterial
          color="#45f2c2"
          transparent
          opacity={0.55}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function RealSatelliteLayer({ satellites = [], onSelect }) {
  return (
    <group>
      {satellites
        .filter((satellite) => Number(satellite.noradId) !== 25544)
        .map((satellite) => (
          <RealSatelliteMarker
            key={satellite.noradId}
            satellite={satellite}
            onSelect={onSelect}
          />
        ))}
    </group>
  );
}

// ==========================================
// REAL CATALOGUED ORBITAL DEBRIS POINT CLOUD
// ==========================================

function RealDebrisLayer({ debris = [] }) {
  const geometry = useMemo(() => {
    const positions = [];

    debris.forEach((object) => {
      const eci = object.position?.eciPosition;
      if (!eci) return;

      const vector = new THREE.Vector3(eci.x, eci.z, -eci.y);
      const radius = (vector.length() / 6371) * 2 + 0.025;
      vector.normalize().multiplyScalar(radius);
      positions.push(vector.x, vector.y, vector.z);
    });

    const nextGeometry = new THREE.BufferGeometry();
    nextGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    return nextGeometry;
  }, [debris]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  if (debris.length === 0) return null;

  return (
    <points geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        color="#ff9b54"
        size={0.025}
        sizeAttenuation
        transparent
        opacity={0.9}
        depthWrite={false}
        toneMapped={false}
      />
    </points>
  );
}

// ==========================================
// MAIN ORBITAL SYSTEM
// ==========================================

export default function Orbitals({
  onSelect,
  activeManeuver,
  realSatellites = [],
  realDebris = [],
  onRealSatelliteSelect,
  trackingMode = "REAL",
}) {
  return (
    <group>
      {trackingMode === "SIMULATION" && (
      <>
      <OrbitalSatellite
        radius={2.55}
        inclination={0.25}
        ascendingNode={0}
        speed={0.38}
        phase={0}
        satelliteName="ORBIT-01"
        onSelect={onSelect}
        activeManeuver={activeManeuver}
      />

      <OrbitalSatellite
        radius={2.95}
        inclination={0.85}
        ascendingNode={1.1}
        speed={0.25}
        phase={2}
        satelliteName="ORBIT-02"
        onSelect={onSelect}
        activeManeuver={activeManeuver}
      />

      <OrbitalSatellite
        radius={3.35}
        inclination={1.25}
        ascendingNode={2}
        speed={0.18}
        phase={4}
        satelliteName="ORBIT-03"
        onSelect={onSelect}
        activeManeuver={activeManeuver}
      />

      </>
      )}

      {trackingMode === "REAL" && (
        <RealSatelliteLayer
          satellites={realSatellites}
          onSelect={onRealSatelliteSelect}
        />
      )}

      {trackingMode === "REAL" && (
        <RealDebrisLayer debris={realDebris} />
      )}
    </group>
  );
}
