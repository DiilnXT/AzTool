import JSZip from 'jszip';
import { Question, ExamMetadata } from '@/types/exam';

export interface TemplateFormatProfile {
  isValidDocx: boolean;
  tablesCount: number;
  hasAnswerSheetTable: boolean;
  answerSheetCapacity: number;
  answerSheetTableIndex: number;
  hasExamCodePlaceholder: boolean;
  questionZoneStrategy: 'markers' | 'sample-questions' | 'after-answer-sheet' | 'before-end-marker' | 'append-body';
  questionZoneLabel: string;
  detectedFontName: string;
  detectedFontSizeHalfPt: number;
  questionPrefixStyle: ':' | '.';
  hasSignatureBlock: boolean;
}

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

function getPlainTextFromXml(xmlFragment: string): string {
  const matches = xmlFragment.match(/<w:t(?:\s+[^>]*)?>([^<]*)<\/w:t>/g);
  if (!matches) return '';
  return matches
    .map(m => m.replace(/<[^>]+>/g, ''))
    .join('')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

interface ParagraphToken {
  start: number;
  end: number;
  xml: string;
  text: string;
}

/**
 * Extracts top-level <w:p> paragraphs in <w:body> (excluding paragraphs inside <w:tbl> tables)
 * so we never accidentally split inside a table cell!
 */
function extractTopLevelBodyParagraphs(docXml: string): ParagraphToken[] {
  const bodyMatch = docXml.match(/<w:body[^>]*>/);
  const bodyEnd = docXml.lastIndexOf('</w:body>');
  if (!bodyMatch || bodyMatch.index === undefined || bodyEnd === -1) return [];

  const bodyStart = bodyMatch.index + bodyMatch[0].length;
  const tblRanges: { start: number; end: number }[] = [];
  const tblRegex = /<w:tbl[\s>][\s\S]*?<\/w:tbl>/g;
  for (const m of docXml.matchAll(tblRegex)) {
    if (m.index !== undefined) {
      tblRanges.push({ start: m.index, end: m.index + m[0].length });
    }
  }

  const isInsideTable = (pos: number) =>
    tblRanges.some(r => pos >= r.start && pos < r.end);

  const paras: ParagraphToken[] = [];
  const pRegex = /<w:p\b[^>]*(?:\/>|>[\s\S]*?<\/w:p>)/g;
  for (const m of docXml.matchAll(pRegex)) {
    const idx = m.index!;
    if (idx < bodyStart || idx >= bodyEnd) continue;
    if (isInsideTable(idx)) continue;
    paras.push({
      start: idx,
      end: idx + m[0].length,
      xml: m[0],
      text: getPlainTextFromXml(m[0]).trim(),
    });
  }
  return paras;
}

/**
 * Finds the Answer Sheet table (Phiếu trả lời A B C D) dynamically across ALL tables in the template,
 * instead of hardcoding tblMatches[1]. Supports 1-block, 2-block, 3-block, or 4-block answer grids,
 * as well as horizontal 2-row answer tables (Row 1: question numbers, Row 2: A/B/C/D answers).
 */
function detectAnswerSheetTable(docXml: string): {
  index: number;
  start: number;
  end: number;
  xml: string;
  capacity: number;
  layout: 'grid-abcd' | 'two-row-key' | 'two-col-key';
} | null {
  const tblRegex = /<w:tbl[\s>][\s\S]*?<\/w:tbl>/g;
  const tblMatches = [...docXml.matchAll(tblRegex)];

  for (let i = 0; i < tblMatches.length; i++) {
    const m = tblMatches[i];
    const xml = m[0];
    const start = m.index!;
    const end = start + xml.length;
    const plain = getPlainTextFromXml(xml);

    // Ignore signature tables
    if (/DUYỆT\s*BỘ\s*MÔN|GIẢNG\s*VIÊN\s*BIÊN\s*SOẠN|TRƯỞNG\s*KHOA|TỔ\s*TRƯỞNG/i.test(plain)) {
      continue;
    }

    const rows = xml.split('</w:tr>');
    if (rows.length < 2) continue;

    // Check first row cells for standard [Câu | A | B | C | D] grid
    const headerCells = rows[0]
      .split('</w:tc>')
      .slice(0, -1)
      .map(c => getPlainTextFromXml(c).trim().toUpperCase());

    if (
      headerCells.length >= 5 &&
      headerCells.includes('A') &&
      headerCells.includes('B') &&
      headerCells.includes('C') &&
      headerCells.includes('D')
    ) {
      const blocksPerRow = Math.max(1, Math.floor(headerCells.length / 5));
      const dataRows = Math.max(0, rows.length - 2); // minus header and trailing split fragment
      return {
        index: i,
        start,
        end,
        xml,
        capacity: blocksPerRow * dataRows,
        layout: 'grid-abcd',
      };
    }

    // Check 2-column [Câu | Đáp án] vertical table
    if (
      headerCells.length >= 2 &&
      headerCells.some(h => /CÂU/i.test(h)) &&
      headerCells.some(h => /ĐÁP\s*ÁN|TRẢ\s*LỜI/i.test(h))
    ) {
      const pairsPerRow = Math.max(1, Math.floor(headerCells.length / 2));
      const dataRows = Math.max(0, rows.length - 2);
      return {
        index: i,
        start,
        end,
        xml,
        capacity: pairsPerRow * dataRows,
        layout: 'two-col-key',
      };
    }

    // Check horizontal answer key table (Row 0 has numbers 1, 2, 3... and Row 1 is blank or A/B/C/D)
    const numericHeaders = headerCells.filter(h => /^(?:CÂU\s*)?\d+$/i.test(h));
    if (numericHeaders.length >= 4 && rows.length >= 3) {
      let totalNumCells = 0;
      for (let r = 0; r < rows.length - 1; r += 2) {
        const rCells = rows[r]
          .split('</w:tc>')
          .slice(0, -1)
          .map(c => getPlainTextFromXml(c).trim());
        totalNumCells += rCells.filter(h => /^(?:Câu\s*)?\d+$/i.test(h)).length;
      }
      if (totalNumCells >= 4) {
        return {
          index: i,
          start,
          end,
          xml,
          capacity: totalNumCells,
          layout: 'two-row-key',
        };
      }
    }
  }

  return null;
}

/**
 * Inspects a DOCX template buffer to extract its typography, answer sheet structure,
 * and question injection zone so any school/department Word format works seamlessly!
 */
export async function inspectTemplateDocx(
  templateBuffer: ArrayBuffer | Uint8Array
): Promise<TemplateFormatProfile> {
  const zip = new JSZip();
  const zipContent = await zip.loadAsync(templateBuffer);
  const docXmlFile = zipContent.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('File mẫu không hợp lệ (không phải định dạng Word .docx chuẩn).');
  }

  const docXml = await docXmlFile.async('text');
  const stylesXml = (await zipContent.file('word/styles.xml')?.async('text')) || '';

  const tblMatches = [...docXml.matchAll(/<w:tbl[\s>][\s\S]*?<\/w:tbl>/g)];
  const answerTable = detectAnswerSheetTable(docXml);
  const paras = extractTopLevelBodyParagraphs(docXml);
  const fullPlainText = getPlainTextFromXml(docXml);

  const typography = detectTemplateTypography(docXml, stylesXml, paras);
  const zone = locateQuestionZone(docXml, paras, answerTable?.end ?? -1);

  const hasExamCodePlaceholder =
    /(?:Đề\s*số|Mã\s*đề)\s*[:.]?/i.test(fullPlainText) ||
    /\{\{\s*(?:MA_DE|EXAM_CODE)\s*\}\}/i.test(fullPlainText);

  const hasSignatureBlock =
    /DUYỆT\s*BỘ\s*MÔN|GIẢNG\s*VIÊN\s*BIÊN\s*SOẠN|GIÁO\s*VIÊN\s*RA\s*ĐỀ/i.test(fullPlainText);

  return {
    isValidDocx: true,
    tablesCount: tblMatches.length,
    hasAnswerSheetTable: Boolean(answerTable),
    answerSheetCapacity: answerTable?.capacity || 0,
    answerSheetTableIndex: answerTable?.index ?? -1,
    hasExamCodePlaceholder,
    questionZoneStrategy: zone.strategy,
    questionZoneLabel: zone.label,
    detectedFontName: typography.fontName,
    detectedFontSizeHalfPt: typography.fontSizeHalfPt,
    questionPrefixStyle: typography.prefixStyle,
    hasSignatureBlock,
  };
}

