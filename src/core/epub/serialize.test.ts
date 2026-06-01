import { describe, it, expect } from 'vitest'
import { chapterToXhtml } from './serialize'

describe('chapterToXhtml', () => {
  it('블록들을 유효한 XHTML 문자열로 만든다', () => {
    const xhtml = chapterToXhtml({
      id: 'ch1',
      title: '1장',
      blocks: [
        { type: 'heading', level: 1, text: '제목' },
        { type: 'paragraph', html: '본문 <strong>강조</strong>' },
        { type: 'image', src: 'images/a.png', alt: '그림' },
      ],
    })
    expect(xhtml).toContain('<?xml')
    expect(xhtml).toContain('<h1>제목</h1>')
    expect(xhtml).toContain('<strong>강조</strong>')
    expect(xhtml).toContain('alt="그림"')
  })
  it('제목의 특수문자를 이스케이프한다', () => {
    const xhtml = chapterToXhtml({ id: 'c', title: 'A & B <x>', blocks: [] })
    expect(xhtml).toContain('A &amp; B &lt;x&gt;')
  })
})
