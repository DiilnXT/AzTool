import JSZip from 'jszip';
import { Question, ExamMetadata } from '@/types/exam';

function escapeXml(unsafe: string): string {
  if (!unsafe) return '';
  return unsafe
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove invalid XML 1.0 control characters
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Injects questions and ticks the answer sheet in the official MAU_DE_THI_tracnghiem.docx template.
 * STRICT USER INSTRUCTION:
 * - GIỮ NGUYÊN 100% TOÀN BỘ PHẦN THÔNG TIN ĐẦU ĐỀ CỦA FILE GỐC (môn học, học kỳ, thời gian, năm học, ngày tháng, v.v. KHÔNG CHỈNH SỬA GÌ HẾT).
 * - CHỈ CHỈNH NỘI DUNG ĐỀ (giữa "Nội dung đề" và "-----Hết-----").
 * - VÀ TICK Ô ĐÁP ÁN THÔI (Table 1: đánh dấu X cho giáo viên hoặc để trống cho sinh viên).
 */
export async function injectIntoTemplateDocx(
  templateBuffer: ArrayBuffer | Uint8Array,
  _metadata: ExamMetadata,
  questions: Question[],
  hasAnswers: boolean = false,
  customExamCode?: string
): Promise<Blob> {
  const zip = new JSZip();
  const zipContent = await zip.loadAsync(templateBuffer);

  const docXmlFile = zipContent.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Template không hợp lệ (không tìm thấy word/document.xml)');
  }

  let docXml = await docXmlFile.async('text');

  // ONLY IF explicitly mixing exam codes (customExamCode passed), fill exam code in the two boxes
  if (customExamCode) {
    const cleanCode = escapeXml(customExamCode);
    docXml = docXml.replace(
      /(<w:t xml:space="preserve">Đề Số: <\/w:t>[\s\S]*?<w:t>)\.\.(<\/w:t>)/,
      `$1${cleanCode}$2`
    );
    docXml = docXml.replace(
      /<w:t>Đề số:[^<]*<\/w:t>/,
      `<w:t>Đề số: ${cleanCode}</w:t>`
    );
  }
  // OTHERWISE: 100% OF HEADER IS LEFT COMPLETELY UNTOUCHED AS IN THE ORIGINAL TEMPLATE FILE!

  // 1. UPDATE TABLE 1 (PHIẾU TRẢ LỜI 60 CÂU - TICK Ô ĐÁP ÁN)
  const tblRegex = /<w:tbl[\s\S]*?<\/w:tbl>/g;
  const tblMatches = [...docXml.matchAll(tblRegex)];

  if (tblMatches.length >= 2) {
    const table1Match = tblMatches[1];
    const table1Original = table1Match[0];
    const table1Start = table1Match.index;
    const table1End = table1Start + table1Original.length;

    const updatedTable1 = updateAnswerSheetTableXml(table1Original, questions, hasAnswers);
    docXml = docXml.substring(0, table1Start) + updatedTable1 + docXml.substring(table1End);
  }

  // 2. LOCATE AND REPLACE CONTENT BETWEEN "Nội dung đề" AND "-----Hết-----"
  const noiDungIdx = docXml.indexOf('Nội dung đề');
  const hetIdx = docXml.indexOf('-----Hết-----');

  if (noiDungIdx !== -1 && hetIdx !== -1 && hetIdx > noiDungIdx) {
    // End of <w:p> containing "Nội dung đề"
    const pEndAfterNoiDung = docXml.indexOf('</w:p>', noiDungIdx) + 6;

    // Start of the exact <w:p> containing "-----Hết-----"
    const pMatches = [...docXml.substring(0, hetIdx).matchAll(/<w:p[\s>]/g)];
    if (pMatches.length > 0) {
      const pStartBeforeHet = pMatches[pMatches.length - 1].index;

      if (pEndAfterNoiDung !== -1 && pStartBeforeHet !== -1 && pStartBeforeHet > pEndAfterNoiDung) {
        const questionsXml = generateQuestionsXml(questions);
        docXml = docXml.substring(0, pEndAfterNoiDung) + questionsXml + docXml.substring(pStartBeforeHet);
      }
    }
  }

  // For Student Version (hasAnswers === false), remove "DUYỆT BỘ MÔN / GIẢNG VIÊN BIÊN SOẠN" below "-----Hết-----"
  if (!hasAnswers) {
    docXml = removeApprovalSignatureBlock(docXml);
  }

  zipContent.file('word/document.xml', docXml);
  return await zipContent.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  });
}

/**
 * Generates a single combined Word (.docx) document containing all mixed exam codes
 * separated by page breaks (<w:br w:type="page"/>) so mobile & desktop users can
 * open all mixed exam codes directly in Microsoft Word without unzipping a .zip archive!
 */
