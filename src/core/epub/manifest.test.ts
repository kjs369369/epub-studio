import { describe, it, expect } from 'vitest'
import { buildOpf, buildNav, buildNcx } from './manifest'
import { createEmptyBook, newChapter } from '../model/factory'

function sampleBook() {
  const book = createEmptyBook()
  book.metadata.title = '테스트책'
  book.metadata.author = '홍길동'
  book.chapters = [newChapter('1장'), newChapter('2장')]
  return book
}

describe('manifest', () => {
  it('opf에 메타데이터·모든 챕터·스파인이 들어간다', () => {
    const opf = buildOpf(sampleBook(), 'uuid-1')
    expect(opf).toContain('<dc:title>테스트책</dc:title>')
    expect(opf).toContain('<dc:creator>홍길동</dc:creator>')
    expect(opf).toContain('urn:uuid:uuid-1')
    expect(opf).toContain('href="text/ch1.xhtml"')
    expect(opf).toContain('href="text/ch2.xhtml"')
    expect(opf).toContain('<itemref idref="ch2"/>')
  })
  it('nav에 모든 챕터 링크가 있다', () => {
    const nav = buildNav(sampleBook())
    expect(nav).toContain('1장')
    expect(nav).toContain('2장')
    expect(nav).toContain('href="text/ch1.xhtml"')
  })
  it('ncx에 navPoint가 챕터 수만큼 있다', () => {
    const ncx = buildNcx(sampleBook(), 'uuid-1')
    expect((ncx.match(/<navPoint/g) || []).length).toBe(2)
  })
})
