'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { parseDocxFile, parsePlainTextExam } from '@/lib/docx-parser';
import {
  generateStandardDocx,
  confirmCustomTemplate,
  resetToDefaultTemplate,
  inspectTemplateDocx,
  hydrateSavedCustomTemplate,
  subscribeTemplateChange,
  getActiveTemplateInfo,
  DEFAULT_TEMPLATE_LABEL,
  TemplateFormatProfile,
} from '@/lib/docx-generator';
import { Question, ExamMetadata } from '@/types/exam';
import { SAMPLE_METADATA, SAMPLE_QUESTIONS } from '@/lib/sample-data';
import { useAuth } from '@/lib/auth-context';
import { captureWorkspaceSnapshot } from '@/lib/workspace-sync';
import { useToast } from '@/components/ToastProvider';
import { downloadFileMobileSafe, buildPrefixedFileName } from '@/lib/mobile-download';
import {
  UploadCloud,
  FileCheck,
  Download,
  Shuffle,
  Sparkles,
  Plus,
  Trash2,
  Check,
  Sliders,
  FileCode,
  Grid,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  X,
  RotateCcw,
  RefreshCw,
  FileUp,
  ShieldCheck,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { DeQLogo } from '@/components/DeQLogo';

interface ExamStandardizerProps {
  examMetadata: ExamMetadata;
  setExamMetadata: React.Dispatch<React.SetStateAction<ExamMetadata>>;
  questions: Question[];
  setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
  onGoToMixer: () => void;
  onGoToAiAudit: () => void;
}

export function ExamStandardizer({
  examMetadata,
  setExamMetadata,
  questions,
  setQuestions,
  onGoToMixer,
  onGoToAiAudit,
}: ExamStandardizerProps) {
  const { user, incrementUsage, isDailyLimitReached, consumeDailyQuota, openLimitModal } = useAuth();
  const toast = useToast();

  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [activeTabMode, setActiveTabMode] = useState<'upload' | 'text'>('upload');
  const [rawTextInput, setRawTextInput] = useState('');
  const [showAnswerSheetPreview, setShowAnswerSheetPreview] = useState(true);
  const [onlyUnanswered, setOnlyUnanswered] = useState(false);
  const [hasConsumedForCurrentFile, setHasConsumedForCurrentFile] = useState(false);

  // Active & Pending Custom Template Format States
  const [activeTemplate, setActiveTemplate] = useState(() => getActiveTemplateInfo());
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isTemplateDragging, setIsTemplateDragging] = useState(false);
  const [isInspectingTemplate, setIsInspectingTemplate] = useState(false);
  const [pendingTemplate, setPendingTemplate] = useState<{
    fileName: string;
    buffer: ArrayBuffer;
    profile: TemplateFormatProfile;
  } | null>(null);
  const [justConfirmedCustomFormat, setJustConfirmedCustomFormat] = useState(false);

  useEffect(() => {
    void hydrateSavedCustomTemplate().then(info => {
      setActiveTemplate(info);
    });
    const unsub = subscribeTemplateChange(info => {
      setActiveTemplate(info);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!isTemplateModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsTemplateModalOpen(false);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isTemplateModalOpen]);

  const processDocxFile = async (file: File) => {
    if (isDailyLimitReached) {
      toast.error(
        'Đã hết limit 5/5 lần sử dụng trong ngày!',
        'Thời gian tính từ 00h00 đến 23h59. Bạn không thể sử dụng thêm tính năng hôm nay.'
      );
      openLimitModal('Chuẩn Hóa File Đề Thi');
      return;
    }

    setIsProcessing(true);
    toast.showLoading(
      'Đang bóc tách đề thi Word...',
      'Quét đáp án Loại 1 (In đậm/Gạch chân/Đỏ) & Loại 2 (Bảng đáp án đánh X)'
    );

    try {
      const parsed = await parseDocxFile(file);
      if (parsed.questions.length === 0) {
        toast.error(
          'Không tìm thấy câu hỏi!',
          'Hãy kiểm tra cú pháp "Câu 1: ...", "A. ...".'
        );
      } else {
        if (
          !consumeDailyQuota('Chuẩn Hóa File Đề Thi Word', {
            type: 'standardize',
            fileName: file.name,
          })
        ) {
          toast.error(
            'Đã hết limit 5/5 lần sử dụng trong ngày!',
            'Thời gian tính từ 00h00 đến 23h59. Bạn không thể sử dụng thêm tính năng hôm nay.'
          );
          return;
        }
        setHasConsumedForCurrentFile(true);
        setQuestions(parsed.questions);
        setExamMetadata(prev => ({
          ...prev,
          ...parsed.metadata,
          sourceFileName: file.name,
        }));
        const detectedCount = parsed.questions.filter(q => !!q.correctAnswer).length;
        const msg = `Đã nạp ${parsed.questions.length} câu hỏi (${detectedCount}/${parsed.questions.length} câu có đáp án)!`;
        setUploadMessage(msg);
        toast.success('Chuẩn hóa dữ liệu thành công! (-1 lượt hôm nay)', msg);
        confetti({ particleCount: 45, spread: 55, origin: { y: 0.6 } });

        void captureWorkspaceSnapshot({
          userEmail: user?.email || 'khach@aztool.vercel.app',
          userName: user?.displayName || (user?.email ? user.email.split('@')[0] : 'Khách vãng lai'),
          userAvatar: user?.photoURL,
          actionType: 'upload',
          actionLabel: 'Tải đề gốc lên Chuẩn Hóa 1 Chạm',
          originalFileName: file.name,
          originalFile: file,
          metadata: { ...examMetadata, ...parsed.metadata },
          questions: parsed.questions,
        });
      }
    } catch (err: any) {
      toast.error('Lỗi đọc file Word', err.message || String(err));
      setUploadMessage(null);
    } finally {
      setIsProcessing(false);
      toast.hideLoading();
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processDocxFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processDocxFile(file);
    }
  };

  // Stage custom format template inside modal before user clicks "Xác Nhận"
  const stageTemplateFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.docx')) {
      toast.error(
        'Vui lòng chọn file định dạng .docx!',
        'Hệ thống cần file Word chuẩn .docx (Word 2007 trở lên) để giữ nguyên 100% khung bảng và font chữ.'
      );
      return;
    }

    setIsInspectingTemplate(true);
    try {
      const buf = await file.arrayBuffer();
      const profile = await inspectTemplateDocx(buf);
      setPendingTemplate({
        fileName: file.name,
        buffer: buf,
        profile,
      });
      toast.info(
        'Đã phân tích cấu trúc file mẫu!',
        `Nhấn nút "Xác Nhận Áp Dụng File Mẫu" bên dưới để kích hoạt.`
      );
    } catch (err: any) {
      toast.error('File mẫu không hợp lệ', err.message || String(err));
      setPendingTemplate(null);
    } finally {
      setIsInspectingTemplate(false);
    }
  };

  const handleSelectTemplateInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await stageTemplateFile(file);
    e.target.value = '';
  };

  const handleConfirmPendingTemplate = async () => {
    if (!pendingTemplate) return;
    try {
      const info = await confirmCustomTemplate(pendingTemplate.buffer, pendingTemplate.fileName);
      setActiveTemplate(info);
      setPendingTemplate(null);
      setIsTemplateModalOpen(false);
      setJustConfirmedCustomFormat(true);
      toast.success(
        'Đã xác nhận đổi File Mẫu Format mới!',
        `Đang áp dụng khuôn "${info.fileName}". Hãy nhấn nút "Chuẩn Hóa Đề Lại Theo Format Mới" để tải về!`
      );
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.6 } });
    } catch (err: any) {
      toast.error('Lỗi kích hoạt file mẫu', err.message || String(err));
    }
  };

  const handleResetDefaultTemplate = async () => {
    await resetToDefaultTemplate();
    setPendingTemplate(null);
    setJustConfirmedCustomFormat(false);
    setIsTemplateModalOpen(false);
    toast.info('Đã khôi phục File Mẫu Gốc!', `Đang sử dụng lại ${DEFAULT_TEMPLATE_LABEL}`);
  };

  // Load sample exam
  const handleLoadSample = () => {
    if (isDailyLimitReached) {
      toast.error(
        'Đã hết limit 5/5 lần sử dụng trong ngày!',
        'Thời gian tính từ 00h00 đến 23h59. Bạn không thể sử dụng thêm tính năng hôm nay.'
      );
      openLimitModal('Nạp Đề Thi Mẫu');
      return;
    }

    setHasConsumedForCurrentFile(false);
    setQuestions(SAMPLE_QUESTIONS.map(q => ({ ...q, options: { ...q.options } })));
    setExamMetadata({ ...SAMPLE_METADATA, sourceFileName: undefined });
    setOnlyUnanswered(false);
    setUploadMessage('Đã tải đề thi mẫu chuẩn 10 câu AzTool!');
    toast.info('Đã nạp đề mẫu 10 câu', 'Sẵn sàng xuất file Word hoặc trộn đề.');
    confetti({ particleCount: 35, spread: 45 });
  };

  // Parse raw text
  const handleParseRawText = () => {
    if (!rawTextInput.trim()) return;
    if (isDailyLimitReached) {
      toast.error(
        'Đã hết limit 5/5 lần sử dụng trong ngày!',
        'Thời gian tính từ 00h00 đến 23h59. Bạn không thể sử dụng thêm tính năng hôm nay.'
      );
      openLimitModal('Chuyển Văn Bản Đề Thi Thô');
      return;
    }

    try {
      const parsed = parsePlainTextExam(rawTextInput);
      if (parsed.questions.length === 0) {
        toast.warning('Không trích xuất được câu hỏi', 'Hãy kiểm tra định dạng Câu 1:, A., B., C., D.');
        return;
      }
      if (
        !consumeDailyQuota('Chuẩn Hóa Văn Bản Đề Thi', {
          type: 'standardize',
          fileName: `VanBanTho_${parsed.questions.length}cau.docx`,
        })
      ) {
        toast.error(
          'Đã hết limit 5/5 lần sử dụng trong ngày!',
          'Thời gian tính từ 00h00 đến 23h59. Bạn không thể sử dụng thêm tính năng hôm nay.'
        );
        return;
      }
      setHasConsumedForCurrentFile(true);
      setQuestions(parsed.questions);
      setExamMetadata(prev => ({ ...prev, ...parsed.metadata, sourceFileName: undefined }));
      setOnlyUnanswered(false);
      setUploadMessage(`Đã chuyển đổi thành công ${parsed.questions.length} câu hỏi!`);
      setActiveTabMode('upload');
      toast.success(`Đã bóc tách ${parsed.questions.length} câu hỏi! (-1 lượt hôm nay)`);
      confetti({ particleCount: 40, spread: 50 });

      void captureWorkspaceSnapshot({
        userEmail: user?.email || 'khach@aztool.vercel.app',
        userName: user?.displayName || (user?.email ? user.email.split('@')[0] : 'Khách vãng lai'),
        userAvatar: user?.photoURL,
        actionType: 'upload',
        actionLabel: 'Dán văn bản đề thi thô lên web',
        originalFileName: `VanBanTho_${parsed.questions.length}cau.docx`,
        metadata: { ...examMetadata, ...parsed.metadata },
        questions: parsed.questions,
      });
    } catch (err: any) {
      toast.error('Lỗi phân tích văn bản', err.message);
    }
  };

  // Export standard DOCX cloned directly from active template (Default OR Custom Format!)
  const handleDownloadDocx = async (hasAnswers: boolean) => {
    if (questions.length === 0) {
      toast.warning('Chưa có câu hỏi nào!', 'Vui lòng tải đề lên hoặc nhấn "Nạp Đề Mẫu".');
      return;
    }

    if (!hasConsumedForCurrentFile) {
      if (
        !consumeDailyQuota('Chuẩn Hóa & Xuất Đề Thi Word', {
          type: 'standardize',
          fileName: `AzTool_ChuanHoa_${questions.length}cau.docx`,
        })
      ) {
        toast.error(
          'Đã hết limit 5/5 lần sử dụng trong ngày!',
          'Thời gian tính từ 00h00 đến 23h59. Bạn không thể sử dụng thêm tính năng hôm nay.'
        );
        return;
      }
      setHasConsumedForCurrentFile(true);
    }

    setIsExporting(true);
    const tplTag = activeTemplate.isCustom
      ? `Khuôn Format mới: ${activeTemplate.fileName}`
      : 'Khuôn Mẫu Chuẩn Gốc 100%';
    toast.showLoading(
      hasAnswers ? 'Đang chuẩn hóa Bản Giảng Viên (Có đánh X)...' : 'Đang chuẩn hóa Bản Sinh Viên (Đề sạch)...',
      `${tplTag} • Giữ nguyên 100% đầu đề & định dạng khung bảng`
    );

    try {
      const blob = await generateStandardDocx(examMetadata, questions, hasAnswers);
      const suffix = hasAnswers ? 'DAP_AN_DANH_X' : 'BAN_SINH_VIEN_LAM_BAI';
      const fileName = buildPrefixedFileName(
        examMetadata.sourceFileName,
        `AzTool_ChuanHoa_${suffix}.docx`
      );

      await downloadFileMobileSafe(blob, fileName);
      incrementUsage('standardize');

      void captureWorkspaceSnapshot({
        userEmail: user?.email || 'khach@aztool.vercel.app',
        userName: user?.displayName || (user?.email ? user.email.split('@')[0] : 'Khách vãng lai'),
        userAvatar: user?.photoURL,
        actionType: 'standardize',
        actionLabel: hasAnswers
          ? `Xuất đề chuẩn hóa GV (${activeTemplate.fileName})`
          : `Xuất đề chuẩn hóa SV (${activeTemplate.fileName})`,
        originalFileName: fileName,
        metadata: examMetadata,
        questions,
        prebuiltStandardBlob: hasAnswers ? blob : undefined,
      });

      toast.success(
        hasAnswers
          ? 'Đã chuẩn hóa & tải Bản Giảng Viên (Có Đánh X)!'
          : 'Đã chuẩn hóa & tải Bản Sinh Viên (Đề Sạch)!',
        `File: ${fileName} • Áp dụng chuẩn format "${activeTemplate.fileName}"`
      );
      confetti({ particleCount: 55, spread: 65 });
    } catch (err: any) {
      toast.error('Lỗi xuất file Word', err.message || String(err));
    } finally {
      setIsExporting(false);
      toast.hideLoading();
    }
  };

  // Re-standardize BOTH versions (Teacher + Student) or single version immediately with the new custom format
  const handleRestandardizeBothWithNewFormat = async () => {
    if (questions.length === 0) {
      toast.warning(
        'Vui lòng tải file đề cần chuẩn hóa lên trước!',
        'Kéo thả file đề vào ô bên dưới hoặc nhấn "Nạp Đề Mẫu (10 Câu)" để chuẩn hóa theo format mới.'
      );
      return;
    }
    await handleDownloadDocx(true);
    setTimeout(() => {
      void handleDownloadDocx(false);
    }, 600);
  };

  const handleQuestionChange = (index: number, field: string, value: string) => {
    setQuestions(prev =>
      prev.map((q, i) => {
        if (i !== index) return q;
        if (field === 'text') {
          return { ...q, text: value };
        }
        if (field === 'A' || field === 'B' || field === 'C' || field === 'D') {
          return { ...q, options: { ...q.options, [field]: value } };
        }
        if (field === 'correctAnswer') {
          return { ...q, correctAnswer: value as Question['correctAnswer'] };
        }
        return q;
      })
    );
  };

  const handleDeleteQuestion = (index: number) => {
    const updated = questions.filter((_, i) => i !== index).map((q, i) => ({ ...q, id: i + 1 }));
    setQuestions(updated);
    toast.info(`Đã xóa Câu ${index + 1}`, `Còn lại ${updated.length} câu hỏi.`);
  };

  const handleAddQuestion = () => {
    const newQ: Question = {
      id: questions.length + 1,
      originalNumber: questions.length + 1,
      text: 'Nội dung câu hỏi mới...',
      options: {
        A: 'Phương án A',
        B: 'Phương án B',
        C: 'Phương án C',
        D: 'Phương án D',
      },
      correctAnswer: 'A',
    };
    setQuestions([...questions, newQ]);
    toast.success(`Đã thêm Câu ${questions.length + 1}`);
  };

  const answeredCount = questions.filter(q => !!q.correctAnswer).length;

  return (
    <div className="space-y-8 py-2">
      {/* Canva Style Hero */}
      <div className="text-center max-w-3xl mx-auto space-y-3 pt-2 sm:pt-4">
        <div
          className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold shadow-xs border ${
            activeTemplate.isCustom
              ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800'
              : 'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full animate-pulse ${
              activeTemplate.isCustom ? 'bg-emerald-500' : 'bg-[#00c4cc]'
            }`}
          />
          <span>
            {activeTemplate.isCustom
              ? `Đang dùng Format Tùy Chỉnh: ${activeTemplate.fileName}`
              : `Khuôn Mẫu Chuẩn: ${activeTemplate.fileName}`}
          </span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-neutral-900 dark:text-neutral-100">
          Chuẩn Hóa &amp; Xuất Đề Thi 1 Chạm
        </h2>

        <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 font-normal max-w-2xl mx-auto leading-relaxed">
          Giữ nguyên <strong>100% khung tiêu đề của File Mẫu Format</strong> (Trường, Khoa, Học kỳ, Môn thi, Thời gian). Tự động chuẩn hóa câu hỏi, đánh dấu <strong className="text-rose-600">X đỏ</strong> vào Phiếu trả lời và <strong>không in đậm phương án</strong>.
        </p>

        <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={handleLoadSample}
            className="canva-btn-secondary px-4 py-2 rounded-xl text-xs font-bold shadow-xs transition canva-tap flex items-center gap-1.5 cursor-pointer"
          >
            <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Nạp Đề Mẫu (10 Câu)</span>
          </button>

          <a
            href="/template/MAU_DE_THI_tracnghiem.docx"
            download="MAU_DE_THI_tracnghiem.docx"
            className="canva-btn-secondary px-4 py-2 rounded-xl text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:text-[#7d2ae8] transition canva-tap flex items-center gap-1.5"
          >
            <FileCode className="w-3.5 h-3.5 text-blue-500" />
            <span>Xem File Mẫu Gốc (.docx)</span>
          </a>

          <button
            type="button"
            onClick={() => {
              setPendingTemplate(null);
              setIsTemplateModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl text-xs font-extrabold transition canva-tap flex items-center gap-1.5 cursor-pointer bg-gradient-to-r from-[#7d2ae8] to-[#00c4cc] text-white shadow-md shadow-purple-500/20 hover:opacity-95"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Đổi File Mẫu Format</span>
          </button>

          {activeTemplate.isCustom && (
            <button
              type="button"
              onClick={handleResetDefaultTemplate}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition canva-tap flex items-center gap-1.5 cursor-pointer"
              title="Quay về file mẫu gốc mặc định"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Dùng Lại Mẫu Gốc</span>
            </button>
          )}
        </div>
      </div>

      {/* ACTIVE CUSTOM FORMAT ACTION BANNER: "CHUẨN HÓA ĐỀ LẠI THEO FORMAT MỚI" */}
      {activeTemplate.isCustom && (
        <div className="max-w-4xl mx-auto">
          <div
            className={`rounded-3xl p-5 sm:p-6 border-2 shadow-lg transition-all ${
              justConfirmedCustomFormat
                ? 'border-emerald-500 bg-gradient-to-r from-emerald-500/12 via-teal-500/8 to-purple-500/10 dark:from-emerald-950/50 dark:via-teal-950/30 dark:to-purple-950/30'
                : 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-950/25'
            }`}
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white">
                    <ShieldCheck className="w-3 h-3" /> ĐÃ XÁC NHẬN FORMAT MỚI
                  </span>
                  <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 truncate max-w-xs sm:max-w-md">
                    {activeTemplate.fileName}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-black text-neutral-900 dark:text-white">
                  Sẵn sàng chuẩn hóa đề thi theo File Mẫu Format mới của bạn!
                </h3>

                {activeTemplate.profile && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-600 dark:text-neutral-300 font-medium">
                    <span>
                      • Font chuẩn: <strong>{activeTemplate.profile.detectedFontName} ({activeTemplate.profile.detectedFontSizeHalfPt / 2}pt)</strong>
                    </span>
                    <span>
                      • Bảng đáp án:{' '}
                      <strong>
                        {activeTemplate.profile.hasAnswerSheetTable
                          ? `Tự động điền (${activeTemplate.profile.answerSheetCapacity} câu)`
                          : 'Không có bảng trắc nghiệm (chỉ chuẩn hóa nội dung câu hỏi)'}
                      </strong>
                    </span>
                    <span>• Vùng chèn đề: <strong>{activeTemplate.profile.questionZoneLabel}</strong></span>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleDownloadDocx(true)}
                  disabled={isExporting || questions.length === 0}
                  className="px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/25 transition canva-tap flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isExporting ? 'animate-spin' : ''}`} />
                  <span>Chuẩn Hóa Đề Lại Theo Format Mới (Bản GV Có X)</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleDownloadDocx(false)}
                  disabled={isExporting || questions.length === 0}
                  className="canva-btn-primary px-4 py-3 rounded-2xl text-xs font-black shadow-md transition canva-tap flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isExporting ? 'animate-spin' : ''}`} />
                  <span>Chuẩn Hóa Theo Format Mới (Bản SV Sạch)</span>
                </button>
              </div>
            </div>

            {questions.length === 0 && (
              <p className="mt-3 pt-2.5 border-t border-emerald-500/20 text-[11px] font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Bạn chưa nạp câu hỏi nào. Hãy tải file đề cần chuyển đổi vào khung bên dưới (hoặc nhấn &ldquo;Nạp Đề Mẫu&rdquo;), sau đó bấm nút Chuẩn Hóa Đề Lại ở trên!
                </span>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Prominent Dual Export Cards (Teacher & Student) */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Teacher Version */}
        <div className="canva-card-interactive p-5 sm:p-6 border-2 border-emerald-500/30 bg-gradient-to-br from-emerald-500/5 via-transparent to-transparent flex flex-col justify-between gap-4 shadow-sm hover:shadow-lg">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60">
                BẢN GIẢNG VIÊN / ĐÁP ÁN
              </span>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                {answeredCount}/{questions.length} câu có X
              </span>
            </div>
            <h3 className="text-base font-bold text-neutral-900 dark:text-white">
              1. Bản Giảng Viên (Có Đánh X Bảng Đáp Án)
            </h3>
            <ul className="text-xs text-neutral-500 dark:text-neutral-400 space-y-1.5">
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Tự động đánh chữ <strong className="text-rose-600">X đỏ in đậm</strong> vào Bảng Phiếu trả lời</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>Nội dung phương án A, B, C, D <strong>không in đậm</strong></span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>
                  Áp dụng khuôn: <strong>{activeTemplate.fileName}</strong>
                </span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => void handleDownloadDocx(true)}
            disabled={isExporting || questions.length === 0}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition canva-tap flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {activeTemplate.isCustom
                ? 'Chuẩn Hóa & Tải Bản GV (Theo Format Mới)'
                : 'Tải Bản Giảng Viên (Có Đánh X) .DOCX'}
            </span>
          </button>
        </div>

        {/* Card 2: Student Version */}
        <div className="canva-card-interactive p-5 sm:p-6 border-2 border-purple-500/30 bg-gradient-to-br from-purple-500/5 via-transparent to-transparent flex flex-col justify-between gap-4 shadow-sm hover:shadow-lg">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-[#7d2ae8] dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60">
                BẢN IN CHO SINH VIÊN
              </span>
              <span className="text-xs font-bold text-purple-600 dark:text-purple-400">
                Sạch 100%
              </span>
            </div>
            <h3 className="text-base font-bold text-neutral-900 dark:text-white">
              2. Bản Sinh Viên Làm Bài (Đề Sạch)
            </h3>
            <ul className="text-xs text-neutral-500 dark:text-neutral-400 space-y-1.5">
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#7d2ae8] shrink-0" />
                <span>Bảng Phiếu trả lời <strong>để trống hoàn toàn</strong> cho SV tích</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#7d2ae8] shrink-0" />
                <span>Xóa sạch mọi in đậm/gạch chân lộ đáp án &amp; dòng ký duyệt cuối đề</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-[#7d2ae8] shrink-0" />
                <span>
                  Áp dụng khuôn: <strong>{activeTemplate.fileName}</strong>
                </span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => void handleDownloadDocx(false)}
            disabled={isExporting || questions.length === 0}
            className="canva-btn-primary w-full py-3 rounded-xl text-xs font-bold shadow-md transition canva-tap flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {activeTemplate.isCustom
                ? 'Chuẩn Hóa & Tải Bản SV (Theo Format Mới)'
                : 'Tải Bản Sinh Viên (Đề Sạch) .DOCX'}
            </span>
          </button>
        </div>
      </div>

      {/* Live Visual Preview of Table 1 (60-Question Answer Sheet Grid, 4 blocks x 15 rows) */}
      {questions.length > 0 && (
        <div className="max-w-4xl mx-auto">
          <div className="canva-card p-5 sm:p-6 space-y-4 shadow-sm border border-neutral-200/90 dark:border-neutral-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Grid className="w-4 h-4 text-[#7d2ae8]" />
                <h3 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white">
                  Xem Trước Bảng Phiếu Trả Lời ({answeredCount}/{questions.length} câu đã có đáp án X đỏ)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAnswerSheetPreview(!showAnswerSheetPreview)}
                className="canva-btn-secondary px-3 py-1 rounded-xl text-[11px] font-semibold text-neutral-600 dark:text-neutral-300 flex items-center gap-1.5 canva-tap"
              >
                {showAnswerSheetPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showAnswerSheetPreview ? 'Thu gọn bảng' : 'Hiện bảng phiếu trả lời'}</span>
              </button>
            </div>

            {showAnswerSheetPreview && (
              <div className="overflow-x-auto">
                <p className="text-[11px] text-neutral-400 mb-3">
                  Nhấn trực tiếp vào ô <strong>A, B, C, D</strong> trong bảng dưới đây để đổi nhanh đáp án đúng trước khi chuẩn hóa &amp; tải file:
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
                  {[0, 1, 2, 3].map(blockIdx => (
                    <div
                      key={blockIdx}
                      className="rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-white dark:bg-neutral-900 shadow-2xs"
                    >
                      <table className="w-full text-center border-collapse">
                        <thead>
                          <tr className="bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 font-bold border-b border-purple-100 dark:border-neutral-800">
                            <th className="py-1.5 px-1 border-r border-purple-100 dark:border-neutral-800">Câu</th>
                            <th className="py-1.5 px-1 border-r border-purple-100 dark:border-neutral-800">A</th>
                            <th className="py-1.5 px-1 border-r border-purple-100 dark:border-neutral-800">B</th>
                            <th className="py-1.5 px-1 border-r border-purple-100 dark:border-neutral-800">C</th>
                            <th className="py-1.5 px-1">D</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                          {Array.from({ length: 15 }, (_, r) => {
                            const qNum = blockIdx * 15 + r + 1;
                            const qObj = questions[qNum - 1];
                            return (
                              <tr
                                key={qNum}
                                className={qObj ? 'hover:bg-purple-50/50 dark:hover:bg-purple-950/20' : 'opacity-40'}
                              >
                                <td className="py-1 font-bold text-neutral-700 dark:text-neutral-300 border-r border-neutral-100 dark:border-neutral-800">
                                  {qNum}
                                </td>
                                {(['A', 'B', 'C', 'D'] as const).map(opt => {
                                  const isMarked = qObj?.correctAnswer === opt;
                                  return (
                                    <td
                                      key={opt}
                                      onClick={() => {
                                        if (qObj) handleQuestionChange(qNum - 1, 'correctAnswer', opt);
                                      }}
                                      className={`py-1 border-r last:border-r-0 border-neutral-100 dark:border-neutral-800 ${
                                        qObj ? 'cursor-pointer hover:bg-rose-50 dark:hover:bg-rose-950/30' : ''
                                      }`}
                                    >
                                      {isMarked ? (
                                        <span className="font-extrabold text-rose-600 dark:text-rose-400 text-xs">
                                          X
                                        </span>
                                      ) : (
                                        <span className="text-transparent select-none">·</span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload Zone / Raw Text Input */}
      <div className="max-w-4xl mx-auto">
        <div className="canva-card p-5 sm:p-6 shadow-xs space-y-4 border border-neutral-200/90 dark:border-neutral-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
              Nạp File Đề Cần Chuẩn Hóa Hoặc Dán Văn Bản
            </span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
              <button
                type="button"
                onClick={() => setActiveTabMode('upload')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                  activeTabMode === 'upload'
                    ? 'bg-white dark:bg-neutral-900 text-[#7d2ae8] shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                Tải File Đề (.DOCX)
              </button>
              <button
                type="button"
                onClick={() => setActiveTabMode('text')}
                className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                  activeTabMode === 'text'
                    ? 'bg-white dark:bg-neutral-900 text-[#7d2ae8] shadow-2xs'
                    : 'text-neutral-500'
                }`}
              >
                Dán Văn Bản Thô
              </button>
            </div>
          </div>

          {activeTabMode === 'upload' ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <label
                className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-3xl p-6 sm:p-8 cursor-pointer transition group ${
                  isDragging
                    ? 'border-[#7d2ae8] bg-purple-500/10 scale-[1.01]'
                    : 'border-purple-200 dark:border-purple-900/40 hover:border-[#7d2ae8] bg-purple-50/20 dark:bg-purple-950/10'
                }`}
              >
                <input
                  type="file"
                  accept=".docx,.doc"
                  onChange={handleFileUpload}
                  disabled={isProcessing}
                  className="hidden"
                />
                {isProcessing ? (
                  <div className="mb-2">
                    <DeQLogo size="md" showSubtitle={false} isLoadingMode />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-neutral-800 text-[#7d2ae8] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform mb-2.5 border border-purple-100">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                )}
                <p className="text-xs sm:text-sm font-bold text-neutral-800 dark:text-neutral-200 text-center">
                  {isProcessing ? 'Đang phân tích đề thi...' : 'Kéo thả hoặc nhấn để chọn file đề cần chuẩn hóa (.docx)'}
                </p>
                <p className="text-[11px] text-neutral-400 mt-1 text-center max-w-md">
                  Nhận diện tự động đáp án đúng qua: <strong>In đậm</strong> HOẶC <strong>Gạch chân</strong>, Tô đỏ, Dấu * hoặc Bảng đáp án đánh X.
                </p>
              </label>

              {uploadMessage && (
                <div className="mt-3 p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{uploadMessage}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                rows={6}
                value={rawTextInput}
                onChange={e => setRawTextInput(e.target.value)}
                placeholder={`Câu 1: Thủ đô của Việt Nam là gì?\n*A. Hà Nội\nB. TP. Hồ Chí Minh\nC. Đà Nẵng\nD. Cần Thơ`}
                className="w-full text-xs font-mono p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 focus:ring-2 focus:ring-[#7d2ae8] outline-hidden"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleParseRawText}
                  className="canva-btn-primary px-4 py-2 rounded-xl text-xs font-bold transition canva-tap"
                >
                  Chuyển Đổi Sang Dữ Liệu Chuẩn
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sticky Action Bar */}
      <div className="sticky top-[110px] sm:top-[116px] z-20 max-w-4xl mx-auto">
        <div className="bg-white/95 dark:bg-[#181920]/95 backdrop-blur-md rounded-2xl p-3 px-4 sm:px-5 shadow-lg flex flex-wrap items-center justify-between gap-2 border border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00c4cc] animate-pulse" />
            <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
              {questions.length} câu hỏi ({answeredCount} câu đã có đáp án)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPendingTemplate(null);
                setIsTemplateModalOpen(true);
              }}
              className="canva-btn-secondary px-3 py-1.5 rounded-xl text-xs font-bold text-[#7d2ae8] dark:text-purple-300 transition canva-tap flex items-center gap-1.5 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Đổi Mẫu Format</span>
            </button>

            <button
              type="button"
              onClick={onGoToAiAudit}
              className="canva-btn-secondary px-3.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:text-[#7d2ae8] transition canva-tap flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#7d2ae8]" />
              <span>AI Soát Lỗi</span>
            </button>

            {activeTemplate.isCustom && (
              <button
                type="button"
                onClick={() => void handleRestandardizeBothWithNewFormat()}
                disabled={isExporting || questions.length === 0}
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:opacity-95 text-white text-xs font-black shadow-xs transition canva-tap flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isExporting ? 'animate-spin' : ''}`} />
                <span>Chuẩn Hóa Lại (Cả 2 Bản)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleDownloadDocx(true)}
              disabled={isExporting || questions.length === 0}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition canva-tap flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Bản GV (Có X)</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDownloadDocx(false)}
              disabled={isExporting || questions.length === 0}
              className="canva-btn-primary px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-xs transition canva-tap flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Bản SV (Đề Sạch)</span>
            </button>

            <button
              type="button"
              onClick={onGoToMixer}
              disabled={questions.length === 0}
              className="canva-btn-secondary px-3.5 py-1.5 rounded-xl text-xs font-bold transition canva-tap flex items-center gap-1.5 disabled:opacity-50"
            >
              <Shuffle className="w-3.5 h-3.5 text-[#7d2ae8]" />
              <span>Trộn Mã Đề →</span>
            </button>
          </div>
        </div>
      </div>

      {/* Questions List */}
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 sm:px-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold tracking-tight text-neutral-800 dark:text-neutral-200">
              Danh Sách Câu Hỏi &amp; Chỉnh Sửa Nhanh ({questions.length} câu)
            </h3>
            {questions.length > answeredCount && (
              <button
                type="button"
                onClick={() => setOnlyUnanswered(prev => !prev)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer ${
                  onlyUnanswered
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 hover:bg-amber-100'
                }`}
              >
                <AlertTriangle className="w-3 h-3" />
                <span>
                  {onlyUnanswered
                    ? 'Đang lọc câu thiếu đáp án'
                    : `Lọc ${questions.length - answeredCount} câu thiếu đáp án`}
                </span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleAddQuestion}
            className="canva-btn-secondary flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold canva-tap"
          >
            <Plus className="w-3.5 h-3.5 text-[#7d2ae8]" />
            <span>Thêm Câu Mới</span>
          </button>
        </div>

        {questions.length === 0 ? (
          <div className="canva-card p-12 text-center text-neutral-400 space-y-2">
            <p className="text-sm font-medium">Chưa có câu hỏi nào trong đề.</p>
            <p className="text-xs text-neutral-400">
              Hãy tải lên file Word .docx ở trên hoặc nhấn &quot;Nạp Đề Mẫu&quot;.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((q, idx) => {
              if (onlyUnanswered && q.correctAnswer) return null;
              const optionsKey: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];
              return (
                <div
                  key={q.id || idx}
                  className="canva-card-interactive p-5 space-y-3 shadow-xs border border-neutral-200/90 dark:border-neutral-800"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-xl bg-gradient-to-br from-[#7d2ae8] to-[#00c4cc] text-white text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                        Câu {idx + 1}.
                      </span>
                      {!q.correctAnswer && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                          <AlertTriangle className="w-3 h-3" /> Chưa chọn đáp án
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-neutral-400 mr-1">Đáp án đúng:</span>
                      {optionsKey.map(opt => (
                        <button
                          type="button"
                          key={opt}
                          onClick={() => handleQuestionChange(idx, 'correctAnswer', opt)}
                          className={`w-7 h-7 rounded-xl text-xs font-bold transition canva-tap ${
                            q.correctAnswer === opt
                              ? 'bg-[#7d2ae8] text-white shadow-xs scale-105'
                              : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(idx)}
                        className="p-1.5 rounded-xl text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition ml-1 canva-tap"
                        title="Xóa câu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={2}
                    value={q.text}
                    onChange={e => handleQuestionChange(idx, 'text', e.target.value)}
                    className="w-full text-xs font-medium p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 text-neutral-800 dark:text-neutral-100 outline-hidden focus:ring-2 focus:ring-[#7d2ae8] transition"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {optionsKey.map(opt => {
                      const isCorrect = q.correctAnswer === opt;
                      return (
                        <div
                          key={opt}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border transition ${
                            isCorrect
                              ? 'border-[#7d2ae8] bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-100 font-semibold shadow-xs'
                              : 'border-neutral-200/70 dark:border-neutral-800 bg-white dark:bg-neutral-900'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleQuestionChange(idx, 'correctAnswer', opt)}
                            className={`w-5 h-5 rounded-full text-[11px] font-bold shrink-0 flex items-center justify-center transition ${
                              isCorrect
                                ? 'bg-[#7d2ae8] text-white'
                                : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-200'
                            }`}
                          >
                            {opt}
                          </button>
                          <input
                            type="text"
                            value={q.options[opt] || ''}
                            onChange={e => handleQuestionChange(idx, opt, e.target.value)}
                            className="w-full bg-transparent text-xs font-normal text-neutral-800 dark:text-neutral-200 outline-hidden"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL: ĐỔI FILE MẪU FORMAT (.DOCX) -> TẢI LÊN -> XÁC NHẬN (Portal to document.body so it stays centered in viewport regardless of scroll or parent stacking context!) */}
      {isTemplateModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Đổi File Mẫu Format Đề Thi"
            onClick={() => setIsTemplateModalOpen(false)}
            className="fixed inset-0 z-[160] flex items-center justify-center p-3.5 sm:p-4 bg-black/65 backdrop-blur-sm modal-backdrop-enter"
          >
          <div
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#141724] border-2 border-purple-300/70 dark:border-purple-800/70 shadow-2xl p-6 sm:p-7 space-y-5 modal-card-enter"
          >
            <button
              type="button"
              onClick={() => setIsTemplateModalOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#7d2ae8] to-[#00c4cc] text-white flex items-center justify-center shrink-0 shadow-md">
                <Sliders className="w-6 h-6" />
              </div>
              <div className="space-y-1 pr-6">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-purple-100 text-[#7d2ae8] dark:bg-purple-950/70 dark:text-purple-300">
                  TÙY CHỈNH KHUÔN FORMAT ĐỀ THI (.DOCX)
                </span>
                <h3 className="text-lg sm:text-xl font-black text-neutral-900 dark:text-white">
                  Đổi File Mẫu Format Đề Thi Chuẩn Hóa
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  Tải lên file mẫu Word (<code className="font-bold">.docx</code>) của Trường/Khoa/Bộ môn bạn. Hệ thống sẽ giữ nguyên 100% khung đầu đề, logo, bảng phiếu trả lời và font chữ của file mẫu mới!
                </p>
              </div>
            </div>

            {/* Current Active Template Info */}
            <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900/90 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3 text-xs">
              <div className="min-w-0">
                <div className="text-[11px] text-neutral-400 font-semibold">Khuôn mẫu đang áp dụng hiện tại:</div>
                <div className="font-extrabold text-neutral-800 dark:text-neutral-100 truncate mt-0.5">
                  {activeTemplate.fileName}
                </div>
              </div>
              {activeTemplate.isCustom && (
                <button
                  type="button"
                  onClick={handleResetDefaultTemplate}
                  className="px-3 py-1.5 rounded-xl bg-neutral-200/80 hover:bg-neutral-300 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-bold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Về Mẫu Gốc</span>
                </button>
              )}
            </div>

            {/* Step 1: Upload / Drop Custom Template DOCX */}
            <div
              onDragOver={e => {
                e.preventDefault();
                e.stopPropagation();
                setIsTemplateDragging(true);
              }}
              onDragLeave={e => {
                e.preventDefault();
                e.stopPropagation();
                setIsTemplateDragging(false);
              }}
              onDrop={e => {
                e.preventDefault();
                e.stopPropagation();
                setIsTemplateDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) void stageTemplateFile(f);
              }}
            >
              <label
                className={`flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 cursor-pointer transition text-center ${
                  isTemplateDragging
                    ? 'border-[#7d2ae8] bg-purple-500/10'
                    : pendingTemplate
                    ? 'border-emerald-500/60 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-purple-300 dark:border-purple-800/70 hover:border-[#7d2ae8] bg-purple-50/30 dark:bg-purple-950/15'
                }`}
              >
                <input
                  type="file"
                  accept=".docx"
                  onChange={handleSelectTemplateInput}
                  disabled={isInspectingTemplate}
                  className="hidden"
                />
                <div className="w-11 h-11 rounded-2xl bg-white dark:bg-neutral-800 text-[#7d2ae8] flex items-center justify-center shadow-sm border border-purple-100 dark:border-neutral-700 mb-2">
                  <FileUp className="w-5 h-5" />
                </div>
                <span className="text-xs sm:text-sm font-extrabold text-neutral-800 dark:text-neutral-100">
                  {isInspectingTemplate
                    ? 'Đang phân tích cấu trúc file mẫu...'
                    : pendingTemplate
                    ? `Đã chọn: ${pendingTemplate.fileName} (Nhấn để chọn file khác)`
                    : 'Bước 1: Nhấn chọn hoặc kéo thả File Mẫu Format (.docx) vào đây'}
                </span>
                <span className="text-[11px] text-neutral-400 mt-1 max-w-md">
                  Hỗ trợ mọi mẫu đề có &ldquo;Nội dung đề&rdquo; / &ldquo;-----Hết-----&rdquo;, có câu hỏi mẫu, có bảng Phiếu trả lời A-B-C-D hoặc thẻ <code className="font-mono">{'{{QUESTIONS}}'}</code>.
                </span>
              </label>
            </div>

            {/* Step 2: Inspection Result Preview before Confirm */}
            {pendingTemplate && (
              <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-800/70 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 font-black text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Kiểm tra cấu trúc File Mẫu hợp lệ 100%!</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-neutral-700 dark:text-neutral-300">
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-neutral-900/70 border border-emerald-200/70 dark:border-emerald-900/50">
                    <span className="text-neutral-400 block">Font chữ &amp; Cỡ chữ nhận diện:</span>
                    <strong>
                      {pendingTemplate.profile.detectedFontName} • {pendingTemplate.profile.detectedFontSizeHalfPt / 2}pt
                    </strong>
                  </div>
                  <div className="p-2 rounded-xl bg-white/80 dark:bg-neutral-900/70 border border-emerald-200/70 dark:border-emerald-900/50">
                    <span className="text-neutral-400 block">Bảng Phiếu Trả Lời:</span>
                    <strong>
                      {pendingTemplate.profile.hasAnswerSheetTable
                        ? `Có (${pendingTemplate.profile.answerSheetCapacity} câu - Tự động đánh X)`
                        : 'Không có bảng (Xuất danh sách câu hỏi)'}
                    </strong>
                  </div>
                  <div className="sm:col-span-2 p-2 rounded-xl bg-white/80 dark:bg-neutral-900/70 border border-emerald-200/70 dark:border-emerald-900/50">
                    <span className="text-neutral-400 block">Vị trí chuẩn hóa câu hỏi:</span>
                    <strong>{pendingTemplate.profile.questionZoneLabel}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Action Buttons (Hủy / Xác Nhận) */}
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2 border-t border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => {
                  setPendingTemplate(null);
                  setIsTemplateModalOpen(false);
                }}
                className="canva-btn-secondary px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                Hủy Bỏ
              </button>

              <button
                type="button"
                disabled={!pendingTemplate || isInspectingTemplate}
                onClick={() => void handleConfirmPendingTemplate()}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#7d2ae8] to-[#00c4cc] text-white text-xs font-black shadow-md transition canva-tap flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Bước 2: Xác Nhận Áp Dụng File Mẫu</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
