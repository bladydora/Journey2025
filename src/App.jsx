import React, { useState, useEffect, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import Scene from './Scene'
import { useGameStore } from './store'
import { supabase } from './supabaseClient'
import './App.css'

const Leaderboard = React.lazy(() => import('./Leaderboard').then(m => ({ default: m.Leaderboard })))

function UIOverlay() {
  const gameStarted = useGameStore((state) => state.gameStarted)
  const puzzleCount = useGameStore((state) => state.puzzleCount)
  const totalPuzzles = useGameStore((state) => state.totalPuzzles)
  const isLetterModalOpen = useGameStore((state) => state.isLetterModalOpen)
  const isLeaderboardOpen = useGameStore((state) => state.isLeaderboardOpen)
  const shovels = useGameStore((state) => state.shovels)
  const maxShovels = useGameStore((state) => state.maxShovels)
  const score = useGameStore((state) => state.score)
  const showDigToast = useGameStore((state) => state.showDigToast)
  const lastDigValue = useGameStore((state) => state.lastDigValue)
  const startGame = useGameStore((state) => state.startGame)
  const resetGame = useGameStore((state) => state.resetGame)
  const closeLetterModal = useGameStore((state) => state.closeLetterModal)
  const triggerDig = useGameStore((state) => state.triggerDig)
  const hideDigToast = useGameStore((state) => state.hideDigToast)
  const setLeaderboardOpen = useGameStore((state) => state.setLeaderboardOpen)
  const deviceId = useGameStore((state) => state.deviceId)

  const [dailyLimitReached, setDailyLimitReached] = useState(false)
  const [checkingLimit, setCheckingLimit] = useState(true)

  // 检查每日限额
  useEffect(() => {
    async function checkDailyLimit() {
      if (!deviceId) {
        setCheckingLimit(false)
        return
      }

      try {
        // 获取今天的开始时间（00:00:00）
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const todayStart = today.toISOString()

        // 查询今天该 device_id 提交了多少次
        const { count, error } = await supabase
          .from('leaderboard')
          .select('*', { count: 'exact', head: true })
          .eq('device_id', deviceId)
          .gte('created_at', todayStart)

        if (error) {
          console.error('[DailyLimit] Failed to check limit:', error)
          // 如果查询失败，允许继续游戏（避免因为网络问题阻止用户）
          setDailyLimitReached(false)
        } else {
          // 限制：每天最多 1000 次（即最多上榜 1000 次）
          setDailyLimitReached((count || 0) >= 1000)
        }
      } catch (err) {
        console.error('[DailyLimit] Error:', err)
        setDailyLimitReached(false)
      } finally {
        setCheckingLimit(false)
      }
    }

    if (!gameStarted) {
      checkDailyLimit()
    }
  }, [deviceId, gameStarted])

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
    if (dailyLimitReached) {
      return
    }
    startGame()
    // Android 尝试全屏
    if (/Android/i.test(navigator.userAgent)) {
      requestFullscreen()
    }
  }

  const handleDig = () => {
    if (shovels <= 0) return
    triggerDig()
    // 简单的 toast 自动隐藏
    setTimeout(() => {
      hideDigToast()
    }, 1000)
  }

  if (!gameStarted) {
    return (
      <div className="start-screen">
        {checkingLimit ? (
          <div style={{ color: '#fff', marginBottom: '16px' }}>检查中...</div>
        ) : dailyLimitReached ? (
          <div style={{ color: '#fff', marginBottom: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '18px', marginBottom: '8px' }}>⚠️</div>
            <div>今日体力已耗尽，请明日再战</div>
          </div>
        ) : (
          <button className="start-button" onClick={handleStart}>
            开始
          </button>
        )}
      </div>
    )
  }

  return (
    <>
      {/* 顶部 HUD：拼图、铲子次数、当前得分 */}
      <div className="game-ui">
        <div className="hud-top">
          <div>拼图：{puzzleCount} / {totalPuzzles}</div>
          <div>剩余铲子：{shovels} / {maxShovels}</div>
          <div>当前积分：{score}</div>
        </div>
      </div>

      {/* 右下角铲子按钮 */}
      <button
        className="dig-button"
        onClick={handleDig}
        disabled={shovels <= 0}
      >
        <span style={{ fontSize: '24px' }}>⛏️</span>
      </button>

      {/* 挖掘得分提示 */}
      {showDigToast && (
        <div className="dig-toast">
          +{lastDigValue}
        </div>
      )}

      {/* 信件 Modal：拼图收集完成时解锁 */}
      {isLetterModalOpen && (
        <div className="envelope-screen">
          <div className="envelope">
            <div className="envelope-content">
              <h2>🎉 年终信件</h2>
              <p>2025年年终纪念</p>
              <div className="letter-content">
                <p>感谢这一年的陪伴与努力。</p>
                <p>愿新的一年，继续前行，收获满满！</p>
              </div>
              <button className="reset-button" onClick={closeLetterModal}>
                继续探索与挖宝
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 排行榜 Modal：仅在挖矿次数耗尽后弹出 */}
      {isLeaderboardOpen && (
        <div className="leaderboard-modal">
          <div
            className="leaderboard-panel"
            // 在排行榜容器内滑动时，阻止事件冒泡到全局 / Canvas，避免拦截原生滚动
            onTouchStart={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>本局结算</h2>
              <button
                onClick={() => setLeaderboardOpen(false)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '18px',
                  cursor: 'pointer'
                }}
              >
                ✕
              </button>
            </div>
            <div style={{ marginTop: '8px', marginBottom: '8px' }}>
              本局总分：{score}
            </div>
            <Suspense fallback={<div>排行榜加载中...</div>}>
              <Leaderboard />
            </Suspense>
            <button
              className="reset-button"
              style={{ marginTop: '12px' }}
              onClick={resetGame}
            >
              再来一局
            </button>
          </div>
        </div>
      )}
    </>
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

