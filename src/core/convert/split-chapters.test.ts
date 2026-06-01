import { describe, it, expect } from 'vitest'
import { splitIntoChapters } from './split-chapters'
import { Block } from '../model/types'

const blocks: Block[] = [
  { type: 'heading', level: 1, text: '1장' },
  { type: 'paragraph', html: 'a' },
  { type: 'heading', level: 1, text: '2장' },
  { type: 'paragraph', html: 'b' },
]

describe('splitIntoChapters', () => {
  it('h1마다 새 챕터로 나눈다', () => {
    const chapters = splitIntoChapters(blocks)
    expect(chapters.length).toBe(2)
    expect(chapters[0].title).toBe('1장')
    expect(chapters[1].title).toBe('2장')
  })
  it('heading 없이 시작하면 단일 챕터로 담는다', () => {
    const chapters = splitIntoChapters([{ type: 'paragraph', html: 'x' }])
    expect(chapters.length).toBe(1)
    expect(chapters[0].blocks.length).toBe(1)
  })
})
