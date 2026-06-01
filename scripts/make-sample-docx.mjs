// 데모/테스트용 최소 DOCX 생성기 (jszip 사용)
import JSZip from "jszip";
import { writeFileSync } from "fs";

const paras = [
  { style: "Heading1", text: "1장. 시작하며" },
  { style: "Normal", text: "이 책은 EPUB Studio 데모를 위한 샘플 원고입니다." },
  { style: "Normal", text: "PDF나 워드를 올리면 자동으로 챕터와 본문을 추출합니다." },
  { style: "Heading1", text: "2장. 변환 원리" },
  { style: "Normal", text: "워드의 제목 스타일은 챕터 경계로, 본문은 문단으로 매핑됩니다." },
  { style: "Heading2", text: "2.1 중간 문서 모델" },
  { style: "Normal", text: "모든 입력은 공통 JSON 모델로 변환된 뒤 EPUB으로 조립됩니다." },
  { style: "Heading1", text: "3장. 마치며" },
  { style: "Normal", text: "이제 오른쪽 위 버튼으로 EPUB을 내려받을 수 있습니다." },
];

const body = paras
  .map(
    (p) =>
      `<w:p><w:pPr><w:pStyle w:val="${p.style}"/></w:pPr><w:r><w:t xml:space="preserve">${p.text}</w:t></w:r></w:p>`,
  )
  .join("");

const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>${body}</w:body></w:document>`;

const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`;

const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

const zip = new JSZip();
zip.file("[Content_Types].xml", contentTypes);
zip.file("_rels/.rels", rels);
zip.file("word/document.xml", documentXml);

const buf = await zip.generateAsync({ type: "nodebuffer" });
writeFileSync("scripts/sample.docx", buf);
console.log("scripts/sample.docx 생성 완료");
