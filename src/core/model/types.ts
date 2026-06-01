// 중간 문서 모델 — 모든 변환·편집·EPUB 빌더가 공유하는 공통 구조

export type BlockType = 'heading' | 'paragraph' | 'image' | 'list' | 'quote'

export interface HeadingBlock {
  type: 'heading'
  level: 1 | 2 | 3
  text: string
}
export interface ParagraphBlock {
  type: 'paragraph'
  html: string
}
export interface ImageBlock {
  type: 'image'
  src: string
  alt: string
}
export interface ListBlock {
  type: 'list'
  ordered: boolean
  items: string[]
}
export interface QuoteBlock {
  type: 'quote'
  html: string
}

export type Block = HeadingBlock | ParagraphBlock | ImageBlock | ListBlock | QuoteBlock

export interface Chapter {
  id: string
  title: string
  blocks: Block[]
}

export interface BookMetadata {
  title: string
  author: string
  language: string // 기본 'ko'
  publisher?: string
  description?: string
  isbn?: string
  cover?: string | null // blob URL 또는 data URL
}

export interface BookModel {
  metadata: BookMetadata
  chapters: Chapter[]
}
