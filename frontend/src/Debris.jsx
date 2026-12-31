
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";

// ==========================================
// SIMULATED SPACE DEBRIS
// ==========================================

function DebrisObject({
  radius,
  speed,
  phase,
  inclination,
  size,
  type = "fragment",
}) {
  const debrisRef = useRef();
  const tumbleRef = useRef();

  const angle = useRef(phase);

  useFrame((state, delta) => {
    // Prevent large jumps if the browser briefly freezes
    const safeDelta = Math.min(delta, 0.05);

    angle.current += speed * safeDelta;

    if (debrisRef.current) {
      // Orbital movement
      debrisRef.current.position.set(
        radius * Math.cos(angle.current),
        radius * Math.sin(angle.current),
        0
      );

      // Face the direction of travel
      debrisRef.current.rotation.z =
        angle.current + Math.PI / 2;
    }

    // Independent tumbling motion
    if (tumbleRef.current) {
      tumbleRef.current.rotation.x += safeDelta * 0.7;
      tumbleRef.current.rotation.y += safeDelta * 0.9;
      tumbleRef.current.rotation.z += safeDelta * 0.35;
    }
  });

  return (
    <group rotation={[inclination, 0, inclination * 0.6]}>

      {/* ORBITAL PATH */}
      <mesh>
        <torusGeometry args={[radius, 0.0025, 5, 96]} />

        <meshBasicMaterial
          color="#ff795e"
          transparent
          opacity={0.22}
        />
      </mesh>

      {/* MOVING DEBRIS */}
      <group ref={debrisRef}>

        <group ref={tumbleRef}>

          {type === "fragment" && (
            <mesh>
              <dodecahedronGeometry args={[size, 0]} />

              <meshStandardMaterial
                color="#a7a9ad"
                metalness={0.75}
                roughness={0.82}
                emissive="#24100b"
              />
            </mesh>
          )}

          {type === "panel" && (
            <mesh>
              <boxGeometry
                args={[size * 2.5, size * 0.25, size * 1.4]}
              />

              <meshStandardMaterial
                color="#526b83"
                metalness={0.85}
                roughness={0.55}
                emissive="#101b2b"
              />
            </mesh>
          )}

          {type === "equipment" && (
            <mesh>
              <octahedronGeometry args={[size * 1.2, 0]} />

              <meshStandardMaterial
                color="#c0a77d"
                metalness={0.8}
                roughness={0.65}
                emissive="#30200d"
              />
            </mesh>
          )}

        </group>
      </group>
    </group>
  );
}

// ==========================================
// DEBRIS FIELD
// ==========================================

export default function Debris() {
  return (
    <group>

      <DebrisObject
        radius={2.35}
        speed={0.48}
        phase={0.5}
        inclination={0.4}
        size={0.045}
        type="fragment"
      />

      <DebrisObject
        radius={2.7}
        speed={-0.35}
        phase={2}
        inclination={0.9}
        size={0.06}
        type="panel"
      />

      <DebrisObject
        radius={3.05}
        speed={0.28}
        phase={4}
        inclination={1.2}
        size={0.04}
        type="equipment"
      />

      <DebrisObject
        radius={3.4}
        speed={-0.22}
        phase={1.5}
        inclination={0.65}
        size={0.055}
        type="fragment"
      />

      <DebrisObject
        radius={2.85}
        speed={0.4}
        phase={5}
        inclination={1.5}
        size={0.035}
        type="panel"
      />

      <DebrisObject
        radius={3.6}
        speed={0.18}
        phase={3}
        inclination={0.3}
        size={0.05}
        type="equipment"
      />

    </group>
  );
}
