import { describe, it, expect } from 'vitest'
import { createEmptyBook, newChapter } from './factory'

describe('factory', () => {
  it('빈 책은 ko 언어와 빈 챕터 배열을 가진다', () => {
    const book = createEmptyBook()
    expect(book.metadata.language).toBe('ko')
    expect(book.chapters).toEqual([])
  })
  it('새 챕터는 고유 id와 빈 blocks를 가진다', () => {
    const a = newChapter('1장')
    const b = newChapter('2장')
    expect(a.id).not.toBe(b.id)
    expect(a.title).toBe('1장')
    expect(a.blocks).toEqual([])
  })
})
