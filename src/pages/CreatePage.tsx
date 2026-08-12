import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { saveLevel } from '../storage'
import type { GridOption } from '../types'
import { compressImage, createId } from '../utils'

const GRID_OPTIONS: GridOption[] = [2, 3, 4, 5, 6]

export default function CreatePage() {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [gridSize, setGridSize] = useState<GridOption>(3)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function onFileChange(file: File | undefined) {
    setError('')
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('请选择图片文件')
      return
    }
    try {
      setBusy(true)
      const dataUrl = await compressImage(file)
      setPreview(dataUrl)
      if (!name.trim()) {
        const base = file.name.replace(/\.[^.]+$/, '')
        setName(base.slice(0, 24) || '未命名关卡')
      }
    } catch {
      setError('图片处理失败，请换一张试试')
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!preview) {
      setError('请先上传照片')
      return
    }
    const trimmed = name.trim()
    if (!trimmed) {
      setError('请填写关卡名称')
      return
    }
    setBusy(true)
    try {
      const id = createId()
      await saveLevel({
        id,
        name: trimmed,
        imageDataUrl: preview,
        gridSize,
        createdAt: Date.now(),
        scores: [],
      })
      navigate(`/play/${id}`)
    } catch {
      setError('保存失败，请稍后重试')
      setBusy(false)
    }
  }

  return (
    <div className="page create-page">
      <header className="page-bar">
        <Link to="/" className="back-link">
          ← 返回
        </Link>
        <h1>新建关卡</h1>
      </header>

      <form className="create-form" onSubmit={handleSubmit}>
        <div
          className={`upload-zone ${preview ? 'has-preview' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            void onFileChange(e.dataTransfer.files[0])
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
          }}
        >
          {preview ? (
            <img src={preview} alt="预览" className="upload-preview" />
          ) : (
            <div className="upload-hint">
              <span className="upload-icon" aria-hidden>
                ＋
              </span>
              <p>点击或拖拽上传照片</p>
              <p className="muted">支持 JPG、PNG、WebP</p>
            </div>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => void onFileChange(e.target.files?.[0])}
          />
        </div>

        <label className="field">
          <span>关卡名称</span>
          <input
            type="text"
            value={name}
            maxLength={24}
            placeholder="例如：周末出游"
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <fieldset className="field grid-field">
          <legend>裁成几份</legend>
          <p className="muted field-hint">选择拼图难度（边长 × 边长）</p>
          <div className="grid-options">
            {GRID_OPTIONS.map((n) => (
              <button
                key={n}
                type="button"
                className={`grid-chip ${gridSize === n ? 'active' : ''}`}
                onClick={() => setGridSize(n)}
              >
                {n}×{n}
                <small>{n * n} 块</small>
              </button>
            ))}
          </div>
          {preview && (
            <div
              className="grid-preview"
              style={{
                backgroundImage: `url(${preview})`,
                gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
                gridTemplateRows: `repeat(${gridSize}, 1fr)`,
              }}
              aria-hidden
            >
              {Array.from({ length: gridSize * gridSize }, (_, i) => (
                <span key={i} className="grid-cell" />
              ))}
            </div>
          )}
        </fieldset>

        {error && <p className="form-error">{error}</p>}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy || !preview}>
          {busy ? '处理中…' : '保存并开始拼图'}
        </button>
      </form>
    </div>
  )
}
