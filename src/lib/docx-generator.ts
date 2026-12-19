import { Question, ExamMetadata } from '@/types/exam';
import {
  injectIntoTemplateDocx,
  injectMultipleExamsIntoSingleDocx,
  inspectTemplateDocx,
  TemplateFormatProfile,
} from './template-injector';

export type { TemplateFormatProfile };
export { inspectTemplateDocx };

export const DEFAULT_TEMPLATE_LABEL = 'MAU_DE_THI_tracnghiem.docx (Chuẩn Gốc 100%)';

export interface ActiveTemplateInfo {
  isCustom: boolean;
  fileName: string;
  updatedAt: number;
  profile: TemplateFormatProfile | null;
}

let defaultOfficialTemplateBuffer: ArrayBuffer | null = null;
let customTemplateBuffer: ArrayBuffer | null = null;
let activeTemplateInfo: ActiveTemplateInfo = {
  isCustom: false,
  fileName: DEFAULT_TEMPLATE_LABEL,
  updatedAt: 0,
  profile: null,
};

const IDB_NAME = 'aztool_template_store_v1';
const IDB_STORE = 'custom_templates';
const IDB_KEY = 'active_custom_docx';

type TemplateListener = (info: ActiveTemplateInfo) => void;
const listeners = new Set<TemplateListener>();

function notifyListeners() {
  const snapshot = { ...activeTemplateInfo };
  listeners.forEach(fn => {
    try {
      fn(snapshot);
    } catch {}
  });
}

export function subscribeTemplateChange(listener: TemplateListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getActiveTemplateInfo(): ActiveTemplateInfo {
  return { ...activeTemplateInfo };
}

function openTemplateIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveTemplateToIdb(
  buffer: ArrayBuffer,
  fileName: string,
  profile: TemplateFormatProfile
): Promise<void> {
  try {
    const db = await openTemplateIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(
        {
          buffer: buffer.slice(0),
          fileName,
          updatedAt: Date.now(),
          profile,
        },
        IDB_KEY
      );
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage quota/private mode errors silently
  }
}

async function clearTemplateFromIdb(): Promise<void> {
  try {
    const db = await openTemplateIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {}
}

let hydratedFromIdb = false;
export async function hydrateSavedCustomTemplate(): Promise<ActiveTemplateInfo> {
  if (hydratedFromIdb || typeof window === 'undefined') {
    return getActiveTemplateInfo();
  }
  hydratedFromIdb = true;
  try {
    const db = await openTemplateIdb();
    const saved = await new Promise<any>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();

    if (saved && saved.buffer instanceof ArrayBuffer && saved.fileName) {
      customTemplateBuffer = saved.buffer;
      const profile = saved.profile || (await inspectTemplateDocx(saved.buffer));
      activeTemplateInfo = {
        isCustom: true,
        fileName: saved.fileName,
        updatedAt: saved.updatedAt || Date.now(),
        profile,
      };
      notifyListeners();
    }
  } catch {}
  return getActiveTemplateInfo();
}

/**
 * Fetch or load the active template buffer (Custom template if confirmed, otherwise official MAU_DE_THI_tracnghiem.docx)
 */
async function getActiveTemplateBuffer(): Promise<ArrayBuffer> {
  if (!hydratedFromIdb && typeof window !== 'undefined') {
    await hydrateSavedCustomTemplate();
  }

  if (customTemplateBuffer) {
    return customTemplateBuffer;
  }

  if (defaultOfficialTemplateBuffer) {
    return defaultOfficialTemplateBuffer;
  }

  if (typeof window !== 'undefined') {
    const res = await fetch('/template/MAU_DE_THI_tracnghiem.docx');
    if (!res.ok) {
      throw new Error(`Không tải được template mẫu (${res.status})`);
    }
    const buf = await res.arrayBuffer();
    defaultOfficialTemplateBuffer = buf;
    return buf;
  } else {
    const fs = require('fs');
    const path = require('path');
    const filePath = path.join(process.cwd(), 'public', 'template', 'MAU_DE_THI_tracnghiem.docx');
    const fileBuf = fs.readFileSync(filePath);
    const arrayBuf = fileBuf.buffer.slice(
      fileBuf.byteOffset,
      fileBuf.byteOffset + fileBuf.byteLength
    ) as ArrayBuffer;
    defaultOfficialTemplateBuffer = arrayBuf;
    return arrayBuf;
  }
}

/**
 * Validates, confirms, and activates a user-uploaded custom format .docx template!
 */
export async function confirmCustomTemplate(
  buffer: ArrayBuffer,
  fileName: string
): Promise<ActiveTemplateInfo> {
  const profile = await inspectTemplateDocx(buffer);
  const cloned = buffer.slice(0);
  customTemplateBuffer = cloned;
  activeTemplateInfo = {
    isCustom: true,
    fileName,
    updatedAt: Date.now(),
    profile,
  };
  await saveTemplateToIdb(cloned, fileName, profile);
  notifyListeners();
  return getActiveTemplateInfo();
}

/**
 * Backwards-compatible helper
 */
export function setCustomTemplate(buffer: ArrayBuffer, fileName: string = 'File_Mau_Tuy_Chinh.docx') {
  void confirmCustomTemplate(buffer, fileName);
}

/**
 * Resets back to the official default MAU_DE_THI_tracnghiem.docx template
 */
export async function resetToDefaultTemplate(): Promise<ActiveTemplateInfo> {
  customTemplateBuffer = null;
  activeTemplateInfo = {
    isCustom: false,
    fileName: DEFAULT_TEMPLATE_LABEL,
    updatedAt: Date.now(),
    profile: null,
  };
  await clearTemplateFromIdb();
  notifyListeners();
  return getActiveTemplateInfo();
}

/**
 * Generate a Word .docx document using the currently active format template
 */
export async function generateStandardDocx(
  metadata: ExamMetadata,
  questions: Question[],
  hasAnswers: boolean = false,
  customExamCode?: string
): Promise<Blob> {
  const templateBuffer = await getActiveTemplateBuffer();

  return await injectIntoTemplateDocx(
    templateBuffer,
    metadata,
    questions,
    hasAnswers,
    customExamCode
  );
}

/**
 * Generate a single combined Word (.docx) document containing all mixed exam codes
 * formatted 100% according to the currently active template!
 */
export async function generateCombinedMixedDocx(
  metadata: ExamMetadata,
  exams: { code: string; questions: Question[] }[],
  hasAnswers: boolean = false
): Promise<Blob> {
  const templateBuffer = await getActiveTemplateBuffer();
  return await injectMultipleExamsIntoSingleDocx(templateBuffer, metadata, exams, hasAnswers);
}
