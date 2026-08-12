import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { addScore, getLevel } from '../storage'
import type { Level, ScoreRecord } from '../types'
import { calcScore, createId, formatTime, shuffleBoard } from '../utils'

export default function PlayPage() {
  const { id } = useParams<{ id: string }>()
  const [level, setLevel] = useState<Level | null>(null)
  const [loadError, setLoadError] = useState('')
  const [board, setBoard] = useState<number[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [won, setWon] = useState(false)
  const [lastScore, setLastScore] = useState<ScoreRecord | null>(null)
  const dragFrom = useRef<number | null>(null)
  /** 防止 StrictMode 或重复渲染导致同一局写入多次得分 */
  const settlingRef = useRef(false)

  const solved = useMemo(
    () => board.length > 0 && board.every((v, i) => v === i),
    [board],
  )

  const startGame = useCallback((size: number) => {
    settlingRef.current = false
    setBoard(shuffleBoard(size))
    setSelected(null)
    setMoves(0)
    setStartedAt(null)
    setElapsed(0)
    setWon(false)
    setLastScore(null)
    dragFrom.current = null
  }, [])

  useEffect(() => {
    if (!id) return
    getLevel(id).then((lv) => {
      if (!lv) {
        setLoadError('找不到这个关卡')
        return
      }
      setLevel(lv)
      startGame(lv.gridSize)
    })
  }, [id, startGame])

  // 计时：开始拼图后每秒刷新
  useEffect(() => {
    if (startedAt == null || won) return
    const tick = () => setElapsed(Date.now() - startedAt)
    tick()
    const t = window.setInterval(tick, 250)
    return () => clearInterval(t)
  }, [startedAt, won])

  // 通关结算
  useEffect(() => {
    if (!level || !solved || won || startedAt == null || settlingRef.current) return
    settlingRef.current = true
    const timeMs = Date.now() - startedAt
    const score = calcScore(level.gridSize, timeMs, moves)
    const record: ScoreRecord = {
      id: createId(),
      score,
      timeMs,
      moves,
      completedAt: Date.now(),
    }
    setWon(true)
    setElapsed(timeMs)
    setLastScore(record)
    void addScore(level.id, record).then(setLevel)
  }, [solved, won, level, startedAt, moves])

  function ensureStarted() {
    if (startedAt == null) setStartedAt(Date.now())
  }

  function swap(i: number, j: number) {
    if (i === j || won) return
    ensureStarted()
    setBoard((prev) => {
      const next = [...prev]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
    setMoves((m) => m + 1)
    setSelected(null)
  }

  function onPieceClick(index: number) {
    if (won) return
    if (selected == null) {
      setSelected(index)
      return
    }
    swap(selected, index)
  }

  if (loadError) {
    return (
      <div className="page">
        <p className="form-error">{loadError}</p>
        <Link to="/">返回首页</Link>
      </div>
    )
  }

  if (!level || board.length === 0) {
    return (
      <div className="page">
        <p className="muted">加载关卡中…</p>
      </div>
    )
  }

  const size = level.gridSize

  return (
    <div className="page play-page">
      <header className="page-bar">
        <Link to="/" className="back-link">
          ← 关卡
        </Link>
        <h1>{level.name}</h1>
        <button type="button" className="btn btn-ghost" onClick={() => startGame(size)}>
          重新打乱
        </button>
      </header>

      <div className="play-stats">
        <div>
          <span className="stat-label">用时</span>
          <strong>{formatTime(elapsed)}</strong>
        </div>
        <div>
          <span className="stat-label">步数</span>
          <strong>{moves}</strong>
        </div>
        <div>
          <span className="stat-label">规格</span>
          <strong>
            {size}×{size}
          </strong>
        </div>
      </div>

      <div
        className="puzzle-board"
        style={{
          gridTemplateColumns: `repeat(${size}, 1fr)`,
          gridTemplateRows: `repeat(${size}, 1fr)`,
        }}
      >
        {board.map((pieceId, index) => {
          const row = Math.floor(pieceId / size)
          const col = pieceId % size
          return (
            <button
              key={`${pieceId}-${index}`}
              type="button"
              className={`puzzle-piece ${selected === index ? 'selected' : ''}`}
              draggable={!won}
              onClick={() => onPieceClick(index)}
              onDragStart={() => {
                dragFrom.current = index
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragFrom.current != null) swap(dragFrom.current, index)
                dragFrom.current = null
              }}
              style={{
                backgroundImage: `url(${level.imageDataUrl})`,
                backgroundSize: `${size * 100}% ${size * 100}%`,
                backgroundPosition: `${(col / (size - 1 || 1)) * 100}% ${(row / (size - 1 || 1)) * 100}%`,
              }}
              aria-label={`拼图块 ${pieceId + 1}`}
            />
          )
        })}
      </div>

      <p className="play-hint muted">点击两块交换，或拖拽一块放到另一块上。</p>

      {won && lastScore && (
        <div className="win-overlay" role="dialog" aria-modal="true" aria-labelledby="win-title">
          <div className="win-card">
            <p className="brand-mini">Piece Up</p>
            <h2 id="win-title">拼好了！</h2>
            <p className="win-score">{lastScore.score} 分</p>
            <p className="muted">
              用时 {formatTime(lastScore.timeMs)} · {lastScore.moves} 步
            </p>
            <div className="win-actions">
              <button type="button" className="btn btn-primary" onClick={() => startGame(size)}>
                再来一局
              </button>
              <Link className="btn btn-secondary" to="/">
                返回首页
              </Link>
            </div>
            {level.scores.length > 0 && (
              <div className="score-board">
                <h3>本关得分榜</h3>
                <ol>
                  {level.scores.slice(0, 5).map((s, i) => (
                    <li key={s.id} className={s.id === lastScore.id ? 'is-current' : ''}>
                      <span>#{i + 1}</span>
                      <strong>{s.score}</strong>
                      <span className="muted">
                        {formatTime(s.timeMs)} / {s.moves} 步
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      )}

      {!won && level.scores.length > 0 && (
        <aside className="score-aside">
          <h3>历史最佳</h3>
          <p>
            <strong>{level.scores[0].score}</strong> 分
            <span className="muted">
              {' '}
              · {formatTime(level.scores[0].timeMs)} · {level.scores[0].moves} 步
            </span>
          </p>
        </aside>
      )}
    </div>
  )
}
