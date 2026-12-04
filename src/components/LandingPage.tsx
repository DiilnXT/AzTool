'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/components/ToastProvider';
import { DeQLogo } from '@/components/DeQLogo';
import { SpotlightCard } from '@/components/SpotlightCard';
import {
  ArrowRight,
  Sun,
  Moon,
  ShieldCheck,
  Zap,
  Mail,
  User,
  Lock,
  X,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Award,
  ArrowUpRight,
  Check,
  Star,
  LogOut,
  Shuffle,
  GraduationCap,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface LandingPageProps {
  onEnterWorkspace: (targetTab?: string) => void;
}

export function LandingPage({ onEnterWorkspace }: LandingPageProps) {
  const {
    user,
    theme,
    toggleTheme,
    loginWithGoogle,
    loginWithRealGoogleOAuth,
    logout,
  } = useAuth();
  const toast = useToast();

  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isModalOAuthLoading, setIsModalOAuthLoading] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [activeInteractiveDemo, setActiveInteractiveDemo] = useState<
    'standardize' | 'mix' | 'audit'
  >('standardize');

  useEffect(() => {
    if (!showEmailModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowEmailModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showEmailModal]);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    try {
      const ok = await loginWithRealGoogleOAuth();
      if (ok) {
        toast.success(
          'Đăng nhập thành công!',
          'Chào mừng bạn đến với không gian làm việc thông minh AzTool Studio.'
        );
        confetti({ particleCount: 55, spread: 65 });
        onEnterWorkspace();
      } else {
        setShowEmailModal(true);
      }
    } catch {
      setShowEmailModal(true);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleModalGoogleOAuth = async () => {
    setIsModalOAuthLoading(true);
    try {
      const ok = await loginWithRealGoogleOAuth();
      if (ok) {
        toast.success(
          'Đăng nhập Google thành công!',
          'Chào mừng bạn đến với không gian làm việc thông minh AzTool Studio.'
        );
        confetti({ particleCount: 55, spread: 65 });
        setShowEmailModal(false);
        onEnterWorkspace();
      } else {
        toast.info(
          'Đăng nhập trực tiếp bằng Gmail',
          'Vui lòng nhập trực tiếp địa chỉ Gmail bên dưới để đăng nhập ngay vào hệ thống.'
        );
      }
    } catch {
      toast.info(
        'Đăng nhập trực tiếp bằng Gmail',
        'Vui lòng nhập trực tiếp địa chỉ Gmail bên dưới để đăng nhập ngay mà không cần mở popup.'
      );
    } finally {
      setIsModalOAuthLoading(false);
    }
  };

  const handleQuickFill = (email: string, name: string) => {
    setEmailInput(email);
    setNameInput(name);
  };

  const handleEmailContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    await loginWithGoogle(emailInput.trim(), nameInput.trim() || undefined);
    toast.success(
      'Đăng nhập thành công!',
      `Xin chào ${nameInput.trim() || emailInput.trim()}`
    );
    confetti({ particleCount: 50, spread: 60 });
    setShowEmailModal(false);
    onEnterWorkspace();
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const bentoFeatures = [
    {
      id: 'exam-suite',
      tag: 'BỘ TOOL CỐT LÕI',
      title: 'Tổ Hợp Soạn Đề 3 Bước Chuẩn Sư Phạm',
      desc: 'AI Thẩm định rà soát lỗi câu hỏi • Chuẩn hóa 1 chạm nhận diện gạch chân, in đậm • Trộn mã đề phân bổ đều 25% A-B-C-D.',
      targetTab: 'exam-tools',
      colSpan: 'md:col-span-2',
      bullets: [
        'Giữ nguyên 100% công thức Toán MathType, phương trình Hóa & hình ảnh',
        'Cân bằng tỷ lệ đáp án 25% chống học sinh đánh lụi 1 phương án',
        'Tự động xuất trọn bộ đề Sinh viên, đề Giảng viên & Bảng đáp án tổng hợp',
      ],
    },
    {
      id: 'thesis-auditor',
      tag: 'CÔNG NGHỆ ĐỘC QUYỀN',
      title: 'Rà Soát Đề Án & Giáo Trình',
      desc: 'Tự động quét toàn bộ tài liệu Word hàng trăm trang để bóc tách danh mục Từ viết tắt, Bảng biểu & Hình ảnh.',
      targetTab: 'thesis-auditor',
      colSpan: 'md:col-span-1',
      bullets: [
        'Phát hiện lỗi đánh số nhảy cóc (vd: Hình 2.3 nhảy sang 2.5)',
        'Sửa trực tiếp vào file Word không làm xô lệch format',
      ],
    },
    {
      id: 'pdf-studio',
      tag: 'CLIENT-SIDE BẢO MẬT',
      title: 'PDF & Cắt Tách Trang Studio',
      desc: 'Tách trang theo dải (1-5, 8, 12-20), xoay trang ngang dọc, gộp file không cần upload máy chủ ngoài.',
      targetTab: 'pdf-studio',
      colSpan: 'md:col-span-1',
      bullets: [
        'Xử lý siêu tốc ngay trên trình duyệt của bạn',
        'Bảo mật tuyệt đối, không sợ lộ đề thi ra bên ngoài',
      ],
    },
    {
      id: 'cloud-vault',
      tag: 'ĐỒNG BỘ ĐÁM MÂY',
      title: 'Hạn Mức 5 Lượt/Ngày & Quản Trị Giáo Viên',
      desc: 'Hệ thống tự động cấp 5 lượt thực thi mỗi ngày (00h00 - 23h59). Admin có dashboard theo dõi tương tác & cấp VIP không giới hạn.',
      targetTab: 'exam-tools',
      colSpan: 'md:col-span-2',
      bullets: [
        'Đồng bộ tức thì xuyên Serverless & Cloud Database',
        'Phân quyền độc lập 5 module: Soát lỗi, Chuẩn hóa, Trộn đề, Đề án, PDF',
      ],
    },
  ];

  const testimonials = [
    {
      name: 'Thầy Hoàng Minh Tuấn',
      role: 'Tổ trưởng Toán - Trường THPT Chuyên',
      comment:
        'Điều tuyệt vời nhất của AzTool là không làm hỏng bất kỳ công thức MathType nào. Đề thi 50 câu chỉ cần 2 giây là chuẩn hóa và trộn 8 mã đề cân bằng hoàn hảo.',
      stars: 5,
    },
    {
      name: 'TS. Nguyễn Thảo Vy',
      role: 'Giảng viên Khoa Kinh tế - ĐH Cửu Long',
      comment:
        'Tính năng rà soát đề án và danh mục từ viết tắt đã cứu tôi hàng chục giờ đọc soát giáo trình 200 trang. Bóc tách cực chuẩn và chỉnh thẳng vào file Word.',
      stars: 5,
    },
    {
      name: 'Cô Lê Quỳnh Anh',
      role: 'Giáo viên Tiếng Anh - THPT Nguyễn Huệ',
      comment:
        'Tôi có thể làm việc mọi lúc, kể cả mở trên điện thoại để kiểm tra đề và tải bản Word chuẩn về in. Giao diện cực kỳ đẹp, nhẹ và dễ sử dụng.',
      stars: 5,
    },
  ];

  const faqs = [
    {
      q: 'AzTool có làm mất công thức Toán MathType, hình vẽ hay bảng biểu gốc không?',
      a: 'Tuyệt đối không! AzTool được lập trình bóc tách từng phần tử XML trong tệp Word (.docx) ở tầng cấu trúc gốc. Mọi công thức MathType, ký hiệu toán học, hình ảnh, bảng biểu và căn lề đoạn văn đều được bảo lưu 100% nguyên vẹn.',
    },
    {
      q: 'Mỗi ngày tôi được sử dụng miễn phí bao nhiêu lượt?',
      a: 'Mỗi tài khoản Google khi đăng nhập được cấp 5 lượt sử dụng miễn phí mỗi ngày (tính từ 00h00 đến 23h59). Chuẩn hóa 1 đề thi tính 1 lượt, trộn đề tính 1 lượt. Sau khi chuẩn hóa, việc tải lại file Word nhiều lần của chính đề đó hoàn toàn không bị trừ thêm lượt. Giáo viên cần dùng không giới hạn có thể liên hệ Quản trị viên để cấp VIP Unlimited.',
    },
    {
      q: 'Dữ liệu và đề thi của tôi có bị lưu lại hoặc lộ ra ngoài không?',
      a: 'Toàn bộ quy trình xử lý chuẩn hóa, bóc tách và tạo mã đề được thực thi trực tiếp trên trình duyệt của máy bạn (Client-Side). AzTool cam kết bảo mật tuyệt đối, không chia sẻ hay sử dụng đề thi của bạn vào bất kỳ mục đích nào.',
    },
    {
      q: 'Tôi có thể dùng AzTool trên điện thoại thông minh (iPhone/Android) không?',
      a: 'Có, giao diện AzTool được tối ưu hóa responsive hoàn hảo trên mọi thiết bị. Thậm chí các file tải về trên điện thoại đều được đóng gói chuẩn định dạng .docx để bạn có thể mở và chỉnh sửa trực tiếp trên app Word hoặc WPS Office trên điện thoại.',
    },
  ];

  const demoMeta = {
    standardize: {
      heading: 'Mô Phỏng Trực Quan Quy Trình Chuẩn Hóa',
      targetTab: 'standardize',
      ctaLabel: 'Thử Chuẩn Hóa Ngay Với File Của Bạn',
    },
    mix: {
      heading: 'Mô Phỏng Trộn Mã Đề Cân Bằng 25% A-B-C-D',
      targetTab: 'mix',
      ctaLabel: 'Trộn Mã Đề Ngay Bây Giờ',
    },
    audit: {
      heading: 'Mô Phỏng Rà Soát Đề Án, Luận Văn & Giáo Trình',
      targetTab: 'thesis-auditor',
      ctaLabel: 'Quét Đề Án Word Miễn Phí Ngay',
    },
  }[activeInteractiveDemo];

  return (
    <div className="min-h-screen bg-[#f7f8fc] dark:bg-[#0b0d15] text-neutral-900 dark:text-[#f2f4f8] flex flex-col font-sans selection:bg-[#7d2ae8] selection:text-white w-full max-w-full overflow-x-hidden transition-colors duration-300">
      {/* Dynamic Background Mesh Grid & Glows */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] sm:w-[1000px] h-[350px] sm:h-[550px] bg-gradient-to-b from-[#7d2ae8]/12 dark:from-[#7d2ae8]/20 via-[#00c4cc]/10 dark:via-[#00c4cc]/15 to-transparent blur-[80px] sm:blur-[120px]" />
        <div className="absolute bottom-1/4 right-0 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-[#ff66c4]/8 dark:bg-[#ff66c4]/10 blur-[80px] sm:blur-[130px]" />
        <div className="absolute top-1/3 left-0 w-[300px] sm:w-[500px] h-[300px] sm:h-[500px] bg-[#00c4cc]/8 dark:bg-[#00c4cc]/10 blur-[80px] sm:blur-[130px]" />
        <div
          className="absolute inset-0 opacity-[0.04] dark:opacity-[0.06]"
          style={{
            backgroundImage:
              theme === 'dark'
                ? 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)'
                : 'radial-gradient(circle at 1px 1px, #0e1318 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Floating Top Navigation Header */}
      <header className="sticky top-0 z-50 w-full bg-white/85 dark:bg-[#0b0d15]/85 backdrop-blur-xl border-b border-neutral-200/80 dark:border-white/10 transition-colors">
        <div className="max-w-7xl mx-auto px-3 sm:px-8 h-15 sm:h-18 flex items-center justify-between gap-2 sm:gap-4">
          <button
            type="button"
            className="cursor-pointer shrink-0 text-left"
            onClick={() => scrollToSection('hero')}
            aria-label="Lên đầu trang AzTool"
          >
            <DeQLogo size="sm" showSubtitle />
          </button>

          {/* Quick Nav Links */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-bold text-neutral-600 dark:text-neutral-300">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
            >
              Tính Năng Đỉnh Cao
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('demo')}
              className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
            >
              Trải Nghiệm Live
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('testimonials')}
              className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
            >
              Đánh Giá Thầy Cô
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
            >
              Hỏi Đáp (FAQ)
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 sm:p-2.5 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100/80 dark:bg-white/5 text-neutral-700 dark:text-neutral-300 hover:border-[#7d2ae8] transition canva-tap cursor-pointer"
              title={theme === 'dark' ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
              aria-label="Đổi giao diện Sáng / Tối"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600" />
              )}
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => onEnterWorkspace()}
                  className="canva-btn-primary px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 sm:gap-2 shadow-lg canva-tap cursor-pointer"
                >
                  <span>Mở Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    toast.info(
                      'Đã đăng xuất tài khoản',
                      'Bạn có thể đăng nhập lại bằng tài khoản Google khác.'
                    );
                  }}
                  title="Đăng xuất tài khoản"
                  aria-label="Đăng xuất tài khoản"
                  className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-2.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-xs font-bold transition canva-tap cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmailModal(true)}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-neutral-600 dark:text-neutral-300 hover:text-[#7d2ae8] dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-white/5 transition canva-tap cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 text-[#00c4cc]" />
                  <span>Email</span>
                </button>

                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isLoggingIn}
                  className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 shadow-md hover:opacity-95 text-xs font-black transition canva-tap cursor-pointer"
                >
                  {isLoggingIn ? (
                    <DeQLogo size="xs" showSubtitle={false} isLoadingMode />
                  ) : (
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                      />
                    </svg>
                  )}
                  <span className="hidden xs:inline sm:inline">Đăng Nhập</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        id="hero"
        className="relative z-10 pt-10 sm:pt-20 pb-12 sm:pb-24 px-3.5 sm:px-8 max-w-6xl mx-auto text-center space-y-5 sm:space-y-7 w-full overflow-hidden"
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-white/[0.06] border border-neutral-200 dark:border-white/15 backdrop-blur-md text-[10px] sm:text-xs font-bold text-neutral-700 dark:text-neutral-200 shadow-xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00c4cc] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00c4cc]" />
          </span>
          <span>AzTool Studio 2026 • Trợ Lý Soạn Đề &amp; Đề Án Word</span>
        </div>

        <div className="pt-1">
          <DeQLogo size="lg" showSubtitle={false} />
        </div>

        <h1 className="text-2xl sm:text-5xl lg:text-7xl font-black tracking-tight leading-tight sm:leading-[1.08] max-w-5xl mx-auto text-neutral-900 dark:text-transparent dark:bg-clip-text dark:bg-gradient-to-b dark:from-white dark:via-neutral-100 dark:to-neutral-400">
          Tự Động Hóa Đề Thi &amp; Soát Đề Án Word Chuẩn Xác 100%
        </h1>

        <p className="text-xs sm:text-base md:text-lg text-neutral-600 dark:text-neutral-400 max-w-2xl mx-auto leading-relaxed">
          Soát lỗi đề bằng AI, chuẩn hóa đáp án bôi đậm/gạch chân 1 chạm, trộn đề cân bằng 25% A-B-C-D và rà soát giáo trình hàng trăm trang chỉ trong vài giây.
        </p>

        {/* Hero Actions */}
        <div className="pt-2 sm:pt-3 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto w-full">
          {!user ? (
            <>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoggingIn}
                className="spell-shimmer-btn spell-spring w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl bg-white text-neutral-950 border border-neutral-200 dark:border-transparent font-black text-xs sm:text-sm shadow-lg dark:shadow-[0_0_30px_rgba(255,255,255,0.22)] flex items-center justify-center gap-2.5 sm:gap-3 cursor-pointer"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
                <span>Đăng Nhập Với Google</span>
              </button>

              <button
                type="button"
                onClick={() => onEnterWorkspace('exam-tools')}
                className="spell-shimmer-btn spell-spring w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#7d2ae8] to-[#00c4cc] text-white font-black text-xs sm:text-sm shadow-[0_10px_30px_rgba(125,42,232,0.32)] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Vào Làm Việc Ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onEnterWorkspace()}
              className="spell-shimmer-btn spell-spring w-full sm:w-auto px-7 sm:px-9 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#7d2ae8] to-[#00c4cc] text-white font-black text-xs sm:text-sm shadow-[0_10px_35px_rgba(125,42,232,0.35)] flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <span>Mở Không Gian Làm Việc AzTool</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Trust Badges */}
        <div className="pt-3 sm:pt-5 flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-10 text-[11px] sm:text-xs font-semibold text-neutral-600 dark:text-neutral-400">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#00c4cc]" />
            <span>Xử lý 50 câu chỉ trong 1.2 giây</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            <span>Giữ nguyên 100% MathType &amp; Hình ảnh</span>
          </div>
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#ff66c4]" />
            <span>Miễn phí 5 lượt mỗi ngày (00h00 - 23h59)</span>
          </div>
        </div>
      </section>

      {/* Interactive Live Demo Teaser Section (3 REAL Switchable Previews!) */}
      <section
        id="demo"
        className="relative z-10 max-w-5xl mx-auto px-3.5 sm:px-8 pb-14 sm:pb-20 w-full overflow-hidden"
      >
        <div className="rounded-2xl sm:rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#121524]/90 backdrop-blur-xl p-4 sm:p-8 shadow-xl dark:shadow-2xl space-y-4 sm:space-y-6 overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 border-b border-neutral-200/80 dark:border-white/10 pb-4 sm:pb-5">
            <div>
              <span className="text-[10px] font-black tracking-wider uppercase text-[#7d2ae8] dark:text-[#00c4cc]">
                TRẢI NGHIỆM TRỰC QUAN
              </span>
              <h2 className="text-lg sm:text-2xl font-black text-neutral-900 dark:text-white">
                {demoMeta.heading}
              </h2>
            </div>

            {/* Interactive Toggle Pill */}
            <div className="w-full sm:w-auto flex items-center gap-1 p-1 rounded-xl sm:rounded-2xl bg-neutral-100 dark:bg-white/5 border border-neutral-200/80 dark:border-white/10 text-[11px] sm:text-xs font-bold overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setActiveInteractiveDemo('standardize')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl transition shrink-0 cursor-pointer ${
                  activeInteractiveDemo === 'standardize'
                    ? 'bg-[#7d2ae8] text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                1. Chuẩn Hóa Word
              </button>
              <button
                type="button"
                onClick={() => setActiveInteractiveDemo('mix')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl transition shrink-0 cursor-pointer ${
                  activeInteractiveDemo === 'mix'
                    ? 'bg-[#7d2ae8] text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                2. Trộn Đề 25%
              </button>
              <button
                type="button"
                onClick={() => setActiveInteractiveDemo('audit')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg sm:rounded-xl transition shrink-0 cursor-pointer ${
                  activeInteractiveDemo === 'audit'
                    ? 'bg-[#7d2ae8] text-white shadow-sm'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                3. Đề Án &amp; Giáo Trình
              </button>
            </div>
          </div>

          {/* Interactive Screen Preview — switches dynamically per tab */}
          <div
            key={activeInteractiveDemo}
            className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 text-xs font-mono tab-enter"
          >
            {activeInteractiveDemo === 'standardize' && (
              <>
                <div className="p-4 rounded-xl sm:rounded-2xl bg-neutral-50 dark:bg-black/40 border border-neutral-200/80 dark:border-white/10 space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between font-sans">
                    <span className="font-bold text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5 text-[11px] sm:text-xs">
                      <FileText className="w-3.5 h-3.5 text-amber-500" />
                      Đề Gốc Của Giáo Viên (Trước khi xử lý)
                    </span>
                    <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 font-bold">
                      Thủ công
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 space-y-1.5 sm:space-y-2 text-neutral-700 dark:text-neutral-300">
                    <div className="text-neutral-400">{'// Câu hỏi chưa đồng nhất format:'}</div>
                    <div className="font-sans text-neutral-900 dark:text-white">
                      <strong>Câu 1:</strong> Cho hàm số y = f(x)... Giá trị cực đại là?
                    </div>
                    <div className="space-y-1 pl-3 font-sans">
                      <div>A. 2</div>
                      <div className="font-bold underline text-amber-600 dark:text-amber-300">
                        B. 5 (Giáo viên gạch chân / bôi đậm)
                      </div>
                      <div>C. -1</div>
                      <div>D. 0</div>
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-neutral-500 pt-1 font-sans">
                      ⚠️ Chưa có bảng đáp án X đỏ, chưa xóa bảng ký duyệt bản in SV.
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl sm:rounded-2xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-500/30 space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between font-sans">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 text-[11px] sm:text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      AzTool Chuẩn Hóa Sau 1 Giây
                    </span>
                    <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 font-bold">
                      Chuẩn 100%
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-neutral-900/80 border border-purple-200/80 dark:border-purple-900/40 space-y-2 text-neutral-700 dark:text-neutral-300">
                    <div className="text-[#7d2ae8] dark:text-[#00c4cc]">
                      {'// Tự động đóng gói bản in & Bảng X đỏ:'}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 text-center font-sans font-bold">
                      <div className="p-1.5 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                        1. <span className="text-rose-600 dark:text-rose-400">B</span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                        2. <span className="text-rose-600 dark:text-rose-400">A</span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                        3. <span className="text-rose-600 dark:text-rose-400">D</span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                        4. <span className="text-rose-600 dark:text-rose-400">C</span>
                      </div>
                    </div>
                    <div className="space-y-1 text-[10px] sm:text-[11px] font-sans pt-1">
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <Check className="w-3.5 h-3.5 shrink-0" /> Bản Giảng viên: Bảng đáp án đánh X đỏ chính xác 100%
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <Check className="w-3.5 h-3.5 shrink-0" /> Bản Sinh viên: Đề sạch, bỏ dòng ký duyệt cuối trang
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <Check className="w-3.5 h-3.5 shrink-0" /> Gắn sẵn tên file gốc vào đầu file tải về
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeInteractiveDemo === 'mix' && (
              <>
                <div className="p-4 rounded-xl sm:rounded-2xl bg-neutral-50 dark:bg-black/40 border border-neutral-200/80 dark:border-white/10 space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between font-sans">
                    <span className="font-bold text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5 text-[11px] sm:text-xs">
                      <Shuffle className="w-3.5 h-3.5 text-amber-500" />
                      Đề Gốc Chưa Cân Bằng (Lệch Phương Án)
                    </span>
                    <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/20 font-bold">
                      Dễ đoán mò
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 space-y-2 text-neutral-700 dark:text-neutral-300 font-sans">
                    <div className="text-[11px] text-neutral-500">Tỷ lệ đáp án ở file gốc (40 câu):</div>
                    <div className="grid grid-cols-4 gap-1.5 text-center font-bold">
                      <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60">
                        <div className="text-[10px] text-neutral-500">A</div>
                        <div className="text-rose-600 dark:text-rose-400">45%</div>
                      </div>
                      <div className="p-2 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                        <div className="text-[10px] text-neutral-500">B</div>
                        <div>15%</div>
                      </div>
                      <div className="p-2 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                        <div className="text-[10px] text-neutral-500">C</div>
                        <div>30%</div>
                      </div>
                      <div className="p-2 rounded-lg bg-neutral-100 dark:bg-white/5 border border-neutral-200 dark:border-white/10">
                        <div className="text-[10px] text-neutral-500">D</div>
                        <div>10%</div>
                      </div>
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-neutral-500">
                      ⚠️ Học sinh chỉ cần chọn toàn A đã đạt gần nửa số điểm!
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl sm:rounded-2xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-500/30 space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between font-sans">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 text-[11px] sm:text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      Trộn 4 Mã Đề (101 – 104) Cân Bằng 25%
                    </span>
                    <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 font-bold">
                      25% × 4
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-neutral-900/80 border border-purple-200/80 dark:border-purple-900/40 space-y-2 text-neutral-700 dark:text-neutral-300 font-sans">
                    <div className="grid grid-cols-4 gap-1.5 text-center font-bold">
                      {(['A', 'B', 'C', 'D'] as const).map(opt => (
                        <div
                          key={opt}
                          className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60"
                        >
                          <div className="text-[10px] text-neutral-500">{opt}</div>
                          <div className="text-emerald-600 dark:text-emerald-400">25.0%</div>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1 text-[10px] sm:text-[11px] pt-1">
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <Check className="w-3.5 h-3.5 shrink-0" /> Tải gộp 1 file Word mở ngay trên điện thoại
                      </div>
                      <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                        <Check className="w-3.5 h-3.5 shrink-0" /> Hoặc tải gói .ZIP gồm đủ đề SV, đề GV &amp; bảng đáp án
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeInteractiveDemo === 'audit' && (
              <>
                <div className="p-4 rounded-xl sm:rounded-2xl bg-neutral-50 dark:bg-black/40 border border-neutral-200/80 dark:border-white/10 space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between font-sans">
                    <span className="font-bold text-neutral-600 dark:text-neutral-400 flex items-center gap-1.5 text-[11px] sm:text-xs">
                      <GraduationCap className="w-3.5 h-3.5 text-amber-500" />
                      Đề Án / Giáo Trình 180 Trang
                    </span>
                    <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-500/20 font-bold">
                      Phát hiện 14 lỗi
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-neutral-900/80 border border-neutral-200 dark:border-neutral-800 space-y-1.5 text-neutral-700 dark:text-neutral-300 font-sans text-[11px]">
                    <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300">
                      ❌ Nhảy số hình ảnh: <strong>Hình 2.3 → Hình 2.5</strong> (thiếu Hình 2.4)
                    </div>
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300">
                      ⚠️ Từ viết tắt <strong>CNTT, AI, LMS</strong> chưa có trong Danh mục viết tắt
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl sm:rounded-2xl bg-purple-50/70 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-500/30 space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between font-sans">
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 text-[11px] sm:text-xs">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      Tự Động Bóc Tách &amp; Chèn 3 Danh Mục Chuẩn
                    </span>
                    <span className="text-[9px] sm:text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/20 font-bold">
                      Sửa thẳng .docx
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white dark:bg-neutral-900/80 border border-purple-200/80 dark:border-purple-900/40 space-y-1.5 text-[11px] font-sans">
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                      <Check className="w-3.5 h-3.5 shrink-0" /> Tự động lập Danh mục Từ viết tắt theo thứ tự A–Z
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                      <Check className="w-3.5 h-3.5 shrink-0" /> Tự động cập nhật Danh mục Bảng biểu &amp; Hình ảnh
                    </div>
                    <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                      <Check className="w-3.5 h-3.5 shrink-0" /> Sửa lỗi trực tiếp vào XML file Word không lệch trang
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={() => onEnterWorkspace(demoMeta.targetTab)}
              className="w-full sm:w-auto spell-shimmer-btn spell-spring canva-btn-primary px-6 sm:px-7 py-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <span>{demoMeta.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Bento Grid Features Section */}
      <section
        id="features"
        className="relative z-10 max-w-6xl mx-auto px-3.5 sm:px-8 pb-16 sm:pb-24 space-y-6 sm:space-y-8 w-full overflow-hidden"
      >
        <div className="text-center max-w-2xl mx-auto space-y-1.5 sm:space-y-2">
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#7d2ae8] dark:text-[#00c4cc]">
            HỆ THỐNG CÔNG CỤ SỐ ĐA NĂNG
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-neutral-900 dark:text-white">
            Bộ Giải Pháp Toàn Diện Cho Nhà Giáo &amp; Khảo Thí
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400">
            Mọi tính năng đều được tối ưu hóa cho trải nghiệm mượt mà, chính xác đến từng ký tự
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {bentoFeatures.map(f => (
            <SpotlightCard
              key={f.id}
              role="button"
              tabIndex={0}
              onClick={() => onEnterWorkspace(f.targetTab)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onEnterWorkspace(f.targetTab);
                }
              }}
              className={`${f.colSpan} spell-spring p-5 sm:p-7 rounded-2xl sm:rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#121524]/80 backdrop-blur-md hover:border-[#7d2ae8]/80 dark:hover:border-[#00c4cc]/70 shadow-sm hover:shadow-xl cursor-pointer group flex flex-col justify-between space-y-4 sm:space-y-5`}
            >
              <div className="relative z-10 space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] sm:text-[10px] font-black px-2.5 py-1 rounded-full bg-purple-50 dark:bg-white/5 border border-purple-200/80 dark:border-white/10 text-[#7d2ae8] dark:text-[#00c4cc]">
                    {f.tag}
                  </span>
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-neutral-100 dark:bg-white/5 flex items-center justify-center group-hover:bg-[#7d2ae8] text-neutral-700 dark:text-white group-hover:text-white transition-colors">
                    <ArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </div>
                </div>

                <h3 className="text-lg sm:text-2xl font-black text-neutral-900 dark:text-white group-hover:text-[#7d2ae8] dark:group-hover:text-[#00c4cc] transition-colors">
                  {f.title}
                </h3>

                <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {f.desc}
                </p>

                <div className="space-y-1.5 sm:space-y-2 pt-2 border-t border-neutral-200/80 dark:border-white/10">
                  {f.bullets.map((b, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 text-[11px] sm:text-xs text-neutral-700 dark:text-neutral-300"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00c4cc] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 pt-2 flex items-center gap-2 text-xs font-bold text-[#7d2ae8] dark:text-[#00c4cc] group-hover:translate-x-1 transition-transform">
                <span>Khám phá công cụ này</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* Teacher Testimonials Section */}
      <section
        id="testimonials"
        className="relative z-10 max-w-6xl mx-auto px-3.5 sm:px-8 pb-16 sm:pb-24 space-y-6 sm:space-y-10 w-full overflow-hidden"
      >
        <div className="text-center max-w-xl mx-auto space-y-1.5 sm:space-y-2">
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#ff66c4]">
            ĐÁNH GIÁ TỪ CHUYÊN GIA
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white">
            Được Hàng Ngàn Thầy Cô &amp; Giảng Viên Tin Dùng
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          {testimonials.map((t, idx) => (
            <div
              key={idx}
              className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-neutral-200/90 dark:border-white/10 bg-white/95 dark:bg-[#121524]/60 backdrop-blur-md shadow-xs space-y-3 sm:space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2.5 sm:space-y-3">
                <div className="flex items-center gap-1">
                  {[...Array(t.stars)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed italic">
                  &ldquo;{t.comment}&rdquo;
                </p>
              </div>

              <div className="border-t border-neutral-200/80 dark:border-white/10 pt-2.5 sm:pt-3">
                <div className="font-bold text-xs text-neutral-900 dark:text-white">{t.name}</div>
                <div className="text-[10px] sm:text-[11px] text-neutral-500 dark:text-neutral-400">
                  {t.role}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section
        id="faq"
        className="relative z-10 max-w-4xl mx-auto px-3.5 sm:px-8 pb-16 sm:pb-24 space-y-6 sm:space-y-8 w-full overflow-hidden"
      >
        <div className="text-center space-y-1.5 sm:space-y-2">
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#7d2ae8] dark:text-[#00c4cc]">
            CÂU HỎI THƯỜNG GẶP
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-neutral-900 dark:text-white">
            Giải Đáp Mọi Thắc Mắc Về AzTool
          </h2>
        </div>

        <div className="space-y-2.5 sm:space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = expandedFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-xl sm:rounded-2xl border border-neutral-200/90 dark:border-white/10 overflow-hidden bg-white/95 dark:bg-[#121524]/80 backdrop-blur-md shadow-2xs transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setExpandedFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full p-3.5 sm:p-4.5 text-left font-bold text-xs sm:text-sm flex items-center justify-between gap-3 text-neutral-900 dark:text-white hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
                >
                  <span>{item.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#7d2ae8] dark:text-[#00c4cc] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-3.5 sm:px-4.5 pb-3.5 sm:pb-4 text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed border-t border-neutral-200/80 dark:border-white/10 pt-2.5 sm:pt-3 font-normal">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Modern SaaS Footer */}
      <footer className="relative z-10 border-t border-neutral-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0b0d15] py-8 sm:py-12 text-xs text-neutral-500 mt-auto w-full overflow-hidden">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-8 space-y-6 sm:space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 sm:gap-6">
            <button
              type="button"
              className="cursor-pointer text-left"
              onClick={() => scrollToSection('hero')}
              aria-label="Lên đầu trang"
            >
              <DeQLogo size="sm" showSubtitle />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              <button
                type="button"
                onClick={() => onEnterWorkspace('exam-tools')}
                className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
              >
                Soạn &amp; Trộn Đề
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace('thesis-auditor')}
                className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
              >
                Rà Soát Đề Án
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace('pdf-studio')}
                className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
              >
                Cắt Tách PDF
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace('guide')}
                className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors cursor-pointer"
              >
                Quy Chuẩn Soạn Đề
              </button>
            </div>
          </div>

          <div className="border-t border-neutral-200/80 dark:border-white/10 pt-4 sm:pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-neutral-500 dark:text-neutral-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00c4cc]" />
              <span>© 2026 AzTool Studio (AzTool.vercel.app). All rights reserved.</span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <a
                href="mailto:lenhatduy.vietnam@gmail.com"
                className="hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] transition-colors flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Liên hệ Admin: lenhatduy.vietnam@gmail.com</span>
              </a>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
                Server Online
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Premium Login Modal (Google OAuth 1-Tap & Instant Gmail Sign-In) */}
      {showEmailModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Đăng Nhập Tài Khoản AzTool"
          onClick={() => setShowEmailModal(false)}
          className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-4 modal-backdrop-enter"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl sm:rounded-3xl border border-neutral-200 dark:border-white/15 bg-white dark:bg-[#0f121e]/95 backdrop-blur-2xl shadow-2xl p-5 sm:p-7 space-y-4 sm:space-y-5 modal-card-enter"
          >
            {/* Ambient Background Glow Orb */}
            <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-gradient-to-tr from-[#7d2ae8]/25 via-[#00c4cc]/15 to-transparent blur-3xl pointer-events-none" />

            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-neutral-200/80 dark:border-white/10 pb-3.5 relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl canva-gradient-bg text-white flex items-center justify-center shadow-lg shadow-purple-500/25 shrink-0">
                  <Lock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-neutral-900 dark:text-white tracking-tight flex items-center gap-2">
                    <span>Đăng Nhập Tài Khoản</span>
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-[#00c4cc]/15 text-[#008c93] dark:text-[#00c4cc] border border-[#00c4cc]/30">
                      AzTool
                    </span>
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Đăng nhập để vào không gian làm việc &amp; nhận 5 lượt dùng/ngày
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEmailModal(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-neutral-100 dark:hover:bg-white/10 text-neutral-400 hover:text-neutral-700 dark:hover:text-white transition canva-tap shrink-0 cursor-pointer"
                aria-label="Đóng cửa sổ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Primary Action: 1-Tap Google OAuth */}
            <div className="space-y-3 relative z-10">
              <button
                type="button"
                onClick={handleModalGoogleOAuth}
                disabled={isModalOAuthLoading}
                className="w-full py-3 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-95 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-md transition-all active:scale-[0.99] canva-tap border border-neutral-800 dark:border-neutral-200 cursor-pointer"
              >
                {isModalOAuthLoading ? (
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Đang kết nối Google...</span>
                  </div>
                ) : (
                  <>
                    <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.57H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.43l3.99-3.14z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.57l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                      />
                    </svg>
                    <span>Tiếp tục với Tài khoản Google (1-Chạm)</span>
                  </>
                )}
              </button>

              {/* Modern Divider */}
              <div className="flex items-center gap-3 py-1">
                <div className="h-px bg-neutral-200 dark:bg-white/10 flex-1" />
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider text-center">
                  Hoặc đăng nhập nhanh bằng Gmail
                </span>
                <div className="h-px bg-neutral-200 dark:bg-white/10 flex-1" />
              </div>

              {/* Email Form */}
              <form onSubmit={handleEmailContinue} className="space-y-3.5 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-neutral-700 dark:text-neutral-200 block text-[11px] sm:text-xs">
                    Địa chỉ Email Google (Gmail): <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={emailInput}
                      onChange={e => setEmailInput(e.target.value)}
                      placeholder="tenban@gmail.com"
                      className="w-full pl-10 pr-3.5 py-2.5 sm:py-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-neutral-900/90 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-[#00c4cc] focus:ring-2 focus:ring-[#00c4cc]/20 transition text-xs sm:text-sm"
                    />
                  </div>
                </div>

                {/* Quick Auto-fill Pills */}
                <div className="space-y-1.5">
                  <span className="text-[10px] text-neutral-500 dark:text-neutral-400 block font-semibold">
                    Đăng nhập nhanh mẫu:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickFill('lenhatduy.vietnam@gmail.com', 'Admin Lê Nhật Duy')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-500/10 hover:bg-purple-100 dark:hover:bg-purple-500/20 border border-purple-200 dark:border-purple-500/30 text-[#7d2ae8] dark:text-purple-300 text-[11px] font-semibold transition canva-tap cursor-pointer"
                    >
                      <span>👑</span>
                      <span>Admin (Lê Nhật Duy)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFill('giaovien.toan@gmail.com', 'Thầy Nguyễn Văn A')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-500/10 hover:bg-cyan-100 dark:hover:bg-cyan-500/20 border border-cyan-200 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-300 text-[11px] font-semibold transition canva-tap cursor-pointer"
                    >
                      <span>👨‍🏫</span>
                      <span>Giáo viên Demo</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-neutral-700 dark:text-neutral-200 block text-[11px] sm:text-xs">
                    Tên hiển thị (Tùy chọn):
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={nameInput}
                      onChange={e => setNameInput(e.target.value)}
                      placeholder="VD: Thầy Nguyễn Văn A"
                      className="w-full pl-10 pr-3.5 py-2.5 sm:py-3 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-neutral-900/90 text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500 focus:outline-none focus:border-[#7d2ae8] focus:ring-2 focus:ring-[#7d2ae8]/20 transition text-xs sm:text-sm"
                    />
                  </div>
                </div>

                {/* Quota & Sync Notice */}
                <div className="p-3 rounded-xl bg-neutral-50 dark:bg-white/[0.03] border border-neutral-200/80 dark:border-white/10 text-[11px] text-neutral-600 dark:text-neutral-300 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5 leading-relaxed">
                    <p className="font-semibold text-neutral-900 dark:text-white">
                      5 lượt miễn phí mỗi ngày • Tự động kích hoạt
                    </p>
                    <p className="text-neutral-500 dark:text-neutral-400 text-[10px]">
                      Hệ thống tự động đồng bộ phân quyền từ Nhà trường và cập nhật mốc 5 lượt mới vào 00:00 hằng ngày.
                    </p>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowEmailModal(false)}
                    className="px-4 py-2.5 rounded-xl font-semibold bg-neutral-100 dark:bg-white/5 hover:bg-neutral-200 dark:hover:bg-white/10 text-neutral-700 dark:text-neutral-300 transition canva-tap cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="canva-btn-primary px-5 sm:px-6 py-2.5 rounded-xl font-extrabold shadow-lg shadow-purple-500/20 flex items-center gap-2 canva-tap text-white cursor-pointer"
                  >
                    <span>Vào Workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
