/** 单次通关得分记录 */
export interface ScoreRecord {
  id: string
  /** 综合得分，越高越好 */
  score: number
  /** 用时（毫秒） */
  timeMs: number
  /** 交换次数 */
  moves: number
  completedAt: number
}

/** 用户创建的拼图关卡 */
export interface Level {
  id: string
  name: string
  /** 原图 data URL（JPEG 压缩后） */
  imageDataUrl: string
  /** 边长格子数，如 3 表示 3×3 */
  gridSize: number
  createdAt: number
  scores: ScoreRecord[]
}

export type GridOption = 2 | 3 | 4 | 5 | 6
