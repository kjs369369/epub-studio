import { Block, Chapter } from '../model/types'

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function blockToHtml(b: Block): string {
  switch (b.type) {
    case 'heading':
      return `<h${b.level}>${esc(b.text)}</h${b.level}>`
    case 'paragraph':
      return `<p>${b.html}</p>`
    case 'quote':
      return `<blockquote>${b.html}</blockquote>`
    case 'image':
      return `<figure><img src="${esc(b.src)}" alt="${esc(b.alt)}"/></figure>`
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul'
      return `<${tag}>${b.items.map((i) => `<li>${i}</li>`).join('')}</${tag}>`
    }
  }
}

// 한 챕터를 EPUB3 호환 XHTML 문서 문자열로 직렬화한다.
export function chapterToXhtml(chapter: Chapter): string {
  const body = chapter.blocks.map(blockToHtml).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ko" lang="ko">
<head><meta charset="UTF-8"/><title>${esc(chapter.title)}</title>
<link rel="stylesheet" type="text/css" href="../styles/main.css"/></head>
<body>
<section>
${body}
</section>
</body>
</html>`
}
