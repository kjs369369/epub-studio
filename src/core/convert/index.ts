import { convertDocx } from './docx'
import { BookModel } from '../model/types'

// 파일 확장자에 따라 적절한 변환기로 분기한다.
// (PDF 변환은 Phase 3에서 추가)
export async function convertFile(file: File): Promise<BookModel> {
  const name = file.name.toLowerCase()
  const buffer = await file.arrayBuffer()
  if (name.endsWith('.docx')) return convertDocx(buffer, file.name)
  if (name.endsWith('.pdf')) {
    const { convertPdf } = await import('./pdf')
    return convertPdf(buffer, file.name)
  }
  throw new Error('지원하지 않는 형식입니다. PDF 또는 워드(DOCX) 파일을 올려주세요.')
}
