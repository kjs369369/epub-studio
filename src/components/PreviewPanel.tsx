"use client";

import { useEffect, useRef, useState } from "react";
import { buildEpub } from "@/core/epub/build";
import type { BookModel } from "@/core/model/types";

interface Props {
  book: BookModel;
  open: boolean;
  onClose: () => void;
}

// epub.js 최소 타입 (공식 타입이 ArrayBuffer 입력을 까다롭게 다뤄 직접 정의)
type Rendition = { display: () => Promise<void>; destroy: () => void };
type EpubBook = {
  renderTo: (el: HTMLElement, opts: Record<string, unknown>) => Rendition;
  destroy: () => void;
};
type EpubFactory = (input: ArrayBuffer) => EpubBook;

// 현재 편집 중인 책을 EPUB으로 빌드해 epub.js로 실시간 렌더링한다.
export default function PreviewPanel({ book, open, onClose }: Props) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    // 렌더 인스턴스 정리용 핸들
    let rendition: Rendition | null = null;
    let epubBook: EpubBook | null = null;

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const blob = await buildEpub(book);
        const buffer = await blob.arrayBuffer();
        if (cancelled || !viewerRef.current) return;

        const ePub = ((await import("epubjs")).default as unknown) as EpubFactory;
        viewerRef.current.innerHTML = "";
        epubBook = ePub(buffer);
        rendition = epubBook.renderTo(viewerRef.current, {
          width: "100%",
          height: "100%",
          flow: "scrolled-doc",
          spread: "none",
        });
        await rendition.display();
      } catch {
        if (viewerRef.current)
          viewerRef.current.innerHTML =
            '<p style="padding:1rem;color:#86868b">미리보기를 만들 수 없습니다.</p>';
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 600); // 디바운스: 편집이 멈춘 뒤 갱신

    return () => {
      cancelled = true;
      clearTimeout(timer);
      try {
        rendition?.destroy();
        epubBook?.destroy();
      } catch {}
    };
  }, [book, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-20 flex w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-2">
          <span className="text-[15px] font-semibold">미리보기</span>
          {loading && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-border border-t-accent" />
          )}
        </div>
        <button
          onClick={onClose}
          aria-label="미리보기 닫기"
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-background hover:text-foreground"
        >
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-hidden bg-white">
        <div ref={viewerRef} className="h-full w-full" />
      </div>
    </div>
  );
}
