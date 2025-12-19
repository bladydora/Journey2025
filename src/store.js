import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'

// 初始化 Device ID（如果不存在则生成并保存）
function initDeviceId() {
  if (typeof window === 'undefined') return null

  let deviceId = localStorage.getItem('device_id')
  if (!deviceId) {
    deviceId = uuidv4()
    localStorage.setItem('device_id', deviceId)
  }
  return deviceId
}

// 全局游戏状态（探索：拼图 + 挖矿：得分 + 用户指纹）
export const useGameStore = create((set, get) => ({
  // ========== 基础状态 ==========
  gameStarted: false,

  // 拼图收集
  puzzleCount: 0,
  totalPuzzles: 2,
  isLetterUnlocked: false, // 是否已经解锁信件
  isLetterModalOpen: false, // 信件 Modal 是否打开

  // 挖矿 & 计分
  score: 0,
  maxShovels: 10,
  shovels: 10, // 剩余铲子

  // 游戏结束 & 排行榜
  isGameOver: false,
  isLeaderboardOpen: false,

  // 挖掘请求信号 & 提示
  digSignal: 0, // 每点击一次铲子按钮 +1，由 Scene 响应
  lastDigValue: 0,
  showDigToast: false,

  // 设备指纹
  deviceId: initDeviceId(),

  // ========== 动作 ==========

  // 开始游戏
  startGame: () =>
    set(() => ({
      gameStarted: true
    })),

  // 收集拼图（仅解锁信件，不结束游戏）
  collectPuzzle: () =>
    set((state) => {
      const newCount = state.puzzleCount + 1
      if (newCount >= state.totalPuzzles) {
        return {
          puzzleCount: newCount,
          isLetterUnlocked: true,
          isLetterModalOpen: true
        }
      }
      return { puzzleCount: newCount }
    }),

  // 关闭信件 Modal
  closeLetterModal: () =>
    set(() => ({
      isLetterModalOpen: false
    })),

  // 触发一次挖掘请求（由 UI 调用，Scene 响应）
  triggerDig: () =>
    set((state) => {
      if (!state.gameStarted || state.isGameOver || state.shovels <= 0) {
        return state
      }
      return {
        digSignal: state.digSignal + 1
      }
    }),

  // Scene 根据玩家当前位置计算得分后，调用此函数应用结果
  applyDigResult: (value) =>
    set((state) => {
      if (state.shovels <= 0 || state.isGameOver) return state

      const remaining = state.shovels - 1
      const isGameOver = remaining <= 0

      return {
        score: state.score + (value || 0),
        shovels: remaining,
        lastDigValue: value || 0,
        showDigToast: true,
        isGameOver,
        isLeaderboardOpen: isGameOver
      }
    }),

  // 隐藏挖掘提示
  hideDigToast: () =>
    set(() => ({
      showDigToast: false
    })),

  // 手动打开 / 关闭排行榜
  setLeaderboardOpen: (open) =>
    set(() => ({
      isLeaderboardOpen: open
    })),

  // 重置当前局：不清除 deviceId 和 localStorage
  resetGame: () =>
    set((state) => ({
      gameStarted: false,
      puzzleCount: 0,
      isLetterUnlocked: false,
      isLetterModalOpen: false,
      score: 0,
      shovels: state.maxShovels,
      isGameOver: false,
      isLeaderboardOpen: false,
      digSignal: 0,
      lastDigValue: 0,
      showDigToast: false
    }))
}))

