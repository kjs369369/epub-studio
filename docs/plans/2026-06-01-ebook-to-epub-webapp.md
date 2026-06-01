# PDF·워드 → EPUB 변환·편집 웹앱 구현 계획

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** PDF/DOCX 전자책을 브라우저 안에서 EPUB으로 변환하고 GUI로 편집·내보내는 완전 클라이언트 웹앱을 만든다.

**Architecture:** 변환 엔진(pdf.js·mammoth.js) → 공통 중간 문서 모델(JSON) → 편집기(React) → EPUB 빌더(JSZip)로 이어지는 파이프라인. 가운데 중간 모델을 두어 입출력 포맷 확장에 유연하게 대응한다. 서버 없이 IndexedDB로 임시 저장하고 Vercel 정적 배포한다.

**Tech Stack:** Next.js(App Router) · React · TypeScript · Tailwind CSS · pdf.js · mammoth.js · JSZip · epub.js · idb(IndexedDB 래퍼) · Vitest · Playwright · npm

**프로젝트 경로:** `C:\project\ai-tools\epub-studio`

**설계 문서:** `docs/plans/2026-06-01-ebook-to-epub-webapp-design.md`

---

## 진행 원칙
- TDD: 실패 테스트 → 최소 구현 → 통과 → 커밋. 각 스텝은 2~5분 단위.
- 로직(모델·변환·빌더·저장)은 순수 함수로 분리해 Vitest로 단위 테스트한다.
- UI는 로직과 분리하고, 흐름은 Playwright E2E로 검증한다.
- 커밋 메시지는 한국어, Co-Authored-By 포함. 사용자 요청 전까지 push 금지.
- DRY / YAGNI: 설계의 "1차 제외 항목"은 만들지 않는다.

---

## Phase 0 — 프로젝트 셋업

### Task 0.1: Next.js + TypeScript + Tailwind 프로젝트 생성

**Files:**
- Create: `C:\project\ai-tools\epub-studio\` (전체)

**Step 1: 프로젝트 생성**

```bash
cd /c/project/ai-tools
npx create-next-app@latest epub-studio --typescript --tailwind --app --eslint --src-dir --no-import-alias
cd epub-studio
```

**Step 2: 의존성 설치**

```bash
npm install pdfjs-dist mammoth jszip epubjs idb
npm install -D vitest @vitest/ui jsdom @testing-library/react @testing-library/dom @playwright/test
npx playwright install chromium
```

**Step 3: Vitest 설정 추가**

Create `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
```

`package.json` scripts에 추가:
```json
"test": "vitest run",
"test:watch": "vitest",
"e2e": "playwright test"
```

**Step 4: 동작 확인**

Run: `npm run dev` → http://localhost:3000 기본 페이지 확인 후 종료
Run: `npm run test` → "no test files" 또는 0 passed 정상 종료 확인

**Step 5: 커밋**

```bash
git add -A
git commit -m "chore: Next.js + Tailwind + 테스트 환경 초기 셋업"
```

---

## Phase 1 — 중간 문서 모델 (타입 + 유틸)

핵심 데이터 구조. 모든 변환·편집·빌더가 이 모델을 공유한다.

### Task 1.1: 문서 모델 타입 정의

**Files:**
- Create: `src/core/model/types.ts`

**Step 1: 타입 작성**

```ts
// src/core/model/types.ts
export type BlockType = 'heading' | 'paragraph' | 'image' | 'list' | 'quote'

export interface HeadingBlock { type: 'heading'; level: 1 | 2 | 3; text: string }
export interface ParagraphBlock { type: 'paragraph'; html: string }
export interface ImageBlock { type: 'image'; src: string; alt: string }
export interface ListBlock { type: 'list'; ordered: boolean; items: string[] }
export interface QuoteBlock { type: 'quote'; html: string }

export type Block = HeadingBlock | ParagraphBlock | ImageBlock | ListBlock | QuoteBlock

export interface Chapter { id: string; title: string; blocks: Block[] }

