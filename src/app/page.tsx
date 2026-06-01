"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { convertFile } from "@/core/convert";
import { downloadEpub } from "@/core/epub/build";
import { genId } from "@/core/model/factory";
import {
  saveProject,
  getMostRecent,
  purgeExpired,
  deleteProject,
  type StoredProject,
} from "@/core/storage/db";
import type { BookModel } from "@/core/model/types";
import ThemeToggle from "@/components/ThemeToggle";
import Editor from "@/components/Editor";

type Stage = "upload" | "converting" | "edit" | "error";

const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000; // 임시 저장 보관 3일

export default function Home() {
  const [stage, setStage] = useState<Stage>("upload");
  const [book, setBook] = useState<BookModel | null>(null);
  const [error, setError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [fileName, setFileName] = useState("");
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [resume, setResume] = useState<StoredProject | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // 시작 시: 오래된 임시 저장 정리 + 가장 최근 작업 복구 후보 찾기
  useEffect(() => {
    (async () => {
      try {
        await purgeExpired(MAX_AGE_MS, Date.now());
        const recent = await getMostRecent();
        if (recent) setResume(recent);
      } catch {}
    })();
  }, []);

  // 자동 저장: 편집 중 book이 바뀌면 디바운스 저장
  useEffect(() => {
    if (stage !== "edit" || !book || !projectId) return;
    const t = setTimeout(async () => {
      try {
        await saveProject({ id: projectId, book, fileName, updatedAt: Date.now() });
        setSavedAt(Date.now());
      } catch {}
    }, 800);
    return () => clearTimeout(t);
  }, [book, stage, projectId, fileName]);

  const handleFile = useCallback(async (file: File) => {
    setStage("converting");
    setError("");
    try {
      const result = await convertFile(file);
      const id = genId("proj");
      setProjectId(id);
      setFileName(file.name);
      setBook(result);
      setResume(null);
      setStage("edit");
      try {
        await saveProject({ id, book: result, fileName: file.name, updatedAt: Date.now() });
        setSavedAt(Date.now());
      } catch {}
    } catch (e) {
      setError(e instanceof Error ? e.message : "변환 중 오류가 발생했습니다.");
      setStage("error");
    }
  }, []);

  const restoreProject = (p: StoredProject) => {
    setProjectId(p.id);
    setFileName(p.fileName);
    setBook(p.book);
    setResume(null);
    setStage("edit");
  };

  const discardResume = async () => {
    if (resume) await deleteProject(resume.id);
    setResume(null);
  };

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
    setProjectId("");
    setSavedAt(null);
    setStage("upload");
    // 방금까지 작업하던 것을 복구 후보로 다시 노출
    getMostRecent()
      .then((r) => setResume(r ?? null))
      .catch(() => {});
  };

  const onExport = async () => {
    if (!book) return;
    setExporting(true);
    try {
      await downloadEpub(book);
    } catch {
      setError("EPUB을 만드는 중 오류가 발생했습니다.");
      setStage("error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className="flex-1">
      {/* 상단 바 */}
      <header className="sticky top-0 z-10 border-b border-border bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-6">
          <button onClick={reset} className="text-[17px] font-semibold tracking-tight">
            EPUB Studio
          </button>
          <span className="ml-3 hidden text-[13px] text-muted sm:inline">PDF·워드 → EPUB</span>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* 상단 간단 설명: 3단계 */}
      <div className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 py-3 text-[13px] text-muted">
          <span>
            <strong className="text-foreground">① 올리기</strong> PDF·워드 파일 선택
          </span>
          <span className="hidden sm:inline">→</span>
          <span>
            <strong className="text-foreground">② 편집</strong> 챕터·본문 다듬기
          </span>
          <span className="hidden sm:inline">→</span>
          <span>
            <strong className="text-foreground">③ 내보내기</strong> EPUB 파일 다운로드
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-6 py-12">
        {stage === "upload" && (
          <section className="text-center">
            <h1 className="mx-auto max-w-2xl text-[44px] font-semibold leading-[1.08] tracking-tight">
              전자책을 EPUB으로,
              <br />
              브라우저에서 바로.
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-[19px] text-muted">
              PDF나 워드 파일을 올리면 자동으로 변환합니다. 파일은 서버로 전송되지 않고 브라우저
              안에서만 처리됩니다.
            </p>

            {resume && (
              <div className="mx-auto mt-10 flex max-w-xl items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-left">
                <div className="min-w-0">
                  <p className="text-[13px] text-muted">이어서 작업하기</p>
                  <p className="mt-0.5 truncate text-[15px] font-semibold">
                    {resume.book.metadata.title || resume.fileName}
                  </p>
                  <p className="mt-0.5 text-[12px] text-muted">
                    챕터 {resume.book.chapters.length}개 · 자동 저장됨
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={discardResume}
                    className="rounded-full border border-border px-4 py-2 text-[13px] font-medium text-muted transition-colors hover:text-foreground"
                  >
                    삭제
                  </button>
                  <button
                    onClick={() => restoreProject(resume)}
                    className="rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
                  >
                    이어서 편집
                  </button>
                </div>
              </div>
            )}

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              className={`mx-auto mt-12 flex max-w-xl cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed px-8 py-16 transition-colors ${
                dragOver ? "border-accent bg-accent/5" : "border-border bg-card hover:border-accent/50"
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

        {stage === "edit" && book && (
          <Editor
            book={book}
            onChange={setBook}
            onBack={reset}
            onExport={onExport}
            exporting={exporting}
            savedAt={savedAt}
          />
        )}
      </div>
    </main>
  );
}
