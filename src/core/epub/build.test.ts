import { describe, it, expect } from 'vitest'
import JSZip from 'jszip'
import { buildEpub } from './build'
import { createEmptyBook, newChapter } from '../model/factory'

describe('buildEpub', () => {
  it('필수 EPUB 엔트리를 포함한 zip을 만든다', async () => {
    const book = createEmptyBook()
    book.metadata.title = '테스트책'
    const ch = newChapter('1장')
    ch.blocks.push({ type: 'paragraph', html: '안녕' })
    book.chapters.push(ch)

    const blob = await buildEpub(book, { uuid: 'test-uuid' })
    const zip = await JSZip.loadAsync(await blob.arrayBuffer())
    expect(zip.file('mimetype')).toBeTruthy()
    expect(zip.file('META-INF/container.xml')).toBeTruthy()
    expect(zip.file('OEBPS/content.opf')).toBeTruthy()
    expect(zip.file('OEBPS/nav.xhtml')).toBeTruthy()
    expect(zip.file('OEBPS/text/ch1.xhtml')).toBeTruthy()
    expect(await zip.file('mimetype')!.async('string')).toBe('application/epub+zip')
  })
})