function detectTemplateTypography(
  docXml: string,
  stylesXml: string,
  paras: ParagraphToken[]
): { fontName: string; fontSizeHalfPt: number; prefixStyle: ':' | '.' } {
  let fontName = 'Times New Roman';
  let fontSizeHalfPt = 26; // 13pt default
  let prefixStyle: ':' | '.' = ':';

  // Prefer reading font & size from an existing sample question paragraph ("Câu 1...") if present
  const sampleQuestionPara = paras.find(p => /^Câu\s+\d+\s*[:.]/i.test(p.text));
  if (sampleQuestionPara) {
    if (/^Câu\s+\d+\s*\./i.test(sampleQuestionPara.text)) {
      prefixStyle = '.';
    }
    const fontMatch = sampleQuestionPara.xml.match(/w:ascii="([^"]+)"/);
    if (fontMatch && fontMatch[1]) {
      fontName = fontMatch[1];
    }
    const szMatch = sampleQuestionPara.xml.match(/<w:sz\s+w:val="(\d+)"/);
    if (szMatch && szMatch[1]) {
      const parsed = parseInt(szMatch[1], 10);
      if (parsed >= 18 && parsed <= 36) fontSizeHalfPt = parsed;
    }
    return { fontName, fontSizeHalfPt, prefixStyle };
  }

  // Otherwise check body paragraphs or styles.xml default font
  const bodyFontMatch =
    docXml.match(/<w:rFonts[^>]*\bw:ascii="([^"]+)"/) ||
    stylesXml.match(/<w:rFonts[^>]*\bw:ascii="([^"]+)"/);
  if (bodyFontMatch && bodyFontMatch[1] && !bodyFontMatch[1].startsWith('+')) {
    fontName = bodyFontMatch[1];
  }

  const bodySzMatch =
    stylesXml.match(/<w:rPrDefault>[\s\S]*?<w:sz\s+w:val="(\d+)"/) ||
    docXml.match(/<w:sz\s+w:val="(\d+)"/);
  if (bodySzMatch && bodySzMatch[1]) {
    const parsed = parseInt(bodySzMatch[1], 10);
    if (parsed >= 18 && parsed <= 36) fontSizeHalfPt = parsed;
  }

  return { fontName, fontSizeHalfPt, prefixStyle };
}

