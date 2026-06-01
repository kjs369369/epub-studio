import JSZip from 'jszip'
import { BookModel } from '../model/types'
import { chapterToXhtml } from './serialize'
import { buildOpf, buildNcx, buildNav, chapterHref } from './manifest'

const CONTAINER = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`

const CSS = `body{font-family:serif;line-height:1.8;margin:1em;word-break:keep-all}
h1,h2,h3{line-height:1.4;margin:1.2em 0 .6em}
p{margin:0 0 .8em;text-indent:1em}
img{max-width:100%;height:auto}
blockquote{margin:1em;padding-left:1em;border-left:3px solid #ccc;color:#555}`

export interface BuildOptions {
  uuid?: string
}

// 중간 문서 모델 → EPUB3 Blob.
export async function buildEpub(book: BookModel, opts: BuildOptions = {}): Promise<Blob> {
  const uuid =
    opts.uuid ??
    (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : 'epub-studio-book')

  const zip = new JSZip()
  // mimetype은 반드시 첫 엔트리 + 무압축
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })
  zip.file('META-INF/container.xml', CONTAINER)

  const oebps = zip.folder('OEBPS')!
  oebps.file('styles/main.css', CSS)
  book.chapters.forEach((ch, i) => {
    oebps.file(chapterHref(i), chapterToXhtml(ch))
  })
  oebps.file('content.opf', buildOpf(book, uuid))
  oebps.file('toc.ncx', buildNcx(book, uuid))
  oebps.file('nav.xhtml', buildNav(book))

  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' })
}

// 브라우저에서 EPUB 파일 다운로드를 트리거한다.
export async function downloadEpub(book: BookModel): Promise<void> {
  const blob = await buildEpub(book)
  const safeTitle = (book.metadata.title || 'book').replace(/[\\/:*?"<>|]/g, '_')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${safeTitle}.epub`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
