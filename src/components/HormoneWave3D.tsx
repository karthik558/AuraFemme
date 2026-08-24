import { useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, MeshDistortMaterial, Sphere, Float, Html } from '@react-three/drei'
import * as THREE from 'three'

interface HormoneWaveProps {
  day: number
  cycleLength?: number
  ovulationDay?: number
  className?: string
  style?: React.CSSProperties
}

const labelStyle = {
  background: 'rgba(0, 0, 0, 0.4)',
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
  border: '1px solid rgba(255, 255, 255, 0.15)',
  borderRadius: '12px',
  padding: '0.5rem 0.75rem',
  color: '#fff',
  fontSize: '0.75rem',
  fontWeight: 600,
  textAlign: 'center' as const,
  pointerEvents: 'none' as const,
  whiteSpace: 'nowrap' as const,
  boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
  transform: 'translate3d(0, -40px, 0)'
}

function HormoneOrbs({ day, cycleLength = 28, ovulationDay = 14 }: HormoneWaveProps) {
  const estRef = useRef<THREE.Mesh>(null)
  const progRef = useRef<THREE.Mesh>(null)
  const lhRef = useRef<THREE.Mesh>(null)
  const fshRef = useRef<THREE.Mesh>(null)

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    if (estRef.current) estRef.current.rotation.x = t * 0.2
    if (progRef.current) progRef.current.rotation.y = t * 0.3
    if (lhRef.current) lhRef.current.rotation.z = t * 0.4
    if (fshRef.current) fshRef.current.rotation.x = t * 0.1
  })

  // Dynamic scaling logic based on actual cycle length
  // Estrogen peaks before ovulation
  const estScale = 0.8 + Math.max(0, Math.sin((day / ovulationDay) * Math.PI)) * 0.4
  // Progesterone peaks in luteal phase
  const progScale = day > ovulationDay ? 0.7 + Math.sin(((day - ovulationDay) / (cycleLength - ovulationDay)) * Math.PI) * 0.5 : 0.7
  // LH spikes at ovulation
  const lhScale = 0.5 + Math.exp(-Math.pow((day - ovulationDay) / 1.5, 2)) * 0.8
  // FSH minor bump early and at ovulation
  const fshScale = 0.6 + Math.exp(-Math.pow((day - ovulationDay) / 2, 2)) * 0.3

  return (
    <group>
      {/* Intense studio lighting for vibrant glass effect */}
      <ambientLight intensity={1.5} />
      <directionalLight position={[10, 20, 10]} intensity={3} color="#ffffff" />
      <directionalLight position={[-10, -10, -5]} intensity={1} color="#38bdf8" />
      <pointLight position={[0, 0, 5]} intensity={2} color="#fbbf24" />

      <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
        {/* Estrogen - Cyan/Blue */}
        <Sphere ref={estRef} args={[1, 64, 64]} position={[-1.2, 0, 0]} scale={estScale}>
          <MeshDistortMaterial color="#0ea5e9" attach="material" distort={0.5} speed={2.5} roughness={0.1} metalness={0.9} opacity={0.85} transparent />
          <Html center zIndexRange={[100, 0]}>
            <div style={labelStyle}>
              Estrogen
              <div style={{ fontSize: '0.65rem', opacity: 0.8, marginTop: '2px' }}>
                {(estScale * 100).toFixed(0)} pg/mL
              </div>
            </div>
          </Html>
        </Sphere>

        {/* Progesterone - Pink/Purple */}
        <Sphere ref={progRef} args={[1, 64, 64]} position={[1.2, 0, 0]} scale={progScale}>
          <MeshDistortMaterial color="#ec4899" attach="material" distort={0.4} speed={2} roughness={0.1} metalness={0.9} opacity={0.85} transparent />
          <Html center zIndexRange={[100, 0]}>
            <div style={labelStyle}>
              Progesterone
              <div style={{ fontSize: '0.65rem', opacity: 0.8, marginTop: '2px' }}>
                {(progScale * 10).toFixed(1)} ng/mL
              </div>
            </div>
          </Html>
        </Sphere>

        {/* LH - Vibrant Gold */}
        <Sphere ref={lhRef} args={[0.7, 48, 48]} position={[0, 1.2, 0]} scale={lhScale}>
          <MeshDistortMaterial color="#f59e0b" attach="material" distort={0.6} speed={3.5} roughness={0.1} metalness={0.9} opacity={0.9} transparent />
          <Html center zIndexRange={[100, 0]}>
            <div style={labelStyle}>
              LH
              <div style={{ fontSize: '0.65rem', opacity: 0.8, marginTop: '2px' }}>
                {(lhScale * 25).toFixed(0)} mIU/mL
              </div>
            </div>
          </Html>
        </Sphere>

        {/* FSH - Emerald Green */}
        <Sphere ref={fshRef} args={[0.7, 48, 48]} position={[0, -1.2, 0]} scale={fshScale}>
          <MeshDistortMaterial color="#10b981" attach="material" distort={0.3} speed={1.5} roughness={0.1} metalness={0.9} opacity={0.85} transparent />
          <Html center zIndexRange={[100, 0]}>
            <div style={labelStyle}>
              FSH
              <div style={{ fontSize: '0.65rem', opacity: 0.8, marginTop: '2px' }}>
                {(fshScale * 12).toFixed(1)} mIU/mL
              </div>
            </div>
          </Html>
        </Sphere>
      </Float>
    </group>
  )
}

export function HormoneWave3D(props: HormoneWaveProps) {
  return (
    <div className={props.className} style={{ width: '100%', height: '100%', minHeight: '300px', ...props.style }}>
      <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 2]}>
        <HormoneOrbs {...props} />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.8} maxPolarAngle={Math.PI / 1.5} minPolarAngle={Math.PI / 3} />
      </Canvas>
    </div>
  )
}
