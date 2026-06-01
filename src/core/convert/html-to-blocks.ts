import { Block } from '../model/types'

// mammoth가 만든 의미 기반 HTML을 중간 문서 모델의 Block 배열로 변환한다.
export function htmlToBlocks(html: string): Block[] {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, 'text/html')
  const blocks: Block[] = []

  const walk = (el: Element) => {
    const tag = el.tagName.toLowerCase()
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      blocks.push({ type: 'heading', level: Number(tag[1]) as 1 | 2 | 3, text: el.textContent?.trim() ?? '' })
      return
    }
    if (tag === 'img') {
      blocks.push({ type: 'image', src: el.getAttribute('src') ?? '', alt: el.getAttribute('alt') ?? '' })
      return
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li')).map((li) => li.innerHTML.trim())
      blocks.push({ type: 'list', ordered: tag === 'ol', items })
      return
    }
    if (tag === 'blockquote') {
      blocks.push({ type: 'quote', html: el.innerHTML.trim() })
      return
    }
    if (tag === 'p') {
      el.querySelectorAll('img').forEach((img) =>
        blocks.push({ type: 'image', src: img.getAttribute('src') ?? '', alt: img.getAttribute('alt') ?? '' }),
      )
      const text = el.textContent?.trim() ?? ''
      if (text.length > 0) blocks.push({ type: 'paragraph', html: el.innerHTML.trim() })
      return
    }
    // 기타 컨테이너(div 등)는 자식을 순회
    Array.from(el.children).forEach(walk)
  }

  Array.from(doc.body.children).forEach(walk)
  return blocks
}