const START_MARKER_REGEX =
  /^(?:NỘI\s*DUNG\s*(?:ĐỀ|CÂU\s*HỎI|BÀI\s*THI)|PHẦN\s*(?:I|1|TRẮC\s*NGHIỆM|CÂU\s*HỎI)\b.*|\{\{\s*(?:QUESTIONS|NOI_DUNG_DE|CAU_HOI)\s*\}\})/i;

const END_MARKER_REGEX =
  /^(?:[-–—=*_.\s]*(?:HẾT|HET)[-–—=*_.\s]*|[-–—]{3,}\s*HẾT\s*[-–—]{3,}|\(\s*Hết\s*\)|HẾT\s*ĐỀ)$/i;

const SIGNATURE_PARAGRAPH_REGEX =
  /DUYỆT\s*BỘ\s*MÔN|GIẢNG\s*VIÊN\s*BIÊN\s*SOẠN|GIÁO\s*VIÊN\s*RA\s*ĐỀ|TRƯỞNG\s*BỘ\s*MÔN|KHOA\s*\/?\s*BỘ\s*MÔN/i;

const QUESTION_OR_OPTION_REGEX =
  /^(?:Câu\s*\d+\s*[:.)]|[A-D]\s*[.)]|…+|\.{3,})/i;

/**
 * Intelligently locates the exact [replaceStart, replaceEnd] character offsets in docXml
 * where standardized questions should be injected, preserving 100% of headers, answer tables,
 * end markers, and approval signatures in ANY custom user template!
 */
