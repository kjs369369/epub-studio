"use client";

import { useCallback, useRef, useState } from "react";
import { convertFile } from "@/core/convert";
import type { Block, BookModel } from "@/core/model/types";

type Stage = "upload" | "converting" | "preview" | "error";

export default function Home() {
  const [stage, setStage] = useState<Stage>("upload");
  const [book, setBook] = useState<BookModel | null>(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setStage("converting");
    setError("");
    try {
      const result = await convertFile(file);
      setBook(result);
      setStage("preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "변환 중 오류가 발생했습니다.");
      setStage("error");
    }
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile],
  );

  const reset = () => {
    setBook(null);
    setError("");
    setStage("upload");
  };

  return (
    <main className="flex-1">
      {/* 상단 바 */}
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-6">
          <span className="text-[17px] font-semibold tracking-tight">EPUB Studio</span>
          <span className="ml-3 text-[13px] text-muted">PDF·워드 → EPUB</span>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-16">
        {stage === "upload" && (
          <section className="text-center">
            <h1 className="mx-auto max-w-2xl text-[44px] font-semibold leading-[1.08] tracking-tight">
              전자책을 EPUB으로,
              <br />
              브라우저에서 바로.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[19px] text-muted">
              PDF나 워드 파일을 올리면 자동으로 변환합니다. 파일은 서버로 전송되지 않고
              브라우저 안에서만 처리됩니다.
            </p>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={`mx-auto mt-12 flex max-w-xl cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-8 py-16 transition-colors ${
                dragOver
                  ? "border-accent bg-accent/5"
                  : "border-border bg-card hover:border-accent/50"
              }`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4M12 4l-4 4M12 4l4 4" />
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                </svg>
              </div>
              <p className="mt-5 text-[17px] font-medium">파일을 끌어다 놓거나 클릭하세요</p>
              <p className="mt-1 text-[13px] text-muted">PDF, DOCX 지원</p>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                }}
              />
            </div>
          </section>
        )}

        {stage === "converting" && (
          <section className="flex flex-col items-center py-24">
            <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-border border-t-accent" />
            <p className="mt-6 text-[17px] text-muted">변환하는 중…</p>
          </section>
        )}

        {stage === "error" && (
          <section className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-10 text-center">
            <p className="text-[17px] font-medium text-red-600">{error}</p>
            <button
              onClick={reset}
              className="mt-6 rounded-full bg-accent px-6 py-2.5 text-[15px] font-medium text-white transition-opacity hover:opacity-90"
            >
              다시 시도
            </button>
          </section>
        )}

        {stage === "preview" && book && <PreviewView book={book} onReset={reset} />}
      </div>
    </main>
  );
}

function PreviewView({ book, onReset }: { book: BookModel; onReset: () => void }) {
  const totalBlocks = book.chapters.reduce((n, c) => n + c.blocks.length, 0);
  return (
    <section>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[13px] text-muted">변환 완료</p>
          <h2 className="mt-1 text-[28px] font-semibold tracking-tight">
            {book.metadata.title || "제목 없음"}
          </h2>
          <p className="mt-1 text-[15px] text-muted">
            챕터 {book.chapters.length}개 · 블록 {totalBlocks}개
          </p>
        </div>
        <button
          onClick={onReset}
          className="rounded-full border border-border bg-card px-5 py-2 text-[14px] font-medium transition-colors hover:bg-background"
        >
          다른 파일
        </button>
      </div>

      <div className="mt-8 space-y-4">
        {book.chapters.map((ch, i) => (
          <article key={ch.id} className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[18px] font-semibold">
                <span className="mr-2 text-muted">{i + 1}.</span>
                {ch.title}
              </h3>
              <span className="text-[13px] text-muted">{ch.blocks.length}블록</span>
            </div>
            <div className="mt-4 space-y-2">
              {ch.blocks.slice(0, 6).map((b, j) => (
                <BlockLine key={j} block={b} />
              ))}
              {ch.blocks.length > 6 && (
                <p className="text-[13px] text-muted">… 외 {ch.blocks.length - 6}개</p>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BlockLine({ block }: { block: Block }) {
  if (block.type === "heading")
    return (
      <p className="text-[15px] font-semibold">
        <Tag>H{block.level}</Tag>
        {block.text}
      </p>
    );
  if (block.type === "image")
    return (
      <p className="text-[14px] text-muted">
        <Tag>이미지</Tag>
        {block.alt || "(설명 없음)"}
      </p>
    );
  if (block.type === "list")
    return (
      <p className="text-[14px] text-muted">
        <Tag>목록</Tag>
        {block.items.length}개 항목
      </p>
    );
  const text = "html" in block ? block.html.replace(/<[^>]+>/g, "") : "";
  return (
    <p className="line-clamp-2 text-[14px] text-foreground/80">
      <Tag>본문</Tag>
      {text}
    </p>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="mr-2 inline-block rounded-md bg-background px-1.5 py-0.5 align-middle text-[11px] font-medium text-muted">
      {children}
    </span>
  );
}
