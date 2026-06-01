import { describe, it, expect, vi } from 'vitest'

vi.mock('mammoth', () => ({
  default: {
    convertToHtml: vi.fn(async () => ({ value: '<h1>1장</h1><p>본문</p>', messages: [] })),
  },
}))

import { convertDocx } from './docx'

describe('convertDocx', () => {
  it('ArrayBuffer를 받아 챕터가 있는 모델을 만든다', async () => {
    const book = await convertDocx(new ArrayBuffer(8), 'sample.docx')
    expect(book.chapters.length).toBe(1)
    expect(book.chapters[0].title).toBe('1장')
    expect(book.metadata.title).toBe('sample')
  })
})
