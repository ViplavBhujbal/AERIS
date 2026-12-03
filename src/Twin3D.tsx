import { Canvas } from '@react-three/fiber';
import { OrbitControls, Line, Grid } from '@react-three/drei';
import type { Reading } from './types';

const DEMO_CENTER: [number, number] = [45.0, 10.0];
const SCALE = 2000; // degrees -> scene units

function toScene(lat: number, lon: number, alt = 0): [number, number, number] {
  return [(lon - DEMO_CENTER[1]) * SCALE, alt / 5, -(lat - DEMO_CENTER[0]) * SCALE];
}

export default function Twin3D({ history, latest }: { history: Reading[]; latest: Reading | null }) {
  const trail = history.map((r) => toScene(r.drone.lat, r.drone.lon, r.drone.alt));
  const drone = latest ? toScene(latest.drone.lat, latest.drone.lon, latest.drone.alt) : null;
  const hs = latest?.analysis.hotspot_center;
  const hsPos = hs ? toScene(hs[0], hs[1], 0) : null;
  return (
    <Canvas camera={{ position: [60, 60, 60], fov: 45 }}>
      <ambientLight intensity={0.6} />
      <pointLight position={[30, 50, 30]} intensity={1} />
      <Grid args={[400, 400]} cellColor="#164e63" sectionColor="#0e7490" fadeDistance={200} position={[0, -0.1, 0]} />
      {trail.length > 1 && <Line points={trail} color="#22d3ee" lineWidth={2} />}
      {drone && (
        <mesh position={drone}>
          <sphereGeometry args={[1.2, 16, 16]} />
          <meshStandardMaterial color="#2dd4bf" emissive="#0f766e" />
        </mesh>
      )}
      {hsPos && (
        <mesh position={[hsPos[0], 2, hsPos[2]]}>
          <sphereGeometry args={[4, 16, 16]} />
          <meshStandardMaterial color="#ef4444" transparent opacity={0.45} />
        </mesh>
      )}
      <OrbitControls makeDefault />
    </Canvas>
  );
}
