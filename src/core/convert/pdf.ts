import * as pdfjs from 'pdfjs-dist'
import { BookModel } from '../model/types'
import { createEmptyBook } from '../model/factory'
import { groupLines, classifyLines, stripRepeatingHeaders, TextItem } from './pdf-heuristics'
import { splitIntoChapters } from './split-chapters'

let workerReady = false
function ensureWorker() {
  if (workerReady) return
  // 브라우저 번들러가 워커 파일 경로를 해석하도록 설정
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString()
  workerReady = true
}

// 텍스트 기반 PDF(ArrayBuffer) → 중간 문서 모델.
// 좌표·폰트 크기 휴리스틱으로 구조를 복원하고, 사람이 편집기에서 보정하는 것을 전제로 한다.
export async function convertPdf(buffer: ArrayBuffer, fileName: string): Promise<BookModel> {
  ensureWorker()
  const pdf = await pdfjs.getDocument({ data: buffer }).promise
  const pageLineTexts: string[][] = []
  const pageItems: TextItem[][] = []

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const raw = content.items as Array<{ str?: string; transform: number[]; height?: number }>
    const items: TextItem[] = raw
      .filter((it) => typeof it.str === 'string')
      .map((it) => ({
        str: it.str as string,
        x: it.transform[4],
        y: it.transform[5],
        fontSize: Math.abs(it.transform[0]) || it.height || 11,
      }))
    pageItems.push(items)
    pageLineTexts.push(groupLines(items).map((l) => l.text))
  }

  // 반복 머리말/꼬리말·페이지번호 제거 후 남은 텍스트만 사용
  const kept = new Set(stripRepeatingHeaders(pageLineTexts).flat())
  const allLines = pageItems.flatMap((items) => groupLines(items)).filter((l) => kept.has(l.text))
  const blocks = classifyLines(allLines)

  const book = createEmptyBook()
  book.metadata.title = fileName.replace(/\.pdf$/i, '')
  book.chapters = splitIntoChapters(blocks)
  return book
}
