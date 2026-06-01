// 로컬 dev 서버 스크린샷 (편집기 + 실시간 미리보기 + 복구 카드)
import { chromium } from "@playwright/test";

const URL = "http://localhost:3000/";
const SAMPLE = "C:/Users/kjs36/sample.docx";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// 1) 업로드 → 변환 → 편집기
await page.goto(URL, { waitUntil: "networkidle" });
await page.setInputFiles('input[type="file"]', SAMPLE);
await page.waitForSelector("text=책 제목", { timeout: 15000 });
await page.waitForTimeout(800);
await page.screenshot({ path: "C:/Users/kjs36/shot-editor.png", fullPage: true });

// 2) 실시간 미리보기 패널 열기
await page.click('button:has-text("미리보기")');
await page.waitForTimeout(2500); // epub 빌드 + 렌더 대기
await page.screenshot({ path: "C:/Users/kjs36/shot-preview.png" });

// 3) 복구 카드: 다른 파일로 돌아가기
await page.click('button:has-text("미리보기 닫기")').catch(() => {});
await page.click('button:has-text("다른 파일")');
await page.waitForSelector("text=이어서 작업하기", { timeout: 8000 });
await page.waitForTimeout(400);
await page.screenshot({ path: "C:/Users/kjs36/shot-resume.png" });

await browser.close();
console.log("스크린샷 3장 저장 완료");
