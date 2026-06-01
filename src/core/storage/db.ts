import { openDB, type IDBPDatabase } from 'idb'
import { BookModel } from '../model/types'

export interface StoredProject {
  id: string
  book: BookModel
  fileName: string
  updatedAt: number // epoch ms
}

const DB_NAME = 'epub-studio'
const STORE = 'projects'

let dbPromise: Promise<IDBPDatabase> | null = null
function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

export async function saveProject(p: StoredProject): Promise<void> {
  const db = await getDb()
  await db.put(STORE, p)
}

export async function loadProject(id: string): Promise<StoredProject | undefined> {
  const db = await getDb()
  return db.get(STORE, id)
}

export async function listProjects(): Promise<StoredProject[]> {
  const db = await getDb()
  const all = (await db.getAll(STORE)) as StoredProject[]
  return all.sort((a, b) => b.updatedAt - a.updatedAt)
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDb()
  await db.delete(STORE, id)
}

// 가장 최근 작업 프로젝트
export async function getMostRecent(): Promise<StoredProject | undefined> {
  return (await listProjects())[0]
}

// maxAgeMs 보다 오래된 임시 저장 프로젝트를 정리한다.
export async function purgeExpired(maxAgeMs: number, now: number): Promise<number> {
  const db = await getDb()
  const all = (await db.getAll(STORE)) as StoredProject[]
  let removed = 0
  for (const p of all) {
    if (now - p.updatedAt > maxAgeMs) {
      await db.delete(STORE, p.id)
      removed += 1
    }
  }
  return removed
}