function locateQuestionZone(
  docXml: string,
  paras: ParagraphToken[],
  answerTableEndOffset: number
): {
  replaceStart: number;
  replaceEnd: number;
  insertEndMarkerIfMissing: boolean;
  strategy: TemplateFormatProfile['questionZoneStrategy'];
  label: string;
} {
  // Filter paragraphs that appear AFTER the answer sheet table (if one exists in the header area)
  const candidateParas =
    answerTableEndOffset > 0
      ? paras.filter(p => p.start >= answerTableEndOffset)
      : paras;

  const searchPool = candidateParas.length > 0 ? candidateParas : paras;

  const startMarkerPara = searchPool.find(p => START_MARKER_REGEX.test(p.text));
  const endMarkerPara = searchPool.find(
    p =>
      END_MARKER_REGEX.test(p.text) &&
      (!startMarkerPara || p.start > startMarkerPara.start)
  );

  // Check if explicit {{QUESTIONS}} placeholder is used: replace the placeholder paragraph itself
  if (startMarkerPara && /\{\{\s*(?:QUESTIONS|NOI_DUNG_DE|CAU_HOI)\s*\}\}/i.test(startMarkerPara.text)) {
    return {
      replaceStart: startMarkerPara.start,
      replaceEnd: endMarkerPara ? endMarkerPara.start : startMarkerPara.end,
      insertEndMarkerIfMissing: false,
      strategy: 'markers',
      label: 'Chèn tại vị trí thẻ {{QUESTIONS}} trong file mẫu',
    };
  }

  // Case 1: Both Start Marker ("Nội dung đề" / "PHẦN TRẮC NGHIỆM") and End Marker ("---Hết---") exist
  if (startMarkerPara && endMarkerPara && endMarkerPara.start >= startMarkerPara.end) {
    return {
      replaceStart: startMarkerPara.end,
      replaceEnd: endMarkerPara.start,
      insertEndMarkerIfMissing: false,
      strategy: 'markers',
      label: `Giữa "${startMarkerPara.text.slice(0, 28)}" và "${endMarkerPara.text}"`,
    };
  }

  // Detect existing sample/old questions ("Câu 1...", "A....") inside searchPool to replace cleanly
  const firstQuestionIdx = searchPool.findIndex(p => /^Câu\s*\d+\s*[:.)]/i.test(p.text));
  if (firstQuestionIdx !== -1) {
    const firstQPara = searchPool[firstQuestionIdx];

    if (endMarkerPara && endMarkerPara.start > firstQPara.start) {
      return {
        replaceStart: startMarkerPara ? startMarkerPara.end : firstQPara.start,
        replaceEnd: endMarkerPara.start,
        insertEndMarkerIfMissing: false,
        strategy: 'sample-questions',
        label: 'Thay thế vùng câu hỏi cũ trong file mẫu & giữ nguyên đầu đề/chân trang',
      };
    }

    // Walk forward through all consecutive question/option/empty paragraphs until signature or end of body
    let lastQEnd = firstQPara.end;
    for (let i = firstQuestionIdx; i < searchPool.length; i++) {
      const p = searchPool[i];
      if (SIGNATURE_PARAGRAPH_REGEX.test(p.text) || END_MARKER_REGEX.test(p.text)) {
        break;
      }
      if (!p.text || QUESTION_OR_OPTION_REGEX.test(p.text) || i > firstQuestionIdx) {
        // Stop if we hit a trailing signature table between paragraphs
        const betweenXml = docXml.substring(lastQEnd, p.start);
        if (/<w:tbl[\s>]/.test(betweenXml) && SIGNATURE_PARAGRAPH_REGEX.test(getPlainTextFromXml(betweenXml))) {
          break;
        }
        lastQEnd = p.end;
      }
    }

    return {
      replaceStart: startMarkerPara ? startMarkerPara.end : firstQPara.start,
      replaceEnd: lastQEnd,
      insertEndMarkerIfMissing: !endMarkerPara,
      strategy: 'sample-questions',
      label: 'Thay thế toàn bộ câu hỏi mẫu trong khung định dạng mới',
    };
  }

  // Case 2: Start marker exists, no End marker and no sample questions -> replace after start marker up to signature/sectPr
  if (startMarkerPara) {
    const stopPos = findFooterOrBodyEndOffset(docXml, startMarkerPara.end);
    return {
      replaceStart: startMarkerPara.end,
      replaceEnd: stopPos,
      insertEndMarkerIfMissing: true,
      strategy: 'markers',
      label: `Ngay bên dưới tiêu đề "${startMarkerPara.text.slice(0, 30)}"`,
    };
  }

  // Case 3: End marker ("---Hết---") exists without Start marker -> insert right before "---Hết---" (or after Answer Sheet)
  if (endMarkerPara) {
    const startPos =
      answerTableEndOffset > 0 && answerTableEndOffset <= endMarkerPara.start
        ? findFirstQuestionInsertionAfterAnswerTable(searchPool, answerTableEndOffset, endMarkerPara.start)
        : endMarkerPara.start;
    return {
      replaceStart: startPos,
      replaceEnd: endMarkerPara.start,
      insertEndMarkerIfMissing: false,
      strategy: 'before-end-marker',
      label: `Chèn chuẩn phía trên dòng "${endMarkerPara.text}"`,
    };
  }

  // Case 4: Has Answer Sheet table -> insert after Answer Sheet (preserving any non-question instruction lines right after it)
  if (answerTableEndOffset > 0) {
    const stopPos = findFooterOrBodyEndOffset(docXml, answerTableEndOffset);
    const startPos = findFirstQuestionInsertionAfterAnswerTable(searchPool, answerTableEndOffset, stopPos);
    return {
      replaceStart: startPos,
      replaceEnd: stopPos,
      insertEndMarkerIfMissing: true,
      strategy: 'after-answer-sheet',
      label: 'Chèn bên dưới Bảng Phiếu Trả Lời của file mẫu',
    };
  }

  // Case 5: Generic header-only template -> append right before signature block or <w:sectPr> / </w:body>
  const stopPos = findFooterOrBodyEndOffset(docXml, 0);
  return {
    replaceStart: stopPos,
    replaceEnd: stopPos,
    insertEndMarkerIfMissing: true,
    strategy: 'append-body',
    label: ' Giữ nguyên phần đầu đề file mẫu & nối danh sách câu hỏi chuẩn hóa bên dưới',
  };
}