export interface BookMetadata {
  title: string
  author: string
  language: string   // 기본 'ko'
  publisher?: string
  description?: string
  isbn?: string
  cover?: string | null   // blob URL 또는 data URL
}

export interface BookModel {
  metadata: BookMetadata
  chapters: Chapter[]
}
```

**Step 2: 커밋**

```bash
git add src/core/model/types.ts
git commit -m "feat: 중간 문서 모델 타입 정의"
```

### Task 1.2: 빈 모델 생성 + ID 생성 유틸 (TDD)

**Files:**
- Create: `src/core/model/factory.ts`
- Test: `src/core/model/factory.test.ts`

**Step 1: 실패 테스트 작성**

```ts
// src/core/model/factory.test.ts
import { describe, it, expect } from 'vitest'
import { createEmptyBook, newChapter } from './factory'

describe('factory', () => {
  it('빈 책은 ko 언어와 빈 챕터 배열을 가진다', () => {
    const book = createEmptyBook()
    expect(book.metadata.language).toBe('ko')
    expect(book.chapters).toEqual([])
  })
  it('새 챕터는 고유 id와 빈 blocks를 가진다', () => {
    const a = newChapter('1장')
    const b = newChapter('2장')
    expect(a.id).not.toBe(b.id)
    expect(a.title).toBe('1장')
    expect(a.blocks).toEqual([])
  })
})
```

**Step 2: 실패 확인**

Run: `npm run test -- factory`
Expected: FAIL (모듈 없음)

**Step 3: 최소 구현**

```ts
// src/core/model/factory.ts
import { BookModel, Chapter } from './types'

let counter = 0
export function genId(prefix = 'id'): string {
  counter += 1
  return `${prefix}-${counter}-${Math.floor(performance.now())}`
}

export function createEmptyBook(): BookModel {
  return {
    metadata: { title: '', author: '', language: 'ko', cover: null },
    chapters: [],
  }
}

export function newChapter(title = ''): Chapter {
  return { id: genId('ch'), title, blocks: [] }
}
```

**Step 4: 통과 확인**

Run: `npm run test -- factory` → PASS

**Step 5: 커밋**

```bash
git add src/core/model/
git commit -m "feat: 모델 팩토리 + ID 생성 유틸 (TDD)"
```

---

## Phase 2 — DOCX 변환 (mammoth → 모델)

### Task 2.1: DOCX HTML → 모델 파서 (TDD)

mammoth는 DOCX를 의미 기반 HTML로 준다. 그 HTML을 우리 모델로 변환한다. HTML 파싱 로직을 순수 함수로 분리해 테스트한다.

**Files:**
- Create: `src/core/convert/html-to-blocks.ts`
- Test: `src/core/convert/html-to-blocks.test.ts`

**Step 1: 실패 테스트 작성**

```ts
// src/core/convert/html-to-blocks.test.ts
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
    expect((blocks[0] as any).html).toContain('<strong>굵게</strong>')
  })
  it('img를 image 블록으로 변환한다', () => {
    const blocks = htmlToBlocks('<p><img src="data:x" alt="그림"></p>')
    expect(blocks.find(b => b.type === 'image')).toMatchObject({ type: 'image', alt: '그림' })
  })
  it('빈 문단은 무시한다', () => {
    const blocks = htmlToBlocks('<p>   </p><p>내용</p>')
    expect(blocks.length).toBe(1)
  })
})
```

**Step 2: 실패 확인** — Run: `npm run test -- html-to-blocks` → FAIL

**Step 3: 최소 구현** (jsdom의 DOMParser 사용)

```ts
// src/core/convert/html-to-blocks.ts
import { Block } from '../model/types'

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
      const items = Array.from(el.querySelectorAll(':scope > li')).map(li => li.innerHTML.trim())
      blocks.push({ type: 'list', ordered: tag === 'ol', items })
      return
    }
    if (tag === 'blockquote') {
      blocks.push({ type: 'quote', html: el.innerHTML.trim() })
      return
    }
    if (tag === 'p') {
      const imgs = el.querySelectorAll('img')
      imgs.forEach(img => blocks.push({ type: 'image', src: img.getAttribute('src') ?? '', alt: img.getAttribute('alt') ?? '' }))
      const text = el.textContent?.trim() ?? ''
      if (text.length > 0) blocks.push({ type: 'paragraph', html: el.innerHTML.trim() })
      return
    }
    // 기타 컨테이너는 자식 순회
    Array.from(el.children).forEach(walk)
  }

  Array.from(doc.body.children).forEach(walk)
  return blocks
}
```

**Step 4: 통과 확인** — Run: `npm run test -- html-to-blocks` → PASS

**Step 5: 커밋**

```bash
git add src/core/convert/html-to-blocks.*
git commit -m "feat: HTML → 블록 파서 (TDD)"
```

### Task 2.2: 챕터 자동 분할 (heading 기준) (TDD)

**Files:**
- Create: `src/core/convert/split-chapters.ts`
- Test: `src/core/convert/split-chapters.test.ts`

**Step 1: 실패 테스트**

```ts
// src/core/convert/split-chapters.test.ts
import { describe, it, expect } from 'vitest'
import { splitIntoChapters } from './split-chapters'
import { Block } from '../model/types'

