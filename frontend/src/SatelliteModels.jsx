import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const materials = {
  structure: { color: "#c8d3df", metalness: 0.88, roughness: 0.25 },
  gold: { color: "#d7a84b", metalness: 0.78, roughness: 0.34 },
  dark: { color: "#26394d", metalness: 0.72, roughness: 0.3 },
  solar: { color: "#073b83", metalness: 0.62, roughness: 0.26, emissive: "#06245a", emissiveIntensity: 0.18 },
  glass: { color: "#163e68", metalness: 0.82, roughness: 0.12, emissive: "#0b5da0", emissiveIntensity: 0.22 },
};

function SolarWing({ position = [0, 0, 0], width = 0.62, rows = 3, columns = 5, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[width, 0.018, 0.34]} />
        <meshStandardMaterial {...materials.solar} />
      </mesh>
      {Array.from({ length: columns }, (_, column) =>
        Array.from({ length: rows }, (_, row) => (
          <mesh
            key={`${column}-${row}`}
            position={[
              -width / 2 + (column + 0.5) * (width / columns),
              0.011,
              -0.17 + (row + 0.5) * (0.34 / rows),
            ]}
          >
            <boxGeometry args={[width / columns - 0.012, 0.003, 0.34 / rows - 0.012]} />
            <meshStandardMaterial
              color="#1764ae"
              metalness={0.55}
              roughness={0.24}
              emissive="#082c60"
              emissiveIntensity={0.18}
            />
          </mesh>
        ))
      )}
      <mesh position={[0, 0.014, 0]}>
        <boxGeometry args={[width + 0.025, 0.008, 0.018]} />
        <meshStandardMaterial {...materials.structure} />
      </mesh>
      {[-1, 1].map((edge) => (
        <mesh key={edge} position={[edge * (width / 2), 0.014, 0]}>
          <boxGeometry args={[0.012, 0.008, 0.35]} />
          <meshStandardMaterial {...materials.structure} />
        </mesh>
      ))}
    </group>
  );
}

function CommunicationsBus() {
  const antennaRef = useRef();
  useFrame((state) => {
    if (antennaRef.current) antennaRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.22) * 0.12;
  });

  return (
    <group>
      <mesh>
        <boxGeometry args={[0.24, 0.27, 0.3]} />
        <meshStandardMaterial {...materials.gold} />
      </mesh>
      <mesh position={[0, 0, 0.155]}>
        <boxGeometry args={[0.17, 0.19, 0.018]} />
        <meshStandardMaterial {...materials.structure} />
      </mesh>
      <mesh position={[0, 0, 0.169]}>
        <boxGeometry args={[0.12, 0.14, 0.008]} />
        <meshStandardMaterial {...materials.dark} />
      </mesh>
      <SolarWing position={[-0.52, 0, 0]} width={0.68} />
      <SolarWing position={[0.52, 0, 0]} width={0.68} />
      <mesh position={[0, 0.23, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.2, 10]} />
        <meshStandardMaterial {...materials.structure} />
      </mesh>
      <group ref={antennaRef} position={[0, 0.34, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <sphereGeometry args={[0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#dce5ed" metalness={0.94} roughness={0.18} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.045, 0]}>
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshBasicMaterial color="#61d9ff" />
        </mesh>
      </group>
      <mesh position={[0.1, -0.17, 0.12]}>
        <boxGeometry args={[0.08, 0.09, 0.08]} />
        <meshStandardMaterial {...materials.structure} />
      </mesh>
    </group>
  );
}

function EarthObservationBus({ telescope = false }) {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.25, 0.3, 0.28]} />
        <meshStandardMaterial {...materials.structure} />
      </mesh>
      <mesh position={[0, 0.16, 0]}>
        <boxGeometry args={[0.2, 0.035, 0.22]} />
        <meshStandardMaterial {...materials.gold} />
      </mesh>
      <SolarWing position={[-0.5, 0, 0]} width={0.62} />
      <SolarWing position={[0.5, 0, 0]} width={0.62} />
      <group position={[0.05, -0.17, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[telescope ? 0.095 : 0.07, telescope ? 0.11 : 0.085, telescope ? 0.34 : 0.2, 24]} />
          <meshStandardMaterial color="#aebdca" metalness={0.9} roughness={0.22} />
        </mesh>
        <mesh position={[0, 0, telescope ? 0.18 : 0.11]}>
          <cylinderGeometry args={[0.055, 0.055, 0.012, 24]} />
          <meshStandardMaterial {...materials.glass} />
        </mesh>
        <mesh position={[0, 0, telescope ? -0.18 : -0.11]}>
          <torusGeometry args={[0.09, 0.009, 8, 24]} />
          <meshStandardMaterial {...materials.gold} />
        </mesh>
      </group>
      {telescope && (
        <>
          <mesh position={[0, 0.23, -0.02]}>
            <boxGeometry args={[0.13, 0.08, 0.12]} />
            <meshStandardMaterial {...materials.gold} />
          </mesh>
          <mesh position={[0, 0.28, -0.02]}>
            <cylinderGeometry args={[0.035, 0.035, 0.1, 16]} />
            <meshStandardMaterial {...materials.dark} />
          </mesh>
        </>
      )}
      <mesh position={[-0.13, 0.12, 0.12]}>
        <sphereGeometry args={[0.025, 12, 12]} />
        <meshBasicMaterial color="#48dfff" />
      </mesh>
    </group>
  );
}

function ISSCompactModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.2, 0.18, 0.22]} />
        <meshStandardMaterial {...materials.structure} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.16, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.065, 0.065, 0.18, 16]} />
            <meshStandardMaterial color="#e0e7ed" metalness={0.86} roughness={0.28} />
          </mesh>
          <mesh position={[side * 0.23, 0, 0]}>
            <boxGeometry args={[0.45, 0.025, 0.025]} />
            <meshStandardMaterial {...materials.structure} />
          </mesh>
          <SolarWing position={[side * 0.52, 0, 0]} width={0.48} rows={4} columns={4} />
        </group>
      ))}
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.12, 16]} />
        <meshStandardMaterial {...materials.gold} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <torusGeometry args={[0.045, 0.008, 8, 20]} />
        <meshStandardMaterial {...materials.structure} />
      </mesh>
      <mesh position={[0, -0.13, 0.13]}>
        <sphereGeometry args={[0.025, 12, 12]} />
        <meshBasicMaterial color="#42eaff" />
      </mesh>
    </group>
  );
}

export function CatalogSatelliteModel({ noradId, scale = 1 }) {
  return (
    <group scale={scale} rotation={[0.28, 0.15, -0.18]}>
      {noradId === 25544 ? (
        <ISSCompactModel />
      ) : noradId === 20580 ? (
        <EarthObservationBus telescope />
      ) : noradId === 33591 ? (
        <CommunicationsBus />
      ) : (
        <EarthObservationBus />
      )}
    </group>
  );
}
