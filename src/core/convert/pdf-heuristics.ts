import { Block } from '../model/types'

export interface TextItem {
  str: string
  x: number
  y: number
  fontSize: number
}
export interface Line {
  text: string
  y: number
  fontSize: number
}

// 같은 y좌표(허용 오차 내)에 있는 텍스트 조각을 한 줄로 묶는다.
export function groupLines(items: TextItem[], yTolerance = 2): Line[] {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x)
  const lines: Line[] = []
  for (const it of sorted) {
    const last = lines[lines.length - 1]
    if (last && Math.abs(last.y - it.y) <= yTolerance) {
      last.text += it.str
      last.fontSize = Math.max(last.fontSize, it.fontSize)
    } else {
      lines.push({ text: it.str, y: it.y, fontSize: it.fontSize })
    }
  }
  return lines.map((l) => ({ ...l, text: l.text.trim() })).filter((l) => l.text.length > 0)
}

// 폰트 크기(중앙값 대비)로 헤딩/문단을 분류한다.
export function classifyLines(lines: Line[]): Block[] {
  if (lines.length === 0) return []
  const sizes = lines.map((l) => l.fontSize).sort((a, b) => a - b)
  const median = sizes[Math.floor(sizes.length / 2)]
  return lines.map<Block>((l) => {
    if (l.fontSize >= median * 1.5) return { type: 'heading', level: 1, text: l.text }
    if (l.fontSize >= median * 1.2) return { type: 'heading', level: 2, text: l.text }
    return { type: 'paragraph', html: l.text }
  })
}

// 여러 페이지에서 반복 등장하는 줄(머리말/꼬리말)과 페이지 번호를 제거한다.
export function stripRepeatingHeaders(pageLines: string[][]): string[][] {
  const freq = new Map<string, number>()
  for (const lines of pageLines) {
    for (const line of new Set(lines)) {
      freq.set(line, (freq.get(line) ?? 0) + 1)
    }
  }
  const threshold = Math.max(2, Math.ceil(pageLines.length * 0.5))
  const isPageNumber = (s: string) => /^\s*\d{1,4}\s*$/.test(s)
  return pageLines.map((lines) =>
    lines.filter((l) => (freq.get(l) ?? 0) < threshold && !isPageNumber(l)),
  )
}
