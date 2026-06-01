import { describe, it, expect } from 'vitest'
import { htmlToBlocks } from './html-to-blocks'

describe('htmlToBlocks', () => {
  it('h1/h2를 heading 블록으로 변환한다', () => {
    const blocks = htmlToBlocks('<h1>제목</h1><h2>소제목</h2>')
    expect(blocks[0]).toEqual({ type: 'heading', level: 1, text: '제목' })
    expect(blocks[1]).toEqual({ type: 'heading', level: 2, text: '소제목' })
  })
  it('p를 paragraph 블록으로 변환한다', () => {
    const blocks = htmlToBlocks('<p>본문 <strong>굵게</strong></p>')
    expect(blocks[0].type).toBe('paragraph')
    expect((blocks[0] as { type: 'paragraph'; html: string }).html).toContain('<strong>굵게</strong>')
  })
  it('img를 image 블록으로 변환한다', () => {
    const blocks = htmlToBlocks('<p><img src="data:x" alt="그림"></p>')
    expect(blocks.find((b) => b.type === 'image')).toMatchObject({ type: 'image', alt: '그림' })
  })
  it('빈 문단은 무시한다', () => {
    const blocks = htmlToBlocks('<p>   </p><p>내용</p>')
    expect(blocks.length).toBe(1)
  })
  it('ul 목록을 list 블록으로 변환한다', () => {
    const blocks = htmlToBlocks('<ul><li>하나</li><li>둘</li></ul>')
    expect(blocks[0]).toMatchObject({ type: 'list', ordered: false, items: ['하나', '둘'] })
  })
})
