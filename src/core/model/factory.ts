import { BookModel, Chapter } from './types'

let counter = 0

// 결정적이지 않아도 되지만 충돌 없는 ID. (Math.random 미사용 — 카운터 + 시간)
export function genId(prefix = 'id'): string {
  counter += 1
  const t = typeof performance !== 'undefined' ? Math.floor(performance.now()) : counter
  return `${prefix}-${counter}-${t}`
}

export function createEmptyBook(): BookModel {
  return {
    metadata: { title: '', author: '', language: 'ko', cover: null },
    chapters: [],
  }
}

export function newChapter(title = ''): Chapter {
  return { id: genId('ch'), title, blocks: [] }
}
