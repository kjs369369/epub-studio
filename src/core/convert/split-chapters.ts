import { Block, Chapter } from '../model/types'
import { newChapter } from '../model/factory'

// h1(level 1) 헤딩을 만날 때마다 새 챕터로 분리한다.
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
