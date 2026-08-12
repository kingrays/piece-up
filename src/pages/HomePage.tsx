import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteLevel, listLevels, bestScore } from '../storage'
import type { Level } from '../types'
import { formatTime } from '../utils'

export default function HomePage() {
  const [levels, setLevels] = useState<Level[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listLevels()
      .then(setLevels)
      .finally(() => setLoading(false))
  }, [])

  async function handleDelete(id: string, name: string) {
    if (!confirm(`确定删除关卡「${name}」？得分记录也会一并删除。`)) return
    await deleteLevel(id)
    setLevels((prev) => prev.filter((l) => l.id !== id))
  }

  return (
    <div className="page home-page">
      <header className="hero">
        <div className="hero-glow" aria-hidden />
        <p className="brand">Piece Up</p>
        <h1 className="hero-title">拼一拼</h1>
        <p className="hero-desc">上传照片，切开打乱，拼回完整画面。关卡与得分都会保存在本机。</p>
        <Link className="btn btn-primary" to="/create">
          新建关卡
        </Link>
      </header>

      <section className="section levels-section">
        <div className="section-head">
          <h2>我的关卡</h2>
          <span className="muted">{loading ? '加载中…' : `${levels.length} 个`}</span>
        </div>

        {!loading && levels.length === 0 && (
          <div className="empty">
            <p>还没有关卡</p>
            <p className="muted">先上传一张照片，把它裁成拼图吧。</p>
            <Link className="btn btn-secondary" to="/create">
              去创建
            </Link>
          </div>
        )}

        <ul className="level-list">
          {levels.map((level) => {
            const best = bestScore(level)
            const bestRecord = level.scores[0]
            return (
              <li key={level.id} className="level-item">
                <Link to={`/play/${level.id}`} className="level-link">
                  <div
                    className="level-thumb"
                    style={{ backgroundImage: `url(${level.imageDataUrl})` }}
                    role="img"
                    aria-label={level.name}
                  />
                  <div className="level-meta">
                    <h3>{level.name}</h3>
                    <p className="muted">
                      {level.gridSize}×{level.gridSize}
                      {best != null && bestRecord
                        ? ` · 最高 ${best} 分 · ${formatTime(bestRecord.timeMs)}`
                        : ' · 尚未通关'}
                    </p>
                  </div>
                </Link>
                <button
                  type="button"
                  className="btn-icon"
                  aria-label={`删除 ${level.name}`}
                  onClick={() => handleDelete(level.id, level.name)}
                >
                  删除
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
