import type { Level, ScoreRecord } from './types'

const DB_NAME = 'piece-up-db'
const DB_VERSION = 1
const STORE = 'levels'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
  })
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

/** 读取全部关卡（按创建时间倒序） */
export async function listLevels(): Promise<Level[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const store = tx.objectStore(STORE)
    const req = store.getAll()
    req.onsuccess = () => {
      const levels = (req.result as Level[]).sort((a, b) => b.createdAt - a.createdAt)
      resolve(levels)
    }
    req.onerror = () => reject(req.error)
  })
}

export async function getLevel(id: string): Promise<Level | undefined> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const req = tx.objectStore(STORE).get(id)
    req.onsuccess = () => resolve(req.result as Level | undefined)
    req.onerror = () => reject(req.error)
  })
}

export async function saveLevel(level: Level): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  tx.objectStore(STORE).put(level)
  await txDone(tx)
}

export async function deleteLevel(id: string): Promise<void> {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  tx.objectStore(STORE).delete(id)
  await txDone(tx)
}

/** 为关卡追加一条得分，并按分数降序保留最近 20 条 */
export async function addScore(levelId: string, record: ScoreRecord): Promise<Level> {
  const level = await getLevel(levelId)
  if (!level) throw new Error('关卡不存在')
  level.scores = [record, ...level.scores]
    .sort((a, b) => b.score - a.score || a.timeMs - b.timeMs)
    .slice(0, 20)
  await saveLevel(level)
  return level
}

export function bestScore(level: Level): number | null {
  if (level.scores.length === 0) return null
  return level.scores[0].score
}
