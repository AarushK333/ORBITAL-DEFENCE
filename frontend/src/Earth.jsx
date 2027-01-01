
import { useRef } from "react";
import ISSTrail from "./ISSTrail";
import { useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  useTexture,
  Stars,
} from "@react-three/drei";
import * as THREE from "three";

import Orbitals from "./Orbitals";
import Debris from "./Debris";

// ==========================================
// ASTRONOMICAL SUN DIRECTION
// ==========================================

function calculateSunDirection(date) {
  const julianDate =
    date.getTime() / 86400000 + 2440587.5;

  const daysSinceJ2000 = julianDate - 2451545.0;

  const meanLongitude =
    (280.460 + 0.9856474 * daysSinceJ2000) % 360;

  const meanAnomaly =
    (357.528 + 0.9856003 * daysSinceJ2000) % 360;

  const anomalyRadians = THREE.MathUtils.degToRad(
    meanAnomaly
  );

  const eclipticLongitude =
    meanLongitude +
    1.915 * Math.sin(anomalyRadians) +
    0.020 * Math.sin(2 * anomalyRadians);

  const obliquity =
    23.439 - 0.0000004 * daysSinceJ2000;

  const longitudeRadians =
    THREE.MathUtils.degToRad(eclipticLongitude);

  const obliquityRadians =
    THREE.MathUtils.degToRad(obliquity);

  const rightAscension = Math.atan2(
    Math.cos(obliquityRadians) *
      Math.sin(longitudeRadians),
    Math.cos(longitudeRadians)
  );

  const declination = Math.asin(
    Math.sin(obliquityRadians) *
      Math.sin(longitudeRadians)
  );

  const x =
    Math.cos(declination) *
    Math.cos(rightAscension);

  const y =
    Math.cos(declination) *
    Math.sin(rightAscension);

  const z = Math.sin(declination);

  return new THREE.Vector3(x, z, -y).normalize();
}

// ==========================================
// ROTATING ANTENNA
// ==========================================

function RotatingAntenna({ children }) {
  const antennaRef = useRef();

  useFrame((state, delta) => {
    if (antennaRef.current) {
      antennaRef.current.rotation.y += delta * 0.25;
    }
  });

  return (
    <group ref={antennaRef} position={[0, 0, 0.09]}>
      {children}
    </group>
  );
}

// ==========================================
// ISS 3D MODEL
// ==========================================

