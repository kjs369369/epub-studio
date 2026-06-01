import { describe, it, expect } from 'vitest'
import { groupLines, classifyLines, stripRepeatingHeaders, TextItem } from './pdf-heuristics'

const items: TextItem[] = [
  { str: '큰제목', x: 50, y: 700, fontSize: 24 },
  { str: '본문 첫 ', x: 50, y: 650, fontSize: 11 },
  { str: '줄입니다', x: 120, y: 650, fontSize: 11 },
  { str: '둘째 문단', x: 50, y: 600, fontSize: 11 },
]

describe('pdf 휴리스틱', () => {
  it('같은 y는 한 줄로 묶는다', () => {
    const lines = groupLines(items)
    expect(lines.length).toBe(3)
    expect(lines[1].text).toBe('본문 첫 줄입니다')
  })
  it('폰트가 크면 heading, 아니면 paragraph로 분류한다', () => {
    const blocks = classifyLines(groupLines(items))
    expect(blocks[0]).toMatchObject({ type: 'heading' })
    expect(blocks[1].type).toBe('paragraph')
  })
})

describe('머리말/꼬리말 제거', () => {
  it('여러 페이지에서 반복되는 줄과 페이지번호를 제거한다', () => {
    const pages = [
      ['책 제목', '1장 내용', '1'],
      ['책 제목', '2장 내용', '2'],
      ['책 제목', '3장 내용', '3'],
    ]
    const cleaned = stripRepeatingHeaders(pages)
    expect(cleaned.flat()).not.toContain('책 제목')
    expect(cleaned.flat()).not.toContain('1')
    expect(cleaned.flat()).toContain('1장 내용')
  })
})