export async function injectMultipleExamsIntoSingleDocx(
  templateBuffer: ArrayBuffer | Uint8Array,
  metadata: ExamMetadata,
  exams: { code: string; questions: Question[] }[],
  hasAnswers: boolean = false
): Promise<Blob> {
  if (exams.length === 0) {
    throw new Error('Không có mã đề nào để xuất');
  }
  if (exams.length === 1) {
    return injectIntoTemplateDocx(templateBuffer, metadata, exams[0].questions, hasAnswers, exams[0].code);
  }

  const zip = new JSZip();
  const zipContent = await zip.loadAsync(templateBuffer);
  const docXmlFile = zipContent.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('Template không hợp lệ (không tìm thấy word/document.xml)');
  }

  const baseDocXml = await docXmlFile.async('text');
  const bodyStartMatch = baseDocXml.match(/<w:body[^>]*>/);
  const bodyEndIdx = baseDocXml.lastIndexOf('</w:body>');
  if (!bodyStartMatch || bodyStartMatch.index === undefined || bodyEndIdx === -1) {
    return injectIntoTemplateDocx(templateBuffer, metadata, exams[0].questions, hasAnswers, exams[0].code);
  }

  const bodyInnerStart = bodyStartMatch.index + bodyStartMatch[0].length;
  const rawBodyInner = baseDocXml.substring(bodyInnerStart, bodyEndIdx);

  // Extract trailing <w:sectPr> if present so page margins/size remain intact at the end of document
  const sectPrMatch = rawBodyInner.match(/<w:sectPr[\s\S]*?<\/w:sectPr>\s*$/);
  const sectPrXml = sectPrMatch ? sectPrMatch[0] : '';
  const singleExamBodyTemplate = sectPrMatch
    ? rawBodyInner.substring(0, sectPrMatch.index)
    : rawBodyInner;

  const renderedExamSections: string[] = [];

  for (let i = 0; i < exams.length; i++) {
    const ex = exams[i];
    let sectionXml = singleExamBodyTemplate;
    const cleanCode = escapeXml(ex.code);

    sectionXml = sectionXml.replace(
      /(<w:t xml:space="preserve">Đề Số: <\/w:t>[\s\S]*?<w:t>)\.\.(<\/w:t>)/,
      `$1${cleanCode}$2`
    );
    sectionXml = sectionXml.replace(
      /<w:t>Đề số:[^<]*<\/w:t>/,
      `<w:t>Đề số: ${cleanCode}</w:t>`
    );

    const tblRegex = /<w:tbl[\s\S]*?<\/w:tbl>/g;
    const tblMatches = [...sectionXml.matchAll(tblRegex)];
    if (tblMatches.length >= 2) {
      const table1Match = tblMatches[1];
      const table1Original = table1Match[0];
      const table1Start = table1Match.index!;
      const table1End = table1Start + table1Original.length;
      const updatedTable1 = updateAnswerSheetTableXml(table1Original, ex.questions, hasAnswers);
      sectionXml =
        sectionXml.substring(0, table1Start) + updatedTable1 + sectionXml.substring(table1End);
    }

    const noiDungIdx = sectionXml.indexOf('Nội dung đề');
    const hetIdx = sectionXml.indexOf('-----Hết-----');
    if (noiDungIdx !== -1 && hetIdx !== -1 && hetIdx > noiDungIdx) {
      const pEndAfterNoiDung = sectionXml.indexOf('</w:p>', noiDungIdx) + 6;
      const pMatches = [...sectionXml.substring(0, hetIdx).matchAll(/<w:p[\s>]/g)];
      if (pMatches.length > 0) {
        const pStartBeforeHet = pMatches[pMatches.length - 1].index!;
        if (pEndAfterNoiDung !== -1 && pStartBeforeHet !== -1 && pStartBeforeHet > pEndAfterNoiDung) {
          const questionsXml = generateQuestionsXml(ex.questions);
          sectionXml =
            sectionXml.substring(0, pEndAfterNoiDung) +
            questionsXml +
            sectionXml.substring(pStartBeforeHet);
        }
      }
    }

    if (!hasAnswers) {
      sectionXml = removeApprovalSignatureBlock(sectionXml);
    }

    renderedExamSections.push(sectionXml);
  }

  const pageBreakXml = `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
  const combinedBodyInner = renderedExamSections.join(pageBreakXml) + sectPrXml;
  const finalDocXml =
    baseDocXml.substring(0, bodyInnerStart) + combinedBodyInner + baseDocXml.substring(bodyEndIdx);

  zipContent.file('word/document.xml', finalDocXml);
  return await zipContent.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  });
}

function removeApprovalSignatureBlock(xml: string): string {
  // Match each <w:tbl>...</w:tbl> individually so earlier tables (Header / Answer Sheet) are never touched
  let cleaned = xml.replace(/<w:tbl[\s\S]*?<\/w:tbl>/g, tblBlock => {
    const plain = tblBlock.replace(/<[^>]+>/g, '');
    if (/DUYỆT\s*BỘ\s*MÔN|GIẢNG\s*VIÊN\s*BIÊN\s*SOẠN/i.test(plain)) {
      return '';
    }
    return tblBlock;
  });

  // Fallback for custom templates where signatures are placed in standalone paragraphs instead of a table
  cleaned = cleaned.replace(/<w:p[\s>][\s\S]*?<\/w:p>/g, pBlock => {
    const plain = pBlock.replace(/<[^>]+>/g, '');
    if (/DUYỆT\s*BỘ\s*MÔN|GIẢNG\s*VIÊN\s*BIÊN\s*SOẠN/i.test(plain)) {
      return '';
    }
    return pBlock;
  });

  return cleaned;
}

function updateAnswerSheetTableXml(
  tableXml: string,
  questions: Question[],
  hasAnswers: boolean
): string {
  const qMap = new Map<number, string>();
  questions.forEach((q, idx) => {
    const normalizedAns = String(q.correctAnswer || '').trim().toUpperCase();
    if (normalizedAns === 'A' || normalizedAns === 'B' || normalizedAns === 'C' || normalizedAns === 'D') {
      qMap.set(idx + 1, normalizedAns);
    }
  });

  const rows = tableXml.split('</w:tr>');

  for (let rIdx = 0; rIdx + 1 < rows.length - 1; rIdx++) {
    const rowContent = rows[rIdx + 1];
    const cells = rowContent.split('</w:tc>');
    const blocksCount = Math.floor((cells.length - 1) / 5);

    if (blocksCount >= 1 && cells.length >= 6) {
      for (let b = 0; b < blocksCount; b++) {
        // Read the actual question number inside cells[b * 5] first so custom templates also map 100% accurately
        const cellLabelText = (cells[b * 5].match(/<w:t[^>]*>([^<]*)<\/w:t>/g) || [])
          .map(t => t.replace(/<[^>]+>/g, ''))
          .join('')
          .trim();
        const parsedLabelNum = parseInt(cellLabelText.replace(/\D/g, ''), 10);
        const qNum = parsedLabelNum > 0 ? parsedLabelNum : (rIdx + 1) + b * 15;
        const correctAns = qMap.get(qNum);

        const optIndices = [
          { opt: 'A', idx: b * 5 + 1 },
          { opt: 'B', idx: b * 5 + 2 },
          { opt: 'C', idx: b * 5 + 3 },
          { opt: 'D', idx: b * 5 + 4 },
        ];

        const pParaRegex = /<w:p\b[^>]*(?:\/>|>[\s\S]*?<\/w:p>)/;
        optIndices.forEach(({ opt, idx }) => {
          if (!cells[idx]) return;
          const isCorrect = hasAnswers && correctAns === opt;
          const replacementParagraph = isCorrect
            ? `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="26"/><w:color w:val="C00000"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="26"/><w:color w:val="C00000"/></w:rPr><w:t>X</w:t></w:r></w:p>`
            : `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="26"/></w:rPr></w:pPr></w:p>`;

          if (pParaRegex.test(cells[idx])) {
            cells[idx] = cells[idx].replace(pParaRegex, replacementParagraph);
          } else {
            cells[idx] = cells[idx] + replacementParagraph;
          }
        });
      }

      rows[rIdx + 1] = cells.join('</w:tc>');
    }
  }

  return rows.join('</w:tr>');
}

function generateQuestionsXml(questions: Question[]): string {
  let xml = '';

  questions.forEach((q, idx) => {
    const qNum = idx + 1;

    // Question Paragraph
    xml += `<w:p w:rsidR="000D5031" w:rsidRDefault="000D5031">
      <w:pPr>
        <w:spacing w:before="120" w:after="40" w:line="260"/>
        <w:rPr>
          <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>
          <w:b/>
          <w:sz w:val="26"/>
        </w:rPr>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>
          <w:b/>
          <w:sz w:val="26"/>
        </w:rPr>
        <w:t>Câu ${qNum}: </w:t>
      </w:r>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>
          <w:sz w:val="26"/>
        </w:rPr>
        <w:t xml:space="preserve">${escapeXml(q.text)}</w:t>
      </w:r>
    </w:p>`;

    // Options A, B, C, D: ZERO BOLD in option content for ALL versions (answers are in Table 1)
    const options: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
    options.forEach(opt => {
      const optText = q.options[opt] || '';

      xml += `<w:p w:rsidR="000D5031" w:rsidRDefault="000D5031">
        <w:pPr>
          <w:ind w:left="400"/>
          <w:spacing w:before="20" w:after="30" w:line="240"/>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>
            <w:sz w:val="26"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>
            <w:b/>
            <w:sz w:val="26"/>
          </w:rPr>
          <w:t>${opt}. </w:t>
        </w:r>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>
            <w:sz w:val="26"/>
          </w:rPr>
          <w:t xml:space="preserve">${escapeXml(optText)}</w:t>
        </w:r>
      </w:p>`;
    });
  });

  return xml;
}