const blocks: Block[] = [
  { type: 'heading', level: 1, text: '1장' },
  { type: 'paragraph', html: 'a' },
  { type: 'heading', level: 1, text: '2장' },
  { type: 'paragraph', html: 'b' },
]

describe('splitIntoChapters', () => {
  it('h1마다 새 챕터로 나눈다', () => {
    const chapters = splitIntoChapters(blocks)
    expect(chapters.length).toBe(2)
    expect(chapters[0].title).toBe('1장')
    expect(chapters[1].title).toBe('2장')
  })
  it('heading 없이 시작하면 단일 챕터로 담는다', () => {
    const chapters = splitIntoChapters([{ type: 'paragraph', html: 'x' }])
    expect(chapters.length).toBe(1)
    expect(chapters[0].blocks.length).toBe(1)
  })
})
```

**Step 2: 실패 확인** — `npm run test -- split-chapters` → FAIL

**Step 3: 최소 구현**

```ts
// src/core/convert/split-chapters.ts
import { Block, Chapter } from '../model/types'
import { newChapter } from '../model/factory'

export function splitIntoChapters(blocks: Block[]): Chapter[] {
  const chapters: Chapter[] = []
  let current: Chapter | null = null

  for (const block of blocks) {
    if (block.type === 'heading' && block.level === 1) {
      current = newChapter(block.text || `${chapters.length + 1}장`)
      chapters.push(current)
      continue
    }
    if (!current) {
      current = newChapter('본문')
      chapters.push(current)
    }
    current.blocks.push(block)
  }
  return chapters
}
```

**Step 4: 통과 확인** — PASS

**Step 5: 커밋**

```bash
git add src/core/convert/split-chapters.*
git commit -m "feat: heading 기준 챕터 자동 분할 (TDD)"
```

### Task 2.3: DOCX → 모델 통합 (mammoth 연결)

**Files:**
- Create: `src/core/convert/docx.ts`
- Test: `src/core/convert/docx.test.ts` (mammoth 모킹)

**Step 1: 실패 테스트** — mammoth를 모킹하고 통합 결과를 검증

```ts
// src/core/convert/docx.test.ts
import { describe, it, expect, vi } from 'vitest'

vi.mock('mammoth', () => ({
  default: { convertToHtml: vi.fn(async () => ({ value: '<h1>1장</h1><p>본문</p>', messages: [] })) },
}))

import { convertDocx } from './docx'

describe('convertDocx', () => {
  it('ArrayBuffer를 받아 챕터가 있는 모델을 만든다', async () => {
    const book = await convertDocx(new ArrayBuffer(8), 'sample.docx')
    expect(book.chapters.length).toBe(1)
    expect(book.chapters[0].title).toBe('1장')
    expect(book.metadata.title).toBe('sample')   // 파일명에서 제목 추출
  })
})
```

**Step 2: 실패 확인** — FAIL

**Step 3: 최소 구현**

```ts
// src/core/convert/docx.ts
import mammoth from 'mammoth'
import { BookModel } from '../model/types'
import { createEmptyBook } from '../model/factory'
import { htmlToBlocks } from './html-to-blocks'
import { splitIntoChapters } from './split-chapters'

