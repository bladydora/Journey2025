import { create } from 'zustand'

export const useGameStore = create((set) => ({
  gameStarted: false,
  puzzleCount: 0,
  totalPuzzles: 2,
  showEnvelope: false,
  startGame: () => set({ gameStarted: true }),
  collectPuzzle: () => set((state) => {
    const newCount = state.puzzleCount + 1
    if (newCount >= state.totalPuzzles) {
      return { puzzleCount: newCount, showEnvelope: true }
    }
    return { puzzleCount: newCount }
  }),
  resetGame: () => set({ 
    gameStarted: false, 
    puzzleCount: 0, 
    showEnvelope: false 
  })
}))

