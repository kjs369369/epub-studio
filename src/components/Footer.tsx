export default function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[15px] font-semibold tracking-tight">KAEA &amp; AICLab</p>
            <p className="mt-1 text-[13px] text-muted">
              김진수 · AICLab 대표 · KAEA 협회장
            </p>
            <p className="mt-3 text-[13px] text-muted">
              서울특별시 서초구 서초중앙로2길 35 (서초동)
            </p>
          </div>
          <div className="space-y-1 text-[13px] text-muted sm:text-right">
            <p>
              <a href="tel:01089219536" className="transition-colors hover:text-foreground">
                010-8921-9536
              </a>
            </p>
            <p>
              <a href="mailto:info@aiclab2020.com" className="transition-colors hover:text-foreground">
                info@aiclab2020.com
              </a>
            </p>
            <p>
              <a
                href="https://kimjinsoo.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-foreground"
              >
                kimjinsoo.vercel.app
              </a>
            </p>
          </div>
        </div>
        <p className="mt-8 text-[12px] text-muted">
          © 2026 KAEA &amp; AICLab. EPUB Studio — 파일은 서버에 저장되지 않고 브라우저에서만 처리됩니다.
        </p>
      </div>
    </footer>
  );
}