export async function convertDocx(buffer: ArrayBuffer, fileName: string): Promise<BookModel> {
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer })
  const blocks = htmlToBlocks(html)
  const book = createEmptyBook()
  book.metadata.title = fileName.replace(/\.docx$/i, '')
  book.chapters = splitIntoChapters(blocks)
  return book
}
```

**Step 4: 통과 확인** — PASS

**Step 5: 커밋**

```bash
git add src/core/convert/docx.*
git commit -m "feat: DOCX → 모델 변환 통합 (mammoth)"
```

---

## Phase 3 — PDF 변환 (pdf.js → 모델, 휴리스틱)

PDF는 좌표·폰트 크기 기반 휴리스틱이 핵심. 로직을 순수 함수로 분리해 테스트한다.

### Task 3.1: 텍스트 아이템 타입 + 줄 묶기 (TDD)

pdf.js의 `textContent.items`는 `{ str, transform, height }` 형태. 같은 y좌표를 줄로 묶는다.

**Files:**
- Create: `src/core/convert/pdf-heuristics.ts`
- Test: `src/core/convert/pdf-heuristics.test.ts`

**Step 1: 실패 테스트**

```ts
// src/core/convert/pdf-heuristics.test.ts
import { describe, it, expect } from 'vitest'
import { groupLines, classifyLines, TextItem } from './pdf-heuristics'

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
```

**Step 2: 실패 확인** — FAIL

**Step 3: 최소 구현**

```ts
// src/core/convert/pdf-heuristics.ts
import { Block } from '../model/types'

export interface TextItem { str: string; x: number; y: number; fontSize: number }
export interface Line { text: string; y: number; fontSize: number }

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
  return lines.map(l => ({ ...l, text: l.text.trim() })).filter(l => l.text.length > 0)
}

export function classifyLines(lines: Line[]): Block[] {
  if (lines.length === 0) return []
  const sizes = lines.map(l => l.fontSize).sort((a, b) => a - b)
  const median = sizes[Math.floor(sizes.length / 2)]
  return lines.map<Block>(l => {
    if (l.fontSize >= median * 1.5) {
      return { type: 'heading', level: 1, text: l.text }
    }
    if (l.fontSize >= median * 1.2) {
      return { type: 'heading', level: 2, text: l.text }
    }
    return { type: 'paragraph', html: l.text }
  })
}
```

**Step 4: 통과 확인** — PASS

**Step 5: 커밋**

```bash
git add src/core/convert/pdf-heuristics.*
git commit -m "feat: PDF 줄 묶기 + 헤딩/문단 분류 휴리스틱 (TDD)"
```

### Task 3.2: 머리말/꼬리말·페이지번호 제거 (TDD)

**Files:**
- Modify: `src/core/convert/pdf-heuristics.ts`
- Test: `src/core/convert/pdf-heuristics.test.ts` (케이스 추가)

**Step 1: 실패 테스트 추가**

```ts
import { stripRepeatingHeaders } from './pdf-heuristics'

