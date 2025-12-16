import { useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useGameStore } from './store'

const Player = forwardRef(({ position, targetPosition }, ref) => {
  const meshRef = useRef()
  const speed = 3 // 移动速度

  // 暴露玩家位置给父组件
  useImperativeHandle(ref, () => ({
    getPosition: () => meshRef.current?.position.clone() || new THREE.Vector3(0, 0.5, 0)
  }))

  useFrame((state, delta) => {
    if (!meshRef.current) return

    const currentPos = meshRef.current.position
    const targetPos = targetPosition.current

    // 计算距离
    const distance = currentPos.distanceTo(targetPos)

    if (distance > 0.1) {
      // 使用 lerp 平滑移动
      currentPos.lerp(targetPos, speed * delta)
      
      // 让玩家朝向目标位置
      const direction = new THREE.Vector3()
        .subVectors(targetPos, currentPos)
        .normalize()
      
      if (direction.length() > 0) {
        meshRef.current.lookAt(
          currentPos.x + direction.x,
          currentPos.y,
          currentPos.z + direction.z
        )
      }
    }
  })

  return (
    <mesh ref={meshRef} position={position}>
      <boxGeometry args={[0.8, 1, 0.8]} />
      <meshStandardMaterial color="red" />
    </mesh>
  )
})

function Puzzle({ position, id, playerRef }) {
  const meshRef = useRef()
  const collectPuzzle = useGameStore((state) => state.collectPuzzle)
  const [collected, setCollected] = useState(false)

  useFrame(() => {
    if (meshRef.current && !collected) {
      meshRef.current.rotation.y += 0.01
      meshRef.current.position.y = 0.5 + Math.sin(Date.now() * 0.003) * 0.2
    }
  })

  // 检查玩家是否收集到拼图
  useFrame(() => {
    if (collected || !playerRef?.current) return
    
    const playerPos = playerRef.current.getPosition()
    const puzzlePos = new THREE.Vector3(position[0], position[1], position[2])
    const distance = playerPos.distanceTo(puzzlePos)
    
    if (distance < 1.5) {
      setCollected(true)
      collectPuzzle()
    }
  })

  if (collected) return null

  return (
    <mesh ref={meshRef} position={position}>
      <boxGeometry args={[0.6, 0.6, 0.6]} />
      <meshStandardMaterial color="gold" emissive="yellow" emissiveIntensity={0.5} />
    </mesh>
  )
}

export default function Scene() {
  const targetPosition = useRef(new THREE.Vector3(0, 0.5, 0))
  const playerRef = useRef()
  const playerInitialPos = [0, 0.5, 0]

  // 点击地面移动
  const handleGroundClick = (e) => {
    e.stopPropagation()
    const point = e.point
    targetPosition.current.set(point.x, 0.5, point.z)
  }

  return (
    <>
      {/* 环境光和平行光 */}
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 10, 5]} intensity={1} />

      {/* 地面 */}
      <mesh 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, 0, 0]}
        onClick={handleGroundClick}
        onPointerDown={(e) => {
          // 移动端触摸事件
          if (e.pointerType === 'touch') {
            handleGroundClick(e)
          }
        }}
      >
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="green" />
      </mesh>

      {/* 玩家 */}
      <Player 
        ref={playerRef}
        position={playerInitialPos}
        targetPosition={targetPosition}
      />

      {/* 拼图位置 */}
      <Puzzle position={[5, 0.5, 5]} id={1} playerRef={playerRef} />
      <Puzzle position={[-5, 0.5, -5]} id={2} playerRef={playerRef} />
    </>
  )
}

