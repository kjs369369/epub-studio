import { BookModel } from '../model/types'
import { esc } from './serialize'

// 챕터 파일 경로 규칙 (build.ts와 일치해야 함)
export const chapterHref = (i: number) => `text/ch${i + 1}.xhtml`
export const chapterId = (i: number) => `ch${i + 1}`

// content.opf — 메타데이터 + manifest + spine
export function buildOpf(book: BookModel, uuid: string): string {
  const m = book.metadata
  const manifestItems = [
    `<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>`,
    `<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>`,
    `<item id="css" href="styles/main.css" media-type="text/css"/>`,
    ...book.chapters.map(
      (_, i) => `<item id="${chapterId(i)}" href="${chapterHref(i)}" media-type="application/xhtml+xml"/>`,
    ),
  ]
  const spine = book.chapters.map((_, i) => `<itemref idref="${chapterId(i)}"/>`)

  return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="book-id">urn:uuid:${uuid}</dc:identifier>
<dc:title>${esc(m.title || '제목 없음')}</dc:title>
<dc:language>${esc(m.language || 'ko')}</dc:language>
<dc:creator>${esc(m.author || '미상')}</dc:creator>
${m.publisher ? `<dc:publisher>${esc(m.publisher)}</dc:publisher>` : ''}
${m.description ? `<dc:description>${esc(m.description)}</dc:description>` : ''}
<meta property="dcterms:modified">2026-01-01T00:00:00Z</meta>
</metadata>
<manifest>
${manifestItems.join('\n')}
</manifest>
<spine toc="ncx">
${spine.join('\n')}
</spine>
</package>`
}

// nav.xhtml — EPUB3 목차
export function buildNav(book: BookModel): string {
  const items = book.chapters
    .map((c, i) => `<li><a href="${chapterHref(i)}">${esc(c.title || `${i + 1}장`)}</a></li>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="ko">
<head><meta charset="UTF-8"/><title>목차</title></head>
<body>
<nav epub:type="toc" id="toc"><h1>목차</h1><ol>
${items}
</ol></nav>
</body>
</html>`
}

// toc.ncx — EPUB2 호환 목차 (구형 리더기 대응)
export function buildNcx(book: BookModel, uuid: string): string {
  const navPoints = book.chapters
    .map(
      (c, i) => `<navPoint id="navpoint-${i + 1}" playOrder="${i + 1}">
<navLabel><text>${esc(c.title || `${i + 1}장`)}</text></navLabel>
<content src="${chapterHref(i)}"/>
</navPoint>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
<head><meta name="dtb:uid" content="urn:uuid:${uuid}"/></head>
<docTitle><text>${esc(book.metadata.title || '제목 없음')}</text></docTitle>
<navMap>
${navPoints}
</navMap>
</ncx>`
}