describe('머리말/꼬리말 제거', () => {
  it('여러 페이지에서 반복되는 줄을 제거한다', () => {
    const pages = [
      ['책 제목', '1장 내용', '1'],
      ['책 제목', '2장 내용', '2'],
      ['책 제목', '3장 내용', '3'],
    ]
    const cleaned = stripRepeatingHeaders(pages)
    expect(cleaned.flat()).not.toContain('책 제목')
    expect(cleaned.flat()).toContain('1장 내용')
  })
})
```

**Step 2: 실패 확인** — FAIL

**Step 3: 구현 추가**

```ts
// pdf-heuristics.ts에 추가
export function stripRepeatingHeaders(pageLines: string[][]): string[][] {
  const freq = new Map<string, number>()
  for (const lines of pageLines) {
    for (const line of new Set(lines)) {
      freq.set(line, (freq.get(line) ?? 0) + 1)
    }
  }
  const threshold = Math.max(2, Math.ceil(pageLines.length * 0.5))
  const isPageNumber = (s: string) => /^\s*\d{1,4}\s*$/.test(s)
  return pageLines.map(lines =>
    lines.filter(l => (freq.get(l) ?? 0) < threshold && !isPageNumber(l)),
  )
}
```

**Step 4: 통과 확인** — PASS

**Step 5: 커밋**

```bash
git add src/core/convert/pdf-heuristics.*
git commit -m "feat: 반복 머리말/꼬리말·페이지번호 제거 (TDD)"
```

### Task 3.3: PDF → 모델 통합 (pdf.js 연결)

**Files:**
- Create: `src/core/convert/pdf.ts`
- Test: `src/core/convert/pdf.test.ts` (pdfjs 모킹)

**Step 1: 실패 테스트** — pdfjs-dist를 모킹해 2페이지 텍스트 제공, 통합 결과 검증

```ts
// src/core/convert/pdf.test.ts
import { describe, it, expect, vi } from 'vitest'

const fakePage = (lines: { str: string; y: number; size: number }[]) => ({
  getTextContent: async () => ({
    items: lines.map(l => ({ str: l.str, transform: [l.size, 0, 0, l.size, 10, l.y], height: l.size })),
  }),
  getViewport: () => ({ width: 600, height: 800 }),
})

vi.mock('pdfjs-dist', () => ({
  GlobalWorkerOptions: {},
  getDocument: () => ({
    promise: Promise.resolve({
      numPages: 1,
      getPage: async () => fakePage([
        { str: '제목', y: 750, size: 24 },
        { str: '본문입니다', y: 700, size: 11 },
      ]),
    }),
  }),
}))

import { convertPdf } from './pdf'

describe('convertPdf', () => {
  it('PDF 텍스트에서 헤딩/문단 모델을 만든다', async () => {
    const book = await convertPdf(new ArrayBuffer(8), 'book.pdf')
    const allBlocks = book.chapters.flatMap(c => c.blocks)
    expect(allBlocks.some(b => b.type === 'heading')).toBe(true)
    expect(book.metadata.title).toBe('book')
  })
})
```

**Step 2: 실패 확인** — FAIL

**Step 3: 최소 구현**

```ts
// src/core/convert/pdf.ts
import * as pdfjs from 'pdfjs-dist'
import { BookModel } from '../model/types'
import { createEmptyBook } from '../model/factory'
import { groupLines, classifyLines, stripRepeatingHeaders, TextItem } from './pdf-heuristics'
import { splitIntoChapters } from './split-chapters'

export async function convertPdf(buffer: ArrayBuffer, fileName: string): Promise<BookModel> {
  const pdf = await pdfjs.getDocument({ data: buffer }).promise
  const pageLineTexts: string[][] = []
  const pageItems: TextItem[][] = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const items: TextItem[] = content.items.map((it: any) => ({
      str: it.str,
      x: it.transform[4],
      y: it.transform[5],
      fontSize: Math.abs(it.transform[0]) || it.height || 11,
    }))
    pageItems.push(items)
    pageLineTexts.push(groupLines(items).map(l => l.text))
  }

  // 반복 머리말/꼬리말 제거 대상 텍스트 집합 산출
  const cleanedTexts = new Set(stripRepeatingHeaders(pageLineTexts).flat())
  const allLines = pageItems.flatMap(items => groupLines(items)).filter(l => cleanedTexts.has(l.text))
  const blocks = classifyLines(allLines)

  const book = createEmptyBook()
  book.metadata.title = fileName.replace(/\.pdf$/i, '')
  book.chapters = splitIntoChapters(blocks)
  return book
}
```

**Step 4: 통과 확인** — PASS

**Step 5: 커밋**

```bash
git add src/core/convert/pdf.*
git commit -m "feat: PDF → 모델 변환 통합 (pdf.js)"
```

### Task 3.4: 변환 디스패처 (확장자 분기)

**Files:**
- Create: `src/core/convert/index.ts`
- Test: `src/core/convert/index.test.ts`

**Step 1~4:** 파일명/타입으로 `convertDocx`·`convertPdf` 분기, 미지원 포맷이면 한국어 에러 throw. 모킹으로 분기 검증.

```ts
// src/core/convert/index.ts
import { convertDocx } from './docx'
import { convertPdf } from './pdf'
import { BookModel } from '../model/types'