function findFirstQuestionInsertionAfterAnswerTable(
  pool: ParagraphToken[],
  afterOffset: number,
  beforeOffset: number
): number {
  // Keep short instruction lines right under the answer table (e.g., "Đề số: ...", "Ghi chú: Sinh viên không sử dụng tài liệu")
  let insertOffset = afterOffset;
  for (const p of pool) {
    if (p.start < afterOffset || p.end > beforeOffset) continue;
    if (!p.text) {
      insertOffset = p.end;
      continue;
    }
    if (/^(?:Đề\s*số|Mã\s*đề|Ghi\s*chú|Lưu\s*ý|Họ\s*(?:và\s*)?tên|Lớp|MSSV)/i.test(p.text)) {
      insertOffset = p.end;
      continue;
    }
    break;
  }
  return insertOffset;
}

function findFooterOrBodyEndOffset(docXml: string, minOffset: number): number {
  const bodyEndIdx = docXml.lastIndexOf('</w:body>');
  if (bodyEndIdx === -1) return docXml.length;

  // Check if there is a signature table after minOffset
  const tblRegex = /<w:tbl[\s>][\s\S]*?<\/w:tbl>/g;
  for (const m of docXml.matchAll(tblRegex)) {
    if (m.index !== undefined && m.index >= minOffset) {
      const plain = getPlainTextFromXml(m[0]);
      if (SIGNATURE_PARAGRAPH_REGEX.test(plain)) {
        return m.index;
      }
    }
  }

  // Check if there is a signature paragraph after minOffset
  const pRegex = /<w:p\b[^>]*(?:\/>|>[\s\S]*?<\/w:p>)/g;
  for (const m of docXml.matchAll(pRegex)) {
    if (m.index !== undefined && m.index >= minOffset && m.index < bodyEndIdx) {
      const plain = getPlainTextFromXml(m[0]);
      if (SIGNATURE_PARAGRAPH_REGEX.test(plain)) {
        return m.index;
      }
    }
  }

  // Otherwise stop right before trailing <w:sectPr> inside <w:body>
  const tailSlice = docXml.substring(minOffset, bodyEndIdx);
  const sectMatch = tailSlice.match(/<w:sectPr[\s\S]*?<\/w:sectPr>\s*$/);
  if (sectMatch && sectMatch.index !== undefined) {
    return minOffset + sectMatch.index;
  }

  return bodyEndIdx;
}

function injectExamCodeIntoXml(xml: string, code: string): string {
  const cleanCode = escapeXml(code);
  let updated = xml;

  // 1. Official Cuu Long pattern: <w:t xml:space="preserve">Đề Số: </w:t>...<w:t>..</w:t>
  updated = updated.replace(
    /(<w:t[^>]*>\s*(?:Đề\s*[Ss]ố|Mã\s*[Đđ]ề)\s*:\s*<\/w:t>[\s\S]{0,400}?<w:t[^>]*>)(?:\.{2,}|…+|\s*)(<\/w:t>)/g,
    `$1${cleanCode}$2`
  );

  // 2. Single-run pattern: <w:t>Đề số: ...</w:t> or <w:t>Mã đề: ...</w:t>
  updated = updated.replace(
    /<w:t([^>]*)>(\s*(?:Đề\s*[Ss]ố|MÃ\s*ĐỀ|Mã\s*đề)\s*[:.]?\s*)(?:\.{2,}|…+|[0-9A-Za-z_-]*)(<\/w:t>)/g,
    `<w:t$1>$2${cleanCode}$3`
  );

  // 3. Explicit {{MA_DE}} / {{EXAM_CODE}} placeholder
  updated = updated.replace(/\{\{\s*(?:MA_DE|EXAM_CODE)\s*\}\}/gi, cleanCode);

  return updated;
}

