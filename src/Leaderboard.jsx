import React, { useEffect, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { supabase } from './supabaseClient'
import { useGameStore } from './store'

// 一些简单的汽车行业调侃文案，根据得分区间选择
const AUTO_COMMENTS = [
  { min: 0, max: 50, text: '这盘销量，要不你先从卖车模练起？' },
  { min: 51, max: 100, text: '还不错，再优化下"产品力"和"价格力"就能上车展了。' },
  { min: 101, max: 200, text: '看来你已经掌握了KPI 和 KPI 以外的东西。' },
  { min: 201, max: 999999, text: '这战绩，车圈要给你颁个"年度卷王"勋章。' }
]

function pickAutoComment(score) {
  const item =
    AUTO_COMMENTS.find((c) => score >= c.min && score <= c.max) ||
    AUTO_COMMENTS[AUTO_COMMENTS.length - 1]
  return item.text
}

// 格式化时间 HH:mm
function formatTime(date = new Date()) {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

// 排行榜 + 海报生成组件
export function Leaderboard() {
  const storeScore = useGameStore((s) => s.score)
  const deviceId = useGameStore((s) => s.deviceId)

  // 如果你暂时没有真实评分逻辑，就用固定值兜底
  const score = storeScore > 0 ? storeScore : 100

  // 从 localStorage 读取保存的昵称
  const [savedNickname, setSavedNickname] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('saved_nickname') || ''
    }
    return ''
  })

  const [nickname, setNickname] = useState(savedNickname)
  const [company, setCompany] = useState('')
  const [showNicknameModal, setShowNicknameModal] = useState(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const [posterImg, setPosterImg] = useState(null)
  const [generating, setGenerating] = useState(false)

  const posterRef = useRef(null)
  const watermarkRef = useRef(null)

  const myComment = pickAutoComment(score)
  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://example.com'

  // 获取 device_id 后4位
  const deviceIdSuffix = deviceId ? deviceId.slice(-4) : '????'

  async function fetchLeaderboard() {
    setLoading(true)
    setError(null)

    const { data, error } = await supabase
      .from('leaderboard')
      .select('nickname, score, company, comment')
      .order('score', { ascending: false })
      .limit(100)

    if (error) {
      console.error('[Leaderboard] Failed to fetch leaderboard:', error)
      setError('排行榜加载失败，请稍后重试')
    } else {
      setEntries(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    fetchLeaderboard()

    // 如果有保存的昵称，自动提交；否则显示输入框
    if (savedNickname) {
      // 延迟一下，等排行榜加载完成
      setTimeout(() => {
        handleAutoSubmit()
      }, 500)
    } else {
      setShowNicknameModal(true)
    }
  }, [])

  // 自动提交（有保存的昵称时）
  async function handleAutoSubmit() {
    if (!savedNickname || !deviceId) return

    setLoading(true)
    setError(null)

    const payload = {
      nickname: savedNickname.trim(),
      score,
      company: company.trim() || null,
      comment: myComment,
      device_id: deviceId
    }

    const { error } = await supabase.from('leaderboard').insert(payload)

    if (error) {
      console.error('[Leaderboard] Failed to insert score:', error)
      let errorMessage = '提交失败：'
      if (error.code === 'PGRST116') {
        errorMessage += '表 "leaderboard" 不存在，请先在 Supabase 创建该表'
      } else if (error.code === '23505') {
        errorMessage += '该昵称已存在，请换一个昵称'
      } else if (error.code === '42501') {
        errorMessage += '权限不足，请检查 Supabase RLS 策略设置'
      } else if (error.message) {
        errorMessage += error.message
      } else {
        errorMessage += '请检查控制台查看详细错误信息'
      }
      setError(errorMessage)
      setShowNicknameModal(true) // 如果自动提交失败，显示输入框
    } else {
      setHasSubmitted(true)
      await fetchLeaderboard()
    }

    setLoading(false)
  }

  // 手动提交（用户输入昵称后）
  async function handleSubmit(e) {
    e.preventDefault()
    if (!nickname.trim()) {
      alert('请输入昵称')
      return
    }

    // 保存昵称到 localStorage
    localStorage.setItem('saved_nickname', nickname.trim())
    setSavedNickname(nickname.trim())
    setShowNicknameModal(false)

    setLoading(true)
    setError(null)

    const payload = {
      nickname: nickname.trim(),
      score,
      company: company.trim() || null,
      comment: myComment,
      device_id: deviceId
    }

    const { error } = await supabase.from('leaderboard').insert(payload)

    if (error) {
      console.error('[Leaderboard] Failed to insert score:', error)
      let errorMessage = '提交失败：'
      if (error.code === 'PGRST116') {
        errorMessage += '表 "leaderboard" 不存在，请先在 Supabase 创建该表'
      } else if (error.code === '23505') {
        errorMessage += '该昵称已存在，请换一个昵称'
      } else if (error.code === '42501') {
        errorMessage += '权限不足，请检查 Supabase RLS 策略设置'
      } else if (error.message) {
        errorMessage += error.message
      } else {
        errorMessage += '请检查控制台查看详细错误信息'
      }
      setError(errorMessage)
    } else {
      setHasSubmitted(true)
      await fetchLeaderboard()
    }

    setLoading(false)
  }

  async function handleGeneratePoster() {
    if (!posterRef.current) return
    setGenerating(true)
    try {
      // 动态加载 html2canvas，避免首页首屏加载过大
      const { default: html2canvas } = await import('html2canvas')
      const canvas = await html2canvas(posterRef.current, {
        backgroundColor: '#ffffff',
        scale: window.devicePixelRatio || 2
      })

      // 在 canvas 上添加水印
      const ctx = canvas.getContext('2d')
      const watermarkText = `ID: ${deviceIdSuffix} | ${formatTime()}`
      ctx.font = '10px Arial'
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
      ctx.textAlign = 'right'
      ctx.textBaseline = 'bottom'
      ctx.fillText(watermarkText, canvas.width - 8, canvas.height - 8)

      const dataUrl = canvas.toDataURL('image/png')
      setPosterImg(dataUrl)
    } catch (err) {
      console.error('[Poster] Failed to generate image', err)
      alert('生成图片失败，请稍后重试')
    } finally {
      setGenerating(false)
    }
  }

  const myRank =
    entries.findIndex((e) => e.nickname === (savedNickname || nickname) && e.score === score) + 1 || null

  return (
    <div style={{ padding: '16px', color: '#222' }}>
      <h2>全服 Top 100 排行榜</h2>

      {/* 昵称输入 Modal（如果没有保存的昵称） */}
      {showNicknameModal && !hasSubmitted && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '24px',
              borderRadius: '12px',
              maxWidth: '400px',
              width: '90%'
            }}
          >
            <h3 style={{ marginTop: 0 }}>请输入你的昵称</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '12px' }}>
                <label>
                  昵称（必填）：
                  <input
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="请输入你的昵称"
                    style={{
                      width: '100%',
                      marginTop: '4px',
                      padding: '8px',
                      borderRadius: '4px',
                      border: '1px solid #ddd'
                    }}
                    autoFocus
                  />
                </label>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label>
                  公司（选填）：
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="例如：XX汽车 / XX科技"
                    style={{
                      width: '100%',
                      marginTop: '4px',
                      padding: '8px',
                      borderRadius: '4px',
                      border: '1px solid #ddd'
                    }}
                  />
                </label>
              </div>
              <div style={{ marginBottom: '12px', fontSize: '14px', color: '#666' }}>
                本局得分：{score}
              </div>
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    // 如果用户关闭，仍然可以继续查看排行榜
                    setShowNicknameModal(false)
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    border: '1px solid #ddd',
                    background: '#fff',
                    cursor: 'pointer'
                  }}
                >
                  稍后提交
                </button>
                <button
                  type="submit"
                  disabled={loading || !nickname.trim()}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '4px',
                    border: 'none',
                    background: '#007bff',
                    color: '#fff',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    opacity: loading || !nickname.trim() ? 0.6 : 1
                  }}
                >
                  {loading ? '提交中...' : '提交成绩并上榜'}
                </button>
              </div>
              {error && (
                <div style={{ marginTop: '12px', color: 'red', fontSize: '14px' }}>
                  {error}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* 提交成功提示 */}
      {hasSubmitted && (
        <div
          style={{
            margin: '12px 0',
            padding: '12px',
            borderRadius: '8px',
            background: '#d4edda',
            color: '#155724',
            border: '1px solid #c3e6cb'
          }}
        >
          ✅ 成绩已成功提交！你的昵称：{savedNickname || nickname}
        </div>
      )}

      {/* 排行榜表格 */}
      {loading && entries.length === 0 && <div>排行榜加载中...</div>}
      {!loading && !entries.length && (
        <div>当前还没有玩家上榜，快来成为第一名！</div>
      )}

      {entries.length > 0 && (
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '8px',
            fontSize: '14px'
          }}
        >
          <thead
            style={{
              position: 'sticky',
              top: 0,
              background: '#f9fafb',
              zIndex: 1
            }}
          >
            <tr>
              <th style={{ textAlign: 'left', padding: '8px' }}>名次</th>
              <th style={{ textAlign: 'left', padding: '8px' }}>昵称</th>
              <th style={{ textAlign: 'left', padding: '8px' }}>公司</th>
              <th style={{ textAlign: 'right', padding: '8px' }}>总价值</th>
              <th style={{ textAlign: 'left', padding: '8px' }}>评语</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((item, index) => (
              <tr key={`${item.nickname}-${index}`}>
                <td style={{ padding: '8px' }}>{index + 1}</td>
                <td style={{ padding: '8px' }}>{item.nickname}</td>
                <td style={{ padding: '8px' }}>{item.company || '-'}</td>
                <td style={{ padding: '8px', textAlign: 'right' }}>{item.score}</td>
                <td style={{ padding: '8px' }}>{item.comment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* 隐藏或离屏的"海报内容"区域（用来截图） */}
      <div
        ref={posterRef}
        style={{
          position: 'absolute',
          left: '-9999px',
          top: 0,
          width: '360px',
          padding: '16px',
          boxSizing: 'border-box',
          background: '#ffffff',
          color: '#222',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
          borderRadius: '16px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
        }}
      >
        <h3 style={{ marginTop: 0, marginBottom: '8px' }}>我的 2025 战报</h3>
        <div style={{ marginBottom: '8px', fontSize: '14px' }}>
          昵称：{savedNickname || nickname || '神秘车神'}
        </div>
        <div style={{ marginBottom: '8px', fontSize: '14px' }}>
          公司：{company || '未填写'}
        </div>
        <div style={{ marginBottom: '8px', fontSize: '16px', fontWeight: 'bold' }}>
          得分：{score}
          {myRank ? `（当前排名：第 ${myRank} 名）` : ''}
        </div>
        <div style={{ marginBottom: '12px', fontSize: '13px', lineHeight: 1.5 }}>
          「{myComment}」
        </div>
        <div style={{ marginBottom: '8px', fontSize: '12px' }}>扫码继续挑战：</div>
        <QRCodeCanvas value={currentUrl} size={96} includeMargin />
        <div style={{ marginTop: '12px', fontSize: '11px', color: '#777' }}>
          长按保存图片，晒一晒你的车圈战绩。
        </div>
        {/* 水印文字（会在 html2canvas 时被绘制到图片上） */}
        <div
          ref={watermarkRef}
          style={{
            position: 'absolute',
            bottom: '8px',
            right: '8px',
            fontSize: '10px',
            color: 'rgba(0, 0, 0, 0.3)',
            fontFamily: 'Arial, sans-serif'
          }}
        >
          ID: {deviceIdSuffix} | {formatTime()}
        </div>
      </div>

      {/* 生成海报按钮 + 展示图片 */}
      {hasSubmitted && (
        <div style={{ marginTop: '16px' }}>
          <button
            onClick={handleGeneratePoster}
            disabled={generating}
            style={{
              padding: '10px 20px',
              borderRadius: '8px',
              border: 'none',
              background: '#007bff',
              color: '#fff',
              cursor: generating ? 'not-allowed' : 'pointer',
              fontSize: '14px'
            }}
          >
            {generating ? '生成中...' : '生成战报海报'}
          </button>
        </div>
      )}

      {posterImg && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999
          }}
        >
          <img
            src={posterImg}
            alt="战报海报"
            style={{
              maxWidth: '90vw',
              maxHeight: '70vh',
              borderRadius: '16px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
            }}
          />
          <div
            style={{
              marginTop: '12px',
              color: '#fff',
              fontSize: '14px',
              textAlign: 'center'
            }}
          >
            长按保存图片分享到朋友圈
          </div>
          <button
            style={{
              marginTop: '12px',
              padding: '6px 16px',
              borderRadius: '999px',
              border: 'none',
              background: '#ffffff',
              color: '#222',
              cursor: 'pointer'
            }}
            onClick={() => setPosterImg(null)}
          >
            关闭
          </button>
        </div>
      )}
    </div>
  )
}