export async function convertFile(file: File): Promise<BookModel> {
  const buffer = await file.arrayBuffer()
  const name = file.name.toLowerCase()
  if (name.endsWith('.docx')) return convertDocx(buffer, file.name)
  if (name.endsWith('.pdf')) return convertPdf(buffer, file.name)
  throw new Error('지원하지 않는 형식입니다. PDF 또는 워드(DOCX) 파일을 올려주세요.')
}
```

**Step 5: 커밋**

```bash
git add src/core/convert/index.*
git commit -m "feat: 확장자 기반 변환 디스패처"
```

---

## Phase 4 — EPUB 빌더 (모델 → EPUB)

### Task 4.1: XHTML 챕터 직렬화 (TDD)

**Files:**
- Create: `src/core/epub/serialize.ts`
- Test: `src/core/epub/serialize.test.ts`

**Step 1: 실패 테스트**

```ts
// src/core/epub/serialize.test.ts
import { describe, it, expect } from 'vitest'
import { chapterToXhtml } from './serialize'

describe('chapterToXhtml', () => {
  it('블록들을 유효한 XHTML 문자열로 만든다', () => {
    const xhtml = chapterToXhtml({
      id: 'ch1', title: '1장',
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
})
```

**Step 2~4:** 구현 — 블록별로 XHTML 직렬화, XML 이스케이프 처리, EPUB3 호환 헤더 포함. 통과 확인.

```ts
// src/core/epub/serialize.ts
import { Block, Chapter } from '../model/types'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function blockToHtml(b: Block): string {
  switch (b.type) {
    case 'heading': return `<h${b.level}>${esc(b.text)}</h${b.level}>`
    case 'paragraph': return `<p>${b.html}</p>`
    case 'quote': return `<blockquote>${b.html}</blockquote>`
    case 'image': return `<figure><img src="${esc(b.src)}" alt="${esc(b.alt)}"/></figure>`
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul'
      return `<${tag}>${b.items.map(i => `<li>${i}</li>`).join('')}</${tag}>`
    }
  }
}

export function chapterToXhtml(chapter: Chapter): string {
  const body = chapter.blocks.map(blockToHtml).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ko" lang="ko">
<head><meta charset="UTF-8"/><title>${esc(chapter.title)}</title>
<link rel="stylesheet" type="text/css" href="../styles/main.css"/></head>
<body>${body}</body>
</html>`
}
```

**Step 5: 커밋** — `git commit -m "feat: 챕터 XHTML 직렬화 (TDD)"`

### Task 4.2: OPF·NCX·nav 생성 (TDD)

**Files:**
- Create: `src/core/epub/manifest.ts`
- Test: `src/core/epub/manifest.test.ts`

**Step 1~4:** `buildOpf(book, items)`, `buildNav(chapters)`, `buildNcx(chapters)`를 구현. 테스트는 각 챕터가 manifest·spine·목차에 등장하는지, 필수 메타(title/author/language/uuid)가 들어가는지 검증. uuid는 인자로 주입(테스트 결정성 확보).

**Step 5: 커밋** — `git commit -m "feat: OPF/NCX/nav 매니페스트 생성 (TDD)"`

### Task 4.3: JSZip로 EPUB 패키징 (TDD)

**Files:**
- Create: `src/core/epub/build.ts`
- Test: `src/core/epub/build.test.ts`

**Step 1: 실패 테스트** — 생성된 zip(Blob/Uint8Array)을 JSZip으로 다시 열어 필수 엔트리 존재 확인

```ts
// src/core/epub/build.test.ts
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
    expect(await zip.file('mimetype')!.async('string')).toBe('application/epub+zip')
  })
})
```

**Step 2~4:** 구현 — mimetype은 무압축(STORE) 첫 엔트리로, container.xml, OEBPS에 opf/ncx/nav/챕터 xhtml/css/이미지 작성. 이미지(blob/data URL)는 디코딩해 `OEBPS/images/`에 저장하고 src를 상대경로로 치환. 통과 확인.

```ts
// src/core/epub/build.ts (요지)
import JSZip from 'jszip'
import { BookModel } from '../model/types'
import { chapterToXhtml } from './serialize'
import { buildOpf, buildNcx, buildNav } from './manifest'

const CONTAINER = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`

const CSS = `body{font-family:serif;line-height:1.8;margin:1em}h1,h2,h3{line-height:1.4}img{max-width:100%}`

export async function buildEpub(book: BookModel, opts: { uuid: string }): Promise<Blob> {
  const zip = new JSZip()
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' })
  zip.file('META-INF/container.xml', CONTAINER)
  const oebps = zip.folder('OEBPS')!
  oebps.file('styles/main.css', CSS)

  // TODO: 이미지 추출·저장 + src 치환 (Task 4.4에서 강화)
  book.chapters.forEach((ch, i) => {
    oebps.file(`text/ch${i + 1}.xhtml`, chapterToXhtml(ch))
  })
  oebps.file('content.opf', buildOpf(book, opts.uuid))
  oebps.file('toc.ncx', buildNcx(book, opts.uuid))
  oebps.file('nav.xhtml', buildNav(book))

  return zip.generateAsync({ type: 'blob', mimeType: 'application/epub+zip' })
}
```

**Step 5: 커밋** — `git commit -m "feat: JSZip 기반 EPUB 패키징 (TDD)"`

### Task 4.4: 이미지 임베딩 처리 (TDD)
data/blob URL 이미지를 바이너리로 디코딩해 `OEBPS/images/`에 저장하고 manifest에 등록, 챕터 src를 상대경로로 치환. 테스트: 이미지 블록 포함 책을 빌드 → zip에 이미지 파일과 opf manifest 항목 존재 확인. 커밋.

---

## Phase 5 — IndexedDB 임시 저장

### Task 5.1: 저장소 래퍼 (TDD, idb)

**Files:**
- Create: `src/core/storage/db.ts`
- Test: `src/core/storage/db.test.ts` (fake-indexeddb)

**Step 1:** `npm install -D fake-indexeddb` 후 테스트에서 import. `saveProject(book)`, `loadProject(id)`, `listProjects()`, `deleteProject(id)`, 그리고 `purgeExpired(maxAgeMs)` 구현 (며칠 지난 항목 자동 삭제 → "임시 저장" 요구 충족). 각 함수 단위 테스트.

```ts
// src/core/storage/db.ts (요지)
import { openDB } from 'idb'
import { BookModel } from '../model/types'

export interface StoredProject { id: string; book: BookModel; updatedAt: number }

const dbp = () => openDB('epub-studio', 1, {
  upgrade(db) { db.createObjectStore('projects', { keyPath: 'id' }) },
})

export async function saveProject(p: StoredProject) { (await dbp()).put('projects', p) }
export async function loadProject(id: string) { return (await dbp()).get('projects', id) }
export async function listProjects() { return (await dbp()).getAll('projects') }
export async function deleteProject(id: string) { (await dbp()).delete('projects', id) }
export async function purgeExpired(maxAgeMs: number, now: number) {
  const db = await dbp()
  const all = await db.getAll('projects')
  for (const p of all) if (now - p.updatedAt > maxAgeMs) await db.delete('projects', p.id)
}
```

**Step 5: 커밋** — `git commit -m "feat: IndexedDB 임시 저장소 + 만료 정리 (TDD)"`

---

## Phase 6 — Web Worker 변환 래퍼 + 에러 처리

### Task 6.1: 변환을 Web Worker로 분리
- Create `src/workers/convert.worker.ts` — `convertFile` 호출, 진행률·결과·에러를 postMessage
- Create `src/core/convert/run-in-worker.ts` — 메인 스레드용 Promise 래퍼(진행률 콜백)
- 손상/암호/빈/100MB초과 파일에 대한 한국어 에러 메시지 매핑 함수 `toUserMessage(err)` 작성 + 단위 테스트
- 커밋

---

## Phase 7~11 — UI (Next.js App Router)

UI 컴포넌트는 로직(core)을 호출만 한다. 상태는 단일 store(예: zustand 또는 React context)로 관리.

### Task 7.1: 앱 셸 + 4단계 라우팅/상태
- `src/app/page.tsx`(업로드), 단계 전환은 클라이언트 상태로 처리(단일 페이지 + step state 권장)
- 전역 store: `currentBook`, `step`, `projectId` / `setBook`, `updateChapter` 등 액션
- 커밋

### Task 7.2: 업로드 화면 (드래그&드롭)
- 드롭존 컴포넌트, 변환 시작 → Web Worker → 진행률 바
- 변환 실패 시 한국어 에러 토스트
- 커밋

### Task 7.3: 변환 미리보기 화면
- 추출된 챕터·블록 요약 표시, "편집 시작" 버튼
- 커밋

### Task 8.x: 본문 탭 편집기
- 챕터 선택 사이드바 + 본문 리치텍스트 편집(contenteditable 기반 경량 에디터 또는 가벼운 라이브러리)
- 굵게/기울임/제목/목록/인용, 찾기·바꾸기, 이미지 alt 편집
- "문단 자동 병합" 액션(잘못된 줄바꿈 정리) — 순수 함수로 구현 + 단위 테스트
- 변경 시 자동저장(IndexedDB, 디바운스)
- 커밋(기능 단위)

### Task 9.x: 구조 탭
- 챕터 추가·삭제·드래그 정렬·이름변경, 분할/병합
- 헤딩 기반 TOC 자동 생성 + 수동 보정
- 정렬/분할/병합 로직은 순수 함수 + 단위 테스트
- 커밋

### Task 10.x: 표지 & 정보 탭
- 표지 업로드 + 제목 기반 기본 표지 생성(canvas)
- 메타데이터 폼, 스타일 프리셋 선택
- 커밋

### Task 11.x: 실시간 미리보기 (epub.js)
- 현재 모델을 buildEpub → Blob → epub.js로 우측 렌더링(디바운스)
- 커밋

---

## Phase 12 — 내보내기

### Task 12.1: EPUB 다운로드
- buildEpub 결과 Blob을 `<a download>`로 저장, 파일명은 제목 기반
- 내보내기 전 간단 유효성 점검(제목/챕터 존재) → 경고
- 커밋

---

## Phase 13 — E2E + 배포

### Task 13.1: Playwright E2E
- 샘플 DOCX 업로드 → 편집 → 내보내기까지 happy-path 1개
- `e2e/convert-flow.spec.ts`, `npm run e2e`로 통과 확인
- 커밋

### Task 13.2: EPUB 유효성 점검
- 생성 EPUB을 epubcheck(또는 동등 규칙 테스트)로 검증하는 통합 테스트
- 커밋

### Task 13.3: Vercel 배포
- 빌드 확인 `npm run build`
- Vercel 배포(별도 스킬/사용자 확인 후), 배포 후 og-tags-pre-deploy 스킬로 메타 점검
- 커밋

---

## 완료 기준 (Definition of Done)
- DOCX·텍스트 PDF 업로드 → 챕터·목차 자동 인식
- 본문/구조/표지 탭에서 편집 + 자동저장 + 새로고침 복구
- 유효한 EPUB3 다운로드(주요 리더기에서 열림)
- 변환 실패·손상 파일에 한국어 에러 안내
- 핵심 로직 단위 테스트 + happy-path E2E 통과