function applySingleExamToXml(
  docXml: string,
  stylesXml: string,
  questions: Question[],
  hasAnswers: boolean,
  customExamCode?: string
): string {
  let updatedXml = docXml;

  if (customExamCode) {
    updatedXml = injectExamCodeIntoXml(updatedXml, customExamCode);
  }

  // 1. Update Answer Sheet Table (if present in template)
  const answerTable = detectAnswerSheetTable(updatedXml);
  if (answerTable) {
    const newTableXml = updateAnswerSheetTableXml(
      answerTable.xml,
      questions,
      hasAnswers,
      answerTable.layout
    );
    updatedXml =
      updatedXml.substring(0, answerTable.start) +
      newTableXml +
      updatedXml.substring(answerTable.end);
  }

  // Re-parse paragraphs & answer table offset after table update
  const postTable = detectAnswerSheetTable(updatedXml);
  const paras = extractTopLevelBodyParagraphs(updatedXml);
  const typography = detectTemplateTypography(updatedXml, stylesXml, paras);
  const zone = locateQuestionZone(updatedXml, paras, postTable?.end ?? -1);

  const questionsXml = generateQuestionsXml(
    questions,
    typography.fontName,
    typography.fontSizeHalfPt,
    typography.prefixStyle,
    zone.insertEndMarkerIfMissing
  );

  updatedXml =
    updatedXml.substring(0, zone.replaceStart) +
    questionsXml +
    updatedXml.substring(zone.replaceEnd);

  // For Student Version (hasAnswers === false), remove "DUYỆT BỘ MÔN / GIẢNG VIÊN BIÊN SOẠN"
  if (!hasAnswers) {
    updatedXml = removeApprovalSignatureBlock(updatedXml);
  }

  return updatedXml;
}

