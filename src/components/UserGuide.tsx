'use client';

import React from 'react';
import {
  FileText,
  CheckCircle,
  BookOpen,
  Download,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { SpotlightCard } from '@/components/SpotlightCard';

export function UserGuide() {
  return (
    <div className="space-y-6 sm:space-y-8 max-w-4xl mx-auto py-2">
      {/* Header */}
      <div className="text-center space-y-3 pt-1 sm:pt-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100 text-[#7d2ae8] dark:bg-purple-950/60 dark:text-purple-300 text-xs font-bold border border-purple-200 dark:border-purple-800/70">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Tài Liệu &amp; Hướng Dẫn Soạn Đề</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-neutral-900 dark:text-neutral-100">
          Quy Chuẩn Soạn Đề AzTool
        </h2>

        <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 font-normal max-w-lg mx-auto leading-relaxed">
          Chuẩn hóa 1 nút bấm, tạo mã đề cân bằng 25% và rà soát lỗi đề thi trắc nghiệm tự động trên nền tảng AzTool.
        </p>

        <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
          <a
            href="/template/MAU_DE_THI_tracnghiem.docx"
            download="MAU_DE_THI_tracnghiem.docx"
            className="spell-shimmer-btn spell-spring canva-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-extrabold shadow-md"
          >
            <Download className="w-4 h-4" />
            <span>Tải File Mẫu Word Chuẩn (.DOCX)</span>
          </a>
        </div>
      </div>

      {/* 3 Steps Bento */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
        <SpotlightCard className="canva-card p-5 space-y-2.5 border border-neutral-200/90 dark:border-neutral-800">
          <div className="relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br from-[#00c4cc] to-[#7d2ae8] text-white font-black flex items-center justify-center text-xs shadow-xs">
            1
          </div>
          <h3 className="relative z-10 font-black text-sm text-neutral-900 dark:text-white">
            Bóc Tách XML Chính Xác
          </h3>
          <p className="relative z-10 text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Tự động đọc từng run trong file Word để nhận diện đáp án đúng bằng <strong>In đậm</strong>, <strong>Gạch chân</strong>, <strong>Tô đỏ</strong>, dấu <code>*</code> hoặc <strong>Bảng X</strong>.
          </p>
        </SpotlightCard>

        <SpotlightCard className="canva-card p-5 space-y-2.5 border border-neutral-200/90 dark:border-neutral-800">
          <div className="relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br from-[#10b981] to-[#00c4cc] text-white font-black flex items-center justify-center text-xs shadow-xs">
            2
          </div>
          <h3 className="relative z-10 font-black text-sm text-neutral-900 dark:text-white">
            Vào Khuôn Chuẩn 100%
          </h3>
          <p className="relative z-10 text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Giữ nguyên đầu đề gốc, font Times New Roman, đánh dấu <strong>X đỏ</strong> vào Phiếu trả lời 60 câu cho Bản GV và xóa sạch bảng ký duyệt trên Bản SV.
          </p>
        </SpotlightCard>

        <SpotlightCard className="canva-card p-5 space-y-2.5 border border-neutral-200/90 dark:border-neutral-800">
          <div className="relative z-10 w-8 h-8 rounded-xl bg-gradient-to-br from-[#ff66c4] to-[#7d2ae8] text-white font-black flex items-center justify-center text-xs shadow-xs">
            3
          </div>
          <h3 className="relative z-10 font-black text-sm text-neutral-900 dark:text-white">
            Trộn &amp; Soát Lỗi AI
          </h3>
          <p className="relative z-10 text-neutral-500 dark:text-neutral-400 leading-relaxed">
            Hoán vị câu hỏi và phương án cân bằng ~25% A-B-C-D. AI quét lỗi chính tả, thiếu đáp án, trùng phương án và gợi ý sửa 1 chạm.
          </p>
        </SpotlightCard>
      </div>

      {/* Formatting Card */}
      <div className="canva-card p-5 sm:p-6 space-y-4 shadow-xs text-xs border border-neutral-200/90 dark:border-neutral-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#7d2ae8]" />
            <span>Mẫu Soạn Đề Chuẩn Dành Cho Giảng Viên</span>
          </h3>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-[10px] font-bold">
            <ShieldCheck className="w-3 h-3" />
            <span>Hỗ trợ 100% file .DOCX</span>
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-900/90 font-mono text-[11px] space-y-1.5 border border-neutral-200 dark:border-neutral-800">
          <div className="font-bold text-neutral-900 dark:text-white">
            Câu 1: Đâu là ngôn ngữ lập trình phổ biến nhất cho web frontend?
          </div>
          <div className="text-[#7d2ae8] dark:text-[#00c4cc] font-bold underline">
            A. JavaScript (IN ĐẬM hoặc GẠCH CHÂN hoặc TÔ ĐỎ hoặc thêm *A.)
          </div>
          <div className="text-neutral-600 dark:text-neutral-400">B. C++</div>
          <div className="text-neutral-600 dark:text-neutral-400">C. Python</div>
          <div className="text-neutral-600 dark:text-neutral-400">D. Rust</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-neutral-600 dark:text-neutral-300">
          <div className="flex items-start gap-2 p-3 rounded-xl bg-neutral-50/70 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800/80">
            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Bắt đầu câu hỏi:</strong> Dùng <code>Câu 1:</code>, <code>Câu 1.</code> hoặc <code>1.</code> ở đầu dòng.
            </span>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-neutral-50/70 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800/80">
            <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>
              <strong>Bắt đầu phương án:</strong> Dùng <code>A.</code>, <code>B.</code>, <code>C.</code>, <code>D.</code> (mỗi dòng 1 ý hoặc xếp ngang đều được).
            </span>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-neutral-50/70 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800/80">
            <Sparkles className="w-4 h-4 text-[#7d2ae8] shrink-0 mt-0.5" />
            <span>
              <strong>Đánh dấu đáp án đúng:</strong> Chỉ cần <strong>In đậm</strong>, <strong>Gạch chân</strong>, <strong>Tô màu đỏ/Highlight</strong> hoặc thêm dấu <code>*</code>.
            </span>
          </div>
          <div className="flex items-start gap-2 p-3 rounded-xl bg-neutral-50/70 dark:bg-neutral-900/60 border border-neutral-200/70 dark:border-neutral-800/80">
            <Sparkles className="w-4 h-4 text-[#00c4cc] shrink-0 mt-0.5" />
            <span>
              <strong>Bảng đáp án cuối đề:</strong> Hỗ trợ bảng <code>Câu | A | B | C | D</code> đánh dấu <code>X</code> hoặc mục <code>BẢNG ĐÁP ÁN: 1-A, 2-B...</code>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