function ISSModel({ position }) {
  if (!position?.eciPosition) return null;

  const { x, y, z } = position.eciPosition;

  const eciVector = new THREE.Vector3(x, z, -y);

  const radius =
    (eciVector.length() / 6371) * 2 + 0.035;

  const markerPosition = eciVector
    .normalize()
    .multiplyScalar(radius);

  const orientation = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    markerPosition.clone().normalize()
  );

  return (
    <group
      position={markerPosition}
      quaternion={orientation}
      scale={0.2925}
    >
      {/* CENTRAL STATION MODULE */}
      <mesh>
        <boxGeometry args={[0.11, 0.09, 0.16]} />
        <meshStandardMaterial
          color="#c7d0da"
          metalness={0.85}
          roughness={0.3}
        />
      </mesh>

      {/* LEFT PRESSURISED MODULE */}
      <mesh
        position={[-0.09, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <cylinderGeometry args={[0.035, 0.035, 0.13, 20]} />
        <meshStandardMaterial
          color="#d5dce4"
          metalness={0.9}
          roughness={0.28}
        />
      </mesh>

      {/* RIGHT PRESSURISED MODULE */}
      <mesh
        position={[0.09, 0, 0]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <cylinderGeometry args={[0.035, 0.035, 0.13, 20]} />
        <meshStandardMaterial
          color="#d5dce4"
          metalness={0.9}
          roughness={0.28}
        />
      </mesh>

      {/* MODULE METALLIC CONNECTOR BANDS */}
      {[-0.09, 0.09].map((x, i) => (
        <group
          key={`module-band-${i}`}
          position={[x, 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <mesh>
            <cylinderGeometry args={[0.037, 0.037, 0.012, 20]} />
            <meshStandardMaterial
              color="#8795a3"
              metalness={1}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* MODULE CONNECTORS */}
      <mesh position={[0, 0.065, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.035, 16]} />
        <meshStandardMaterial
          color="#929eaa"
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>

      {/* FORWARD DOCKING MODULE */}
      <mesh position={[0, 0.105, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.09, 16]} />
        <meshStandardMaterial
          color="#e0e5eb"
          metalness={0.8}
          roughness={0.3}
        />
      </mesh>

      {/* DOCKING PORT RING */}
      <mesh
        position={[0, 0.155, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.035, 0.007, 10, 24]} />
        <meshStandardMaterial
          color="#aebbc8"
          metalness={1}
          roughness={0.2}
        />
      </mesh>

      {/* DOCKING PORT INNER DETAIL */}
      <mesh position={[0, 0.153, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.008, 16]} />
        <meshStandardMaterial
          color="#667787"
          metalness={0.9}
          roughness={0.3}
        />
      </mesh>

      {/* MAIN STRUCTURAL TRUSS */}
      <mesh>
        <boxGeometry args={[0.62, 0.018, 0.018]} />
        <meshStandardMaterial
          color="#aeb9c5"
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>

      {/* LEFT THERMAL RADIATOR */}
      <mesh
        position={[-0.12, 0.075, 0.055]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <boxGeometry args={[0.14, 0.018, 0.065]} />
        <meshStandardMaterial
          color="#dce3e8"
          metalness={0.85}
          roughness={0.35}
        />
      </mesh>

      {/* RIGHT THERMAL RADIATOR */}
      <mesh
        position={[0.12, 0.075, 0.055]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <boxGeometry args={[0.14, 0.018, 0.065]} />
        <meshStandardMaterial
          color="#dce3e8"
          metalness={0.85}
          roughness={0.35}
        />
      </mesh>

      {/* DIAGONAL TRUSS SUPPORTS */}
      {[-0.24, -0.12, 0.12, 0.24].map((x, i) => (
        <mesh
          key={`truss-${i}`}
          position={[x, 0, 0.025]}
          rotation={[0, 0, i % 2 === 0 ? 0.6 : -0.6]}
        >
          <boxGeometry args={[0.012, 0.09, 0.012]} />
          <meshStandardMaterial
            color="#9baab8"
            metalness={0.95}
            roughness={0.25}
          />
        </mesh>
      ))}

      {/* TRUSS SUPPORTS */}
      {[-0.2, -0.1, 0.1, 0.2].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[0.012, 0.055, 0.012]} />
          <meshStandardMaterial
            color="#8998a8"
            metalness={0.8}
          />
        </mesh>
      ))}

      {/* LEFT SOLAR ARRAY SUPPORT */}
      <mesh position={[-0.34, 0, 0]}>
        <boxGeometry args={[0.025, 0.025, 0.025]} />
        <meshStandardMaterial
          color="#c5ccd4"
          metalness={0.8}
        />
      </mesh>

      {/* RIGHT SOLAR ARRAY SUPPORT */}
      <mesh position={[0.34, 0, 0]}>
        <boxGeometry args={[0.025, 0.025, 0.025]} />
        <meshStandardMaterial
          color="#c5ccd4"
          metalness={0.8}
        />
      </mesh>

      {/* LEFT SOLAR ARRAY */}
      {Array.from({ length: 5 }, (_, i) =>
        Array.from({ length: 3 }, (_, j) => (
          <mesh
            key={`left-${i}-${j}`}
            position={[
              -0.43 - i * 0.055,
              0,
              -0.062 + j * 0.062,
            ]}
          >
            <boxGeometry args={[0.05, 0.012, 0.058]} />
            <meshStandardMaterial
              color="#0756b5"
              metalness={0.65}
              roughness={0.25}
              emissive="#001b55"
              emissiveIntensity={0.25}
            />
          </mesh>
        ))
      )}

      {/* RIGHT SOLAR ARRAY */}
      {Array.from({ length: 5 }, (_, i) =>
        Array.from({ length: 3 }, (_, j) => (
          <mesh
            key={`right-${i}-${j}`}
            position={[
              0.43 + i * 0.055,
              0,
              -0.062 + j * 0.062,
            ]}
          >
            <boxGeometry args={[0.05, 0.012, 0.058]} />
            <meshStandardMaterial
              color="#0756b5"
              metalness={0.65}
              roughness={0.25}
              emissive="#001b55"
              emissiveIntensity={0.25}
            />
          </mesh>
        ))
      )}

      {/* ROTATING MAIN ANTENNA */}
      <RotatingAntenna>
        <mesh position={[0, 0.10, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.12, 8]} />
          <meshStandardMaterial
            color="#dce4eb"
            metalness={0.9}
          />
        </mesh>

        <group position={[0, 0.17, 0]} rotation={[0.5, 0, 0]}>
          <mesh rotation={[Math.PI, 0, 0]}>
            <sphereGeometry
              args={[0.045, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]}
            />
            <meshStandardMaterial
              color="#e3e8ed"
              metalness={0.85}
              roughness={0.25}
              side={THREE.DoubleSide}
            />
          </mesh>

          <mesh position={[0, 0, 0.035]}>
            <sphereGeometry args={[0.006, 12, 12]} />
            <meshStandardMaterial
              color="#00cfff"
              emissive="#006688"
            />
          </mesh>
        </group>
      </RotatingAntenna>

      {/* SECOND SMALL ANTENNA */}
      <mesh position={[0.13, 0.08, -0.06]}>
        <cylinderGeometry args={[0.0025, 0.0025, 0.09, 8]} />
        <meshStandardMaterial color="#dce4eb" />
      </mesh>

      {/* SECOND DISH */}
      <mesh
        position={[0.13, 0.13, -0.06]}
        rotation={[0.5, 0, 0.4]}
      >
        <sphereGeometry
          args={[0.025, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]}
        />
        <meshStandardMaterial
          color="#dce4eb"
          metalness={0.9}
          roughness={0.25}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* LEFT NAVIGATION LIGHT */}
      <mesh position={[-0.36, 0.025, 0]}>
        <sphereGeometry args={[0.012, 12, 12]} />
        <meshBasicMaterial color="#ff3030" toneMapped={false} />
      </mesh>

      {/* RIGHT NAVIGATION LIGHT */}
      <mesh position={[0.36, 0.025, 0]}>
        <sphereGeometry args={[0.012, 12, 12]} />
        <meshBasicMaterial color="#00ff88" toneMapped={false} />
      </mesh>

      {/* TRACKING LIGHT */}
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.014, 12, 12]} />
        <meshBasicMaterial color="#00eaff" />
      </mesh>
    </group>
  );
}

// ==========================================
// EARTH PLANET
// ==========================================

function Planet({
  issPosition,
  earthRotation,
  earthMode,
  trackingMode,
}) {
  const earthGroupRef = useRef();
  const cloudGroupRef = useRef();

  const nightMaterialRef = useRef();
  const atmosphereMaterialRef = useRef();

  const sunDirectionRef = useRef(
    calculateSunDirection(new Date())
  );

  const lastSunUpdateRef = useRef(Date.now());

  const earthTexture = useTexture("/textures/earth.jpg");
  const cloudTexture = useTexture("/textures/earth-clouds.jpg");
  const nightTexture = useTexture("/textures/earth-night.jpg");

  useFrame((state, delta) => {
    if (!earthGroupRef.current) return;

    // EARTH ROTATION
    if (earthMode === "DEMO") {
      earthGroupRef.current.rotation.y += delta * 0.15;
    } else if (Number.isFinite(earthRotation)) {
      earthGroupRef.current.rotation.y = -earthRotation;
    }

    // CLOUD MOVEMENT
    if (cloudGroupRef.current) {
      cloudGroupRef.current.rotation.y +=
        delta * (earthMode === "DEMO" ? 0.04 : 0.0005);
    }

    // UPDATE SUN DIRECTION EVERY 60 SECONDS
    const currentTime = Date.now();

    if (currentTime - lastSunUpdateRef.current >= 60000) {
      sunDirectionRef.current.copy(
        calculateSunDirection(new Date())
      );

      lastSunUpdateRef.current = currentTime;

      // UPDATE SHADER UNIFORMS ONLY WHEN SUN DIRECTION CHANGES
      if (nightMaterialRef.current) {
        nightMaterialRef.current.uniforms.sunDirection.value.copy(
          sunDirectionRef.current
        );
      }

      if (atmosphereMaterialRef.current) {
        atmosphereMaterialRef.current.uniforms.sunDirection.value.copy(
          sunDirectionRef.current
        );
      }
    }
  });

  return (
    <group>
      <group ref={earthGroupRef}>

        {/* EARTH SURFACE */}
        <mesh>
          <sphereGeometry args={[2, 96, 96]} />
          <meshStandardMaterial
            map={earthTexture}
            roughness={1}
            metalness={0}
          />
        </mesh>

        {/* ANIMATED CLOUD LAYER */}
        <group ref={cloudGroupRef}>
          <mesh>
            <sphereGeometry args={[2.012, 96, 96]} />
            <meshStandardMaterial
              color="white"
              alphaMap={cloudTexture}
              transparent
              opacity={0.65}
              depthWrite={false}
              roughness={1}
            />
          </mesh>
        </group>

        {/* EARTH NIGHT LIGHTS */}
        <mesh>
          <sphereGeometry args={[2.009, 96, 96]} />

          <shaderMaterial
            ref={nightMaterialRef}
            uniforms={{
              nightMap: { value: nightTexture },
              sunDirection: {
                value: sunDirectionRef.current.clone(),
              },
            }}
            vertexShader={`
              varying vec2 vUv;
              varying vec3 vWorldNormal;

              void main() {
                vUv = uv;

                vWorldNormal = normalize(
                  mat3(modelMatrix) * normal
                );

                gl_Position =
                  projectionMatrix *
                  modelViewMatrix *
                  vec4(position, 1.0);
              }
            `}
            fragmentShader={`
              uniform sampler2D nightMap;
              uniform vec3 sunDirection;

              varying vec2 vUv;
              varying vec3 vWorldNormal;

              void main() {
                vec3 nightColor = texture2D(
                  nightMap,
                  vUv
                ).rgb;

                float brightness = max(
                  max(nightColor.r, nightColor.g),
                  nightColor.b
                );

                float cityLights = smoothstep(
                  0.08,
                  0.25,
                  brightness
                );

                float nightSide = 1.0 - smoothstep(
                  -0.12,
                  0.08,
                  dot(
                    normalize(vWorldNormal),
                    normalize(sunDirection)
                  )
                );

                float intensity =
                  cityLights * nightSide * 2.0;

                gl_FragColor = vec4(
                  nightColor * intensity,
                  cityLights * nightSide
                );
              }
            `}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

        {/* SUN-REACTIVE EARTH ATMOSPHERE */}
        <mesh scale={1.045}>
          <sphereGeometry args={[2, 64, 64]} />

          <shaderMaterial
            ref={atmosphereMaterialRef}
            uniforms={{
              sunDirection: {
                value: sunDirectionRef.current.clone(),
              },
            }}
            vertexShader={`
              varying vec3 vNormal;
              varying vec3 vViewDirection;

              void main() {
                vec4 worldPosition =
                  modelMatrix * vec4(position, 1.0);

                vNormal = normalize(
                  mat3(modelMatrix) * normal
                );

                vViewDirection = normalize(
                  cameraPosition - worldPosition.xyz
                );

                gl_Position =
                  projectionMatrix *
                  viewMatrix *
                  worldPosition;
              }
            `}
            fragmentShader={`
              uniform vec3 sunDirection;

              varying vec3 vNormal;
              varying vec3 vViewDirection;

              void main() {
                vec3 normal = normalize(vNormal);
                vec3 viewDirection = normalize(vViewDirection);
                vec3 sun = normalize(sunDirection);

                float rim = pow(
                  1.0 - abs(dot(normal, viewDirection)),
                  3.0
                );

                float sunlight = max(
                  dot(normal, sun),
                  0.0
                );

                float dayGlow = mix(
                  0.25,
                  1.0,
                  sunlight
                );

                vec3 atmosphereColor = vec3(
                  0.12,
                  0.48,
                  1.0
                );

                vec3 finalColor =
                  atmosphereColor * dayGlow;

                gl_FragColor = vec4(
                  finalColor,
                  rim * 0.65
                );
              }
            `}
            transparent
            blending={THREE.AdditiveBlending}
            side={THREE.BackSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>

      </group>

      {/* INDEPENDENT ISS POSITION — REAL TRACKING VIEW */}
      {trackingMode === "REAL" && <ISSModel position={issPosition} />}
    </group>
  );
}

// ==========================================
// MAIN EARTH COMPONENT
// ==========================================

export default function Earth({
  onSelect,
  activeManeuver,
  issPosition,
  earthRotation,
  earthMode,
  issOmm,
  realSatellites = [],
  realDebris = [],
  onRealSatelliteSelect,
  trackingMode = "REAL",
}) {
  return (
    <>
      {/* SPACE BACKGROUND */}
      <color attach="background" args={["#020814"]} />

      {/* LIGHTING */}
      <ambientLight intensity={0.8} />

      <directionalLight
        position={[5, 3, 5]}
        intensity={2.2}
      />

      {/* STARS */}
      <Stars
        radius={100}
        depth={50}
        count={2500}
        factor={4}
        fade
      />

      {/* EARTH AND ISS */}
      <Planet
        issPosition={issPosition}
        earthRotation={earthRotation}
        earthMode={earthMode}
        trackingMode={trackingMode}
      />

      {/* ISS ORBITAL TRAJECTORY */}
      {trackingMode === "REAL" && <ISSTrail omm={issOmm} />}

      {/* SELECT THE REAL CATALOGUE OR THE ORIGINAL SIMULATION */}
      <Orbitals
        onSelect={onSelect}
        activeManeuver={activeManeuver}
        realSatellites={realSatellites}
        realDebris={realDebris}
        onRealSatelliteSelect={onRealSatelliteSelect}
        trackingMode={trackingMode}
      />

      {/* SIMULATED DEBRIS IS KEPT OUT OF THE REAL TRACKING VIEW */}
      {trackingMode === "SIMULATION" && <Debris />}

      {/* CAMERA CONTROLS */}
      <OrbitControls
        enablePan={false}
        enableZoom={true}
        minDistance={3.2}
        maxDistance={9}
        rotateSpeed={0.5}
      />
    </>
  );
}