/**
 * Injects questions and ticks the answer sheet in either the official MAU_DE_THI_tracnghiem.docx
 * OR any custom format .docx uploaded by the teacher!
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

  const docXml = await docXmlFile.async('text');
  const stylesXml = (await zipContent.file('word/styles.xml')?.async('text')) || '';

  const finalDocXml = applySingleExamToXml(
    docXml,
    stylesXml,
    questions,
    hasAnswers,
    customExamCode
  );

  zipContent.file('word/document.xml', finalDocXml);
  return await zipContent.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  });
}

/**
 * Generates a single combined Word (.docx) document containing all mixed exam codes
 * separated by page breaks (<w:br w:type="page"/>) using the active template format.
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
  const stylesXml = (await zipContent.file('word/styles.xml')?.async('text')) || '';

  const bodyStartMatch = baseDocXml.match(/<w:body[^>]*>/);
  const bodyEndIdx = baseDocXml.lastIndexOf('</w:body>');
  if (!bodyStartMatch || bodyStartMatch.index === undefined || bodyEndIdx === -1) {
    return injectIntoTemplateDocx(templateBuffer, metadata, exams[0].questions, hasAnswers, exams[0].code);
  }

  const bodyInnerStart = bodyStartMatch.index + bodyStartMatch[0].length;
  const rawBodyInner = baseDocXml.substring(bodyInnerStart, bodyEndIdx);
  const sectPrMatch = rawBodyInner.match(/<w:sectPr[\s\S]*?<\/w:sectPr>\s*$/);
  const sectPrXml = sectPrMatch ? sectPrMatch[0] : '';

  const renderedExamSections: string[] = [];

  for (let i = 0; i < exams.length; i++) {
    const ex = exams[i];
    const fullRenderedDoc = applySingleExamToXml(
      baseDocXml,
      stylesXml,
      ex.questions,
      hasAnswers,
      ex.code
    );
    const renderedBodyMatch = fullRenderedDoc.match(/<w:body[^>]*>/);
    const renderedBodyEnd = fullRenderedDoc.lastIndexOf('</w:body>');
    if (renderedBodyMatch && renderedBodyMatch.index !== undefined && renderedBodyEnd !== -1) {
      let inner = fullRenderedDoc.substring(
        renderedBodyMatch.index + renderedBodyMatch[0].length,
        renderedBodyEnd
      );
      inner = inner.replace(/<w:sectPr[\s\S]*?<\/w:sectPr>\s*$/, '');
      renderedExamSections.push(inner);
    }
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
  let cleaned = xml.replace(/<w:tbl[\s\S]*?<\/w:tbl>/g, tblBlock => {
    const plain = getPlainTextFromXml(tblBlock);
    if (SIGNATURE_PARAGRAPH_REGEX.test(plain)) {
      return '';
    }
    return tblBlock;
  });

  cleaned = cleaned.replace(/<w:p[\s>][\s\S]*?<\/w:p>/g, pBlock => {
    const plain = getPlainTextFromXml(pBlock);
    if (SIGNATURE_PARAGRAPH_REGEX.test(plain)) {
      return '';
    }
    return pBlock;
  });

  return cleaned;
}

function makeCenteredCellParagraph(text: string, isRedBold: boolean): string {
  if (text && isRedBold) {
    return `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="26"/><w:color w:val="C00000"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:b/><w:sz w:val="26"/><w:color w:val="C00000"/></w:rPr><w:t>${escapeXml(text)}</w:t></w:r></w:p>`;
  }
  return `<w:p><w:pPr><w:spacing w:line="276" w:lineRule="auto"/><w:jc w:val="center"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="26"/></w:rPr></w:pPr></w:p>`;
}

function replaceFirstParagraphInCell(cellXml: string, replacementParagraph: string): string {
  // Strip any extra paragraphs if cell had multiple empty lines, keeping <w:tcPr> intact
  const tcPrMatch = cellXml.match(/<w:tcPr[\s\S]*?<\/w:tcPr>/);
  const tcOpenMatch = cellXml.match(/<w:tc\b[^>]*>/);
  if (tcOpenMatch) {
    return `${tcOpenMatch[0]}${tcPrMatch ? tcPrMatch[0] : ''}${replacementParagraph}`;
  }
  const pParaRegex = /<w:p\b[^>]*(?:\/>|>[\s\S]*?<\/w:p>)/;
  if (pParaRegex.test(cellXml)) {
    return cellXml.replace(pParaRegex, replacementParagraph);
  }
  return cellXml + replacementParagraph;
}

function updateAnswerSheetTableXml(
  tableXml: string,
  questions: Question[],
  hasAnswers: boolean,
  layout: 'grid-abcd' | 'two-row-key' | 'two-col-key' = 'grid-abcd'
): string {
  const qMap = new Map<number, string>();
  questions.forEach((q, idx) => {
    const normalizedAns = String(q.correctAnswer || '').trim().toUpperCase();
    if (normalizedAns === 'A' || normalizedAns === 'B' || normalizedAns === 'C' || normalizedAns === 'D') {
      qMap.set(idx + 1, normalizedAns);
    }
  });

  const rows = tableXml.split('</w:tr>');

  if (layout === 'two-col-key') {
    for (let rIdx = 1; rIdx < rows.length - 1; rIdx++) {
      const cells = rows[rIdx].split('</w:tc>');
      const pairs = Math.floor((cells.length - 1) / 2);
      for (let p = 0; p < pairs; p++) {
        const labelText = getPlainTextFromXml(cells[p * 2]).trim();
        const qNum = parseInt(labelText.replace(/\D/g, ''), 10) || rIdx + p * (rows.length - 2);
        const ans = qMap.get(qNum);
        const ansCellIdx = p * 2 + 1;
        if (cells[ansCellIdx]) {
          cells[ansCellIdx] = replaceFirstParagraphInCell(
            cells[ansCellIdx],
            makeCenteredCellParagraph(hasAnswers && ans ? ans : '', Boolean(hasAnswers && ans))
          );
        }
      }
      rows[rIdx] = cells.join('</w:tc>');
    }
    return rows.join('</w:tr>');
  }

  if (layout === 'two-row-key') {
    for (let rIdx = 0; rIdx + 1 < rows.length - 1; rIdx += 2) {
      const numCells = rows[rIdx].split('</w:tc>');
      const ansCells = rows[rIdx + 1].split('</w:tc>');
      const count = Math.min(numCells.length - 1, ansCells.length - 1);
      for (let c = 0; c < count; c++) {
        const labelText = getPlainTextFromXml(numCells[c]).trim();
        const qNum = parseInt(labelText.replace(/\D/g, ''), 10);
        if (!qNum || isNaN(qNum)) continue;
        const ans = qMap.get(qNum);
        ansCells[c] = replaceFirstParagraphInCell(
          ansCells[c],
          makeCenteredCellParagraph(hasAnswers && ans ? ans : '', Boolean(hasAnswers && ans))
        );
      }
      rows[rIdx + 1] = ansCells.join('</w:tc>');
    }
    return rows.join('</w:tr>');
  }

  // Default: Standard [Câu | A | B | C | D] multi-block grid
  const dataRowCount = Math.max(1, rows.length - 2);
  for (let rIdx = 0; rIdx + 1 < rows.length - 1; rIdx++) {
    const rowContent = rows[rIdx + 1];
    const cells = rowContent.split('</w:tc>');
    const blocksCount = Math.floor((cells.length - 1) / 5);

    if (blocksCount >= 1 && cells.length >= 6) {
      for (let b = 0; b < blocksCount; b++) {
        const cellLabelText = getPlainTextFromXml(cells[b * 5]).trim();
        const parsedLabelNum = parseInt(cellLabelText.replace(/\D/g, ''), 10);
        const qNum = parsedLabelNum > 0 ? parsedLabelNum : rIdx + 1 + b * dataRowCount;
        const correctAns = qMap.get(qNum);

        const optIndices = [
          { opt: 'A', idx: b * 5 + 1 },
          { opt: 'B', idx: b * 5 + 2 },
          { opt: 'C', idx: b * 5 + 3 },
          { opt: 'D', idx: b * 5 + 4 },
        ];

        optIndices.forEach(({ opt, idx }) => {
          if (!cells[idx]) return;
          const isCorrect = hasAnswers && correctAns === opt;
          cells[idx] = replaceFirstParagraphInCell(
            cells[idx],
            makeCenteredCellParagraph(isCorrect ? 'X' : '', isCorrect)
          );
        });
      }

      rows[rIdx + 1] = cells.join('</w:tc>');
    }
  }

  return rows.join('</w:tr>');
}

function generateQuestionsXml(
  questions: Question[],
  fontName: string = 'Times New Roman',
  fontSizeHalfPt: number = 26,
  prefixStyle: ':' | '.' = ':',
  appendEndMarker: boolean = false
): string {
  const safeFont = escapeXml(fontName || 'Times New Roman');
  const sz = fontSizeHalfPt || 26;
  let xml = '';

  questions.forEach((q, idx) => {
    const qNum = idx + 1;

    // Question Paragraph (adapts to template font & size!)
    xml += `<w:p>
      <w:pPr>
        <w:spacing w:before="120" w:after="40" w:line="260"/>
        <w:rPr>
          <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
          <w:b/>
          <w:sz w:val="${sz}"/>
          <w:szCs w:val="${sz}"/>
        </w:rPr>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
          <w:b/>
          <w:sz w:val="${sz}"/>
          <w:szCs w:val="${sz}"/>
        </w:rPr>
        <w:t xml:space="preserve">Câu ${qNum}${prefixStyle} </w:t>
      </w:r>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
          <w:sz w:val="${sz}"/>
          <w:szCs w:val="${sz}"/>
        </w:rPr>
        <w:t xml:space="preserve">${escapeXml(q.text)}</w:t>
      </w:r>
    </w:p>`;

    // Options A, B, C, D: ZERO BOLD in option content for ALL versions
    const options: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
    options.forEach(opt => {
      const optText = q.options[opt] || '';

      xml += `<w:p>
        <w:pPr>
          <w:ind w:left="400"/>
          <w:spacing w:before="20" w:after="30" w:line="240"/>
          <w:rPr>
            <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
            <w:sz w:val="${sz}"/>
            <w:szCs w:val="${sz}"/>
          </w:rPr>
        </w:pPr>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
            <w:b/>
            <w:sz w:val="${sz}"/>
            <w:szCs w:val="${sz}"/>
          </w:rPr>
          <w:t xml:space="preserve">${opt}. </w:t>
        </w:r>
        <w:r>
          <w:rPr>
            <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
            <w:sz w:val="${sz}"/>
            <w:szCs w:val="${sz}"/>
          </w:rPr>
          <w:t xml:space="preserve">${escapeXml(optText)}</w:t>
        </w:r>
      </w:p>`;
    });
  });

  if (appendEndMarker) {
    xml += `<w:p>
      <w:pPr>
        <w:spacing w:before="160" w:after="120"/>
        <w:jc w:val="center"/>
        <w:rPr>
          <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
          <w:b/>
          <w:sz w:val="${sz}"/>
          <w:szCs w:val="${sz}"/>
        </w:rPr>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="${safeFont}" w:hAnsi="${safeFont}" w:cs="${safeFont}"/>
          <w:b/>
          <w:sz w:val="${sz}"/>
          <w:szCs w:val="${sz}"/>
        </w:rPr>
        <w:t>-----Hết-----</w:t>
      </w:r>
    </w:p>`;
  }

  return xml;
}
