import { describe, it, expect, beforeEach } from 'vitest'
import 'fake-indexeddb/auto'
import { saveProject, loadProject, listProjects, deleteProject, getMostRecent, purgeExpired } from './db'
import { createEmptyBook } from '../model/factory'

function proj(id: string, updatedAt: number) {
  const book = createEmptyBook()
  book.metadata.title = id
  return { id, book, fileName: `${id}.docx`, updatedAt }
}

describe('storage/db', () => {
  beforeEach(async () => {
    // 각 테스트 전에 기존 항목 제거
    for (const p of await listProjects()) await deleteProject(p.id)
  })

  it('저장 후 같은 id로 불러온다', async () => {
    await saveProject(proj('a', 1000))
    const loaded = await loadProject('a')
    expect(loaded?.book.metadata.title).toBe('a')
  })

  it('목록은 최신 updatedAt 순으로 정렬된다', async () => {
    await saveProject(proj('old', 1000))
    await saveProject(proj('new', 5000))
    const list = await listProjects()
    expect(list[0].id).toBe('new')
  })

  it('getMostRecent는 가장 최근 항목을 준다', async () => {
    await saveProject(proj('x', 100))
    await saveProject(proj('y', 999))
    expect((await getMostRecent())?.id).toBe('y')
  })

  it('purgeExpired는 오래된 항목만 지운다', async () => {
    await saveProject(proj('stale', 0))
    await saveProject(proj('fresh', 9000))
    const removed = await purgeExpired(1000, 10000) // 10초 기준, stale은 10초 초과
    expect(removed).toBe(1)
    const list = await listProjects()
    expect(list.map((p) => p.id)).toEqual(['fresh'])
  })
})
