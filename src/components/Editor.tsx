"use client";

import { useState } from "react";
import type { Block, BookModel, Chapter } from "@/core/model/types";
import { newChapter } from "@/core/model/factory";
import PreviewPanel from "@/components/PreviewPanel";

interface Props {
  book: BookModel;
  onChange: (book: BookModel) => void;
  onBack: () => void;
  onExport: () => void;
  exporting: boolean;
  savedAt: number | null;
}

// 텍스트 편집 편의를 위해 html에서 태그를 제거한 평문을 추출
const toText = (html: string) => html.replace(/<[^>]+>/g, "").trim();
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default function Editor({ book, onChange, onBack, onExport, exporting, savedAt }: Props) {
  const [selectedId, setSelectedId] = useState(book.chapters[0]?.id ?? "");
  const [showPreview, setShowPreview] = useState(false);
  const selected = book.chapters.find((c) => c.id === selectedId) ?? book.chapters[0];

  // 불변 업데이트 헬퍼
  const update = (mutate: (draft: BookModel) => void) => {
    const draft: BookModel = structuredClone(book);
    mutate(draft);
    onChange(draft);
  };

  const setMeta = (key: "title" | "author", value: string) =>
    update((d) => {
      d.metadata[key] = value;
    });

  const findChapter = (d: BookModel) => d.chapters.find((c) => c.id === selected?.id);

  const setChapterTitle = (title: string) =>
    update((d) => {
      const ch = findChapter(d);
      if (ch) ch.title = title;
    });

  const moveChapter = (id: string, dir: -1 | 1) =>
    update((d) => {
      const i = d.chapters.findIndex((c) => c.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.chapters.length) return;
      [d.chapters[i], d.chapters[j]] = [d.chapters[j], d.chapters[i]];
    });

  const deleteChapter = (id: string) =>
    update((d) => {
      d.chapters = d.chapters.filter((c) => c.id !== id);
    });

  const addChapter = () => {
    const ch = newChapter(`새 챕터`);
    update((d) => {
      d.chapters.push(ch);
    });
    setSelectedId(ch.id);
  };

  const setBlock = (idx: number, block: Block) =>
    update((d) => {
      const ch = findChapter(d);
      if (ch) ch.blocks[idx] = block;
    });

  const deleteBlock = (idx: number) =>
    update((d) => {
      const ch = findChapter(d);
      if (ch) ch.blocks.splice(idx, 1);
    });

  const moveBlock = (idx: number, dir: -1 | 1) =>
    update((d) => {
      const ch = findChapter(d);
      if (!ch) return;
      const j = idx + dir;
      if (j < 0 || j >= ch.blocks.length) return;
      [ch.blocks[idx], ch.blocks[j]] = [ch.blocks[j], ch.blocks[idx]];
    });

  const addParagraph = () =>
    update((d) => {
      const ch = findChapter(d);
      if (ch) ch.blocks.push({ type: "paragraph", html: "" });
    });

  return (
    <div>
      {/* 상단: 책 정보 + 액션 */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <Field label="책 제목">
            <input
              value={book.metadata.title}
              onChange={(e) => setMeta("title", e.target.value)}
              placeholder="제목을 입력하세요"
              className="input"
            />
          </Field>
          <Field label="저자">
            <input
              value={book.metadata.author}
              onChange={(e) => setMeta("author", e.target.value)}
              placeholder="저자명"
              className="input"
            />
          </Field>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {savedAt && <span className="text-[12px] text-muted">자동 저장됨</span>}
          <button onClick={onBack} className="btn-secondary">
            다른 파일
          </button>
          <button onClick={() => setShowPreview(true)} className="btn-secondary">
            미리보기
          </button>
          <button onClick={onExport} disabled={exporting} className="btn-primary">
            {exporting ? "만드는 중…" : "EPUB으로 내보내기"}
          </button>
        </div>
      </div>

      <PreviewPanel book={book} open={showPreview} onClose={() => setShowPreview(false)} />

      <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* 챕터 목록 */}
        <aside className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[13px] font-semibold uppercase tracking-wide text-muted">챕터</h3>
            <button onClick={addChapter} className="text-[13px] font-medium text-accent">
              + 추가
            </button>
          </div>
          <ul className="space-y-1.5">
            {book.chapters.map((ch, i) => (
              <li key={ch.id}>
                <div
                  className={`group flex items-center gap-1 rounded-xl border px-3 py-2.5 transition-colors ${
                    ch.id === selected?.id
                      ? "border-accent bg-accent/5"
                      : "border-border bg-card hover:border-accent/40"
                  }`}
                >
                  <button
                    onClick={() => setSelectedId(ch.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className="mr-1 text-[12px] text-muted">{i + 1}.</span>
                    <span className="truncate text-[14px] font-medium">
                      {ch.title || "(제목 없음)"}
                    </span>
                  </button>
                  <span className="text-[11px] text-muted">{ch.blocks.length}</span>
                  <div className="flex flex-col">
                    <IconBtn onClick={() => moveChapter(ch.id, -1)} label="위로">▲</IconBtn>
                    <IconBtn onClick={() => moveChapter(ch.id, 1)} label="아래로">▼</IconBtn>
                  </div>
                  <IconBtn onClick={() => deleteChapter(ch.id)} label="삭제">✕</IconBtn>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        {/* 선택 챕터 본문 편집 */}
        <main className="min-w-0">
          {selected ? (
            <ChapterEditor
              key={selected.id}
              chapter={selected}
              onTitle={setChapterTitle}
              onBlock={setBlock}
              onDeleteBlock={deleteBlock}
              onMoveBlock={moveBlock}
              onAddParagraph={addParagraph}
            />
          ) : (
            <p className="text-[14px] text-muted">챕터를 추가하세요.</p>
          )}
        </main>
      </div>
    </div>
  );
}

function ChapterEditor({
  chapter,
  onTitle,
  onBlock,
  onDeleteBlock,
  onMoveBlock,
  onAddParagraph,
}: {
  chapter: Chapter;
  onTitle: (t: string) => void;
  onBlock: (idx: number, b: Block) => void;
  onDeleteBlock: (idx: number) => void;
  onMoveBlock: (idx: number, dir: -1 | 1) => void;
  onAddParagraph: () => void;
}) {
  return (
    <div>
      <Field label="챕터 제목">
        <input value={chapter.title} onChange={(e) => onTitle(e.target.value)} className="input" />
      </Field>

      <div className="mt-5 space-y-3">
        {chapter.blocks.map((block, idx) => (
          <div key={idx} className="rounded-2xl border border-border bg-card p-3">
            <div className="mb-2 flex items-center justify-between">
              <BlockBadge block={block} />
              <div className="flex items-center gap-1">
                <IconBtn onClick={() => onMoveBlock(idx, -1)} label="위로">▲</IconBtn>
                <IconBtn onClick={() => onMoveBlock(idx, 1)} label="아래로">▼</IconBtn>
                <IconBtn onClick={() => onDeleteBlock(idx)} label="삭제">✕</IconBtn>
              </div>
            </div>
            <BlockBody block={block} onChange={(b) => onBlock(idx, b)} />
          </div>
        ))}
      </div>

      <button
        onClick={onAddParagraph}
        className="mt-4 w-full rounded-xl border border-dashed border-border py-3 text-[14px] font-medium text-muted transition-colors hover:border-accent hover:text-accent"
      >
        + 문단 추가
      </button>
    </div>
  );
}

function BlockBody({ block, onChange }: { block: Block; onChange: (b: Block) => void }) {
  if (block.type === "heading")
    return (
      <div className="flex gap-2">
        <select
          value={block.level}
          onChange={(e) => onChange({ ...block, level: Number(e.target.value) as 1 | 2 | 3 })}
          className="input"
          style={{ width: 72 }}
        >
          <option value={1}>H1</option>
          <option value={2}>H2</option>
          <option value={3}>H3</option>
        </select>
        <input
          value={block.text}
          onChange={(e) => onChange({ ...block, text: e.target.value })}
          className="input font-semibold"
        />
      </div>
    );
  if (block.type === "image")
    return (
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={block.src} alt={block.alt} className="h-16 w-16 rounded-lg object-cover" />
        <input
          value={block.alt}
          onChange={(e) => onChange({ ...block, alt: e.target.value })}
          placeholder="이미지 설명(대체 텍스트)"
          className="input"
        />
      </div>
    );
  if (block.type === "list")
    return (
      <textarea
        value={block.items.join("\n")}
        onChange={(e) => onChange({ ...block, items: e.target.value.split("\n").filter(Boolean) })}
        rows={Math.max(2, block.items.length)}
        className="input"
        placeholder="한 줄에 항목 하나"
      />
    );
  // paragraph / quote
  const text = toText(block.html);
  return (
    <textarea
      value={text}
      onChange={(e) => onChange({ ...block, html: escapeHtml(e.target.value) } as Block)}
      rows={Math.max(2, Math.ceil(text.length / 50))}
      className="input leading-relaxed"
      placeholder="본문을 입력하세요"
    />
  );
}

function BlockBadge({ block }: { block: Block }) {
  const label =
    block.type === "heading"
      ? `제목 H${block.level}`
      : block.type === "image"
        ? "이미지"
        : block.type === "list"
          ? "목록"
          : block.type === "quote"
            ? "인용"
            : "본문";
  return (
    <span className="rounded-md bg-background px-2 py-0.5 text-[11px] font-medium text-muted">
      {label}
    </span>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}

function IconBtn({
  onClick,
  label,
  children,
}: {
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex h-5 w-5 items-center justify-center rounded text-[10px] text-muted transition-colors hover:bg-background hover:text-foreground"
    >
      {children}
    </button>
  );
}
