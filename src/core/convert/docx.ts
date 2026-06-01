import mammoth from 'mammoth'
import { BookModel } from '../model/types'
import { createEmptyBook } from '../model/factory'
import { htmlToBlocks } from './html-to-blocks'
import { splitIntoChapters } from './split-chapters'

// DOCX(ArrayBuffer) → 중간 문서 모델.
// mammoth가 워드 스타일을 의미 기반 HTML로 변환해 주므로 구조 인식 품질이 좋다.
export async function convertDocx(buffer: ArrayBuffer, fileName: string): Promise<BookModel> {
  const { value: html } = await mammoth.convertToHtml({ arrayBuffer: buffer })
  const blocks = htmlToBlocks(html)
  const book = createEmptyBook()
  book.metadata.title = fileName.replace(/\.docx$/i, '')
  book.chapters = splitIntoChapters(blocks)
  return book
}
