import { useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import Scene from './Scene'
import { useGameStore } from './store'
import './App.css'

function UIOverlay() {
  const gameStarted = useGameStore((state) => state.gameStarted)
  const puzzleCount = useGameStore((state) => state.puzzleCount)
  const totalPuzzles = useGameStore((state) => state.totalPuzzles)
  const showEnvelope = useGameStore((state) => state.showEnvelope)
  const startGame = useGameStore((state) => state.startGame)
  const resetGame = useGameStore((state) => state.resetGame)

  // 全屏处理（Android）
  const requestFullscreen = () => {
    const element = document.documentElement
    if (element.requestFullscreen) {
      element.requestFullscreen().catch(() => {})
    } else if (element.webkitRequestFullscreen) {
      element.webkitRequestFullscreen()
    } else if (element.mozRequestFullScreen) {
      element.mozRequestFullScreen()
    }
  }

  const handleStart = () => {
    startGame()
    // Android 尝试全屏
    if (/Android/i.test(navigator.userAgent)) {
      requestFullscreen()
    }
  }

  if (!gameStarted) {
    return (
      <div className="start-screen">
        <button className="start-button" onClick={handleStart}>
          开始
        </button>
      </div>
    )
  }

  if (showEnvelope) {
    return (
      <div className="envelope-screen">
        <div className="envelope">
          <div className="envelope-content">
            <h2>🎉 恭喜完成！</h2>
            <p>2025年年终纪念</p>
            <div className="letter-content">
              <p>感谢这一年的陪伴与努力。</p>
              <p>愿新的一年，继续前行，收获满满！</p>
            </div>
            <button className="reset-button" onClick={resetGame}>
              重新开始
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="game-ui">
      <div className="puzzle-counter">
        拼图: {puzzleCount} / {totalPuzzles}
      </div>
    </div>
  )
}

function GameCanvas() {
  return (
    <Canvas
      camera={{ position: [0, 15, 15], fov: 50 }}
      gl={{ antialias: true, alpha: false }}
      style={{ background: '#87CEEB' }}
    >
      <Scene />
    </Canvas>
  )
}

export default function App() {
  return (
    <div className="app">
      <GameCanvas />
      <UIOverlay />
    </div>
  )
}

