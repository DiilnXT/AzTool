'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import { DeQLogo } from '@/components/DeQLogo';
import {
  Crown,
  Settings,
  LogIn,
  LogOut,
  Sun,
  Moon,
  CheckCircle2,
  ShieldCheck,
  Zap,
  AlertTriangle,
  LayoutGrid,
  Search,
} from 'lucide-react';

export type TopWorkspaceTab =
  | 'hub'
  | 'exam-tools'
  | 'thesis-auditor'
  | 'pdf-studio'
  | 'admin'
  | 'guide'
  | 'standardize'
  | 'mix'
  | 'ai-audit';

interface NavbarProps {
  activeTab: TopWorkspaceTab;
  setActiveTab: (tab: TopWorkspaceTab) => void;
  openSettings: () => void;
  onOpenLanding?: () => void;
  onOpenHub?: () => void;
  onOpenCommandPalette?: () => void;
  questionsCount?: number;
  answeredCount?: number;
}

export function Navbar({
  activeTab,
  setActiveTab,
  openSettings,
  onOpenLanding,
  onOpenHub,
  onOpenCommandPalette,
  questionsCount = 0,
  answeredCount = 0,
}: NavbarProps) {
  const {
    user,
    isSuperAdmin,
    isPro,
    theme,
    toggleTheme,
    dailyLimit,
    dailyUsed,
    dailyRemaining,
    isDailyLimitReached,
    openLimitModal,
    loginWithRealGoogleOAuth,
    logout,
  } = useAuth();

  const handleLoginClick = async () => {
    try {
      const ok = await loginWithRealGoogleOAuth();
      if (!ok && onOpenLanding) {
        onOpenLanding();
      }
    } catch {
      if (onOpenLanding) onOpenLanding();
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 dark:bg-[#11131a]/95 backdrop-blur-xl border-b border-neutral-200/80 dark:border-neutral-800/90 shadow-2xs transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-3">
        {/* Left: Brand Logo & Status Pill */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <button
            onClick={() => (onOpenLanding ? onOpenLanding() : setActiveTab('ai-audit'))}
            className="flex items-center gap-2 group canva-tap text-left"
            title="Về trang giới thiệu AzTool"
          >
            <DeQLogo size="sm" showSubtitle />
          </button>

          {questionsCount > 0 && (
            <div className="hidden md:flex items-center gap-1.5 ml-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                Đang nạp: <strong>{questionsCount}</strong> câu ({answeredCount} có đáp án)
              </span>
            </div>
          )}
        </div>

        {/* Right: Quick Controls & User Profile */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Quick Command Palette Trigger (Ctrl+K) */}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/80 text-neutral-600 dark:text-neutral-300 hover:border-[#7d2ae8] hover:text-[#7d2ae8] dark:hover:text-[#00c4cc] text-xs font-bold transition spell-spring cursor-pointer"
              title="Tìm nhanh tính năng (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Tìm nhanh</span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 rounded bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-[9px] font-mono text-neutral-400">
                ⌘K
              </kbd>
            </button>
          )}

          {/* Button: Kho Tính Năng / Hub */}
          {onOpenHub && (
            <button
              onClick={onOpenHub}
              className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl border text-xs font-bold transition spell-spring cursor-pointer ${
                activeTab === 'hub'
                  ? 'border-[#7d2ae8] bg-purple-50 dark:bg-purple-950/60 text-[#7d2ae8] dark:text-purple-300 ring-2 ring-[#7d2ae8]/20'
                  : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 text-neutral-700 dark:text-neutral-200 hover:border-[#7d2ae8]'
              }`}
              title="Danh mục các công cụ & tính năng"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#7d2ae8]" />
              <span className="hidden sm:inline">Kho Tính Năng</span>
            </button>
          )}

          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            aria-label="Đổi giao diện Sáng / Tối"
            title={theme === 'dark' ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
            className="flex items-center gap-1 p-2 sm:px-3 sm:py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 text-neutral-700 dark:text-neutral-200 hover:border-[#7d2ae8] text-xs font-bold transition canva-tap"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden lg:inline text-xs">Sáng</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-600" />
                <span className="hidden lg:inline text-xs">Tối</span>
              </>
            )}
          </button>

          {/* Settings Button */}
          <button
            onClick={openSettings}
            aria-label="Mở tùy chỉnh"
            title={isSuperAdmin ? 'Cấu hình AI & Hệ thống' : 'Tùy chỉnh hiển thị cá nhân'}
            className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-900/70 text-neutral-600 dark:text-neutral-300 hover:text-[#7d2ae8] hover:border-[#7d2ae8] transition canva-tap"
          >
            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* User Account */}
          {user ? (
            <div className="flex items-center gap-1.5 sm:gap-2 pl-1.5 sm:pl-2 border-l border-neutral-200 dark:border-neutral-800">
              {/* Live Daily Quota Pill OR VIP Unlimited Badge */}
              {!isSuperAdmin && isPro ? (
                <button
                  type="button"
                  onClick={() => openLimitModal('Thông tin tài khoản VIP Không Giới Hạn')}
                  title="Tài khoản VIP: Sử dụng không giới hạn lượt mỗi ngày"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-white text-[10px] sm:text-[11px] font-black shadow-sm shadow-amber-500/25 transition spell-spring cursor-pointer"
                >
                  <Crown className="w-3 h-3 shrink-0" />
                  <span>VIP ∞</span>
                </button>
              ) : (
                !isSuperAdmin && (
                  <button
                    type="button"
                    onClick={() => openLimitModal('Kiểm tra hạn mức sử dụng trong ngày')}
                    title="Giới hạn 5 lượt sử dụng miễn phí / ngày (Tính từ 00h00 đến 23h59)"
                    className={`flex items-center gap-1 px-2 py-1.5 sm:px-2.5 sm:py-1.5 rounded-xl border text-[10px] sm:text-[11px] font-black transition canva-tap ${
                      isDailyLimitReached
                        ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-600 dark:text-rose-300 animate-pulse'
                        : dailyRemaining <= 1
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300'
                        : 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800 text-[#7d2ae8] dark:text-purple-300'
                    }`}
                  >
                    {isDailyLimitReached ? (
                      <>
                        <AlertTriangle className="w-3 h-3 text-rose-500 shrink-0" />
                        <span className="sm:hidden">{dailyUsed}/{dailyLimit}</span>
                        <span className="hidden sm:inline">Hết limit: {dailyUsed}/{dailyLimit}</span>
                      </>
                    ) : (
                      <>
                        <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                        <span>
                          <span className="hidden sm:inline">Hôm nay: </span>{dailyUsed}/{dailyLimit}<span className="hidden sm:inline"> lượt</span>
                        </span>
                      </>
                    )}
                  </button>
                )
              )}

              <button
                onClick={() => (isSuperAdmin ? setActiveTab('admin') : openSettings())}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-2xl border transition canva-tap text-left ${
                  isPro && !isSuperAdmin
                    ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300/80 dark:border-amber-700/60 hover:border-amber-400'
                    : 'bg-neutral-100/80 dark:bg-neutral-900 border-neutral-200/80 dark:border-neutral-800 hover:border-[#7d2ae8]/50'
                }`}
              >
                <div className="relative shrink-0">
                  <img
                    src={
                      user.photoURL ||
                      `https://api.dicebear.com/7.x/initials/svg?seed=${user.email}`
                    }
                    alt={user.displayName}
                    className={`w-7 h-7 rounded-xl border object-cover ${
                      isPro && !isSuperAdmin
                        ? 'border-amber-400 ring-2 ring-amber-400/50'
                        : 'border-purple-300 dark:border-purple-700'
                    }`}
                  />
                  {isPro && !isSuperAdmin && (
                    <span
                      title="Tài khoản VIP"
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-xs border border-white dark:border-neutral-900"
                    >
                      <Crown className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
                <div className="hidden sm:block">
                  <div className="text-xs font-black text-neutral-900 dark:text-white leading-tight flex items-center gap-1.5">
                    <span className="max-w-[120px] truncate">{user.displayName}</span>
                    {isPro && !isSuperAdmin && (
                      <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-gradient-to-r from-amber-400 to-orange-500 text-white leading-none">
                        VIP
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] font-bold flex items-center gap-1 mt-0.5">
                    {isSuperAdmin ? (
                      <span className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                        <Crown className="w-2.5 h-2.5" /> ADMIN TỐI THƯỢNG
                      </span>
                    ) : isPro ? (
                      <span className="text-amber-600 dark:text-amber-400 flex items-center gap-0.5">
                        <Crown className="w-2.5 h-2.5" /> TÀI KHOẢN VIP ∞
                      </span>
                    ) : isDailyLimitReached ? (
                      <span className="text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                        <AlertTriangle className="w-2.5 h-2.5" /> Hết lượt (00h-23h59)
                      </span>
                    ) : (
                      <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                        <ShieldCheck className="w-2.5 h-2.5" /> Còn {dailyRemaining}/{dailyLimit} lượt hôm nay
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={logout}
                aria-label="Đăng xuất"
                title="Đăng xuất tài khoản"
                className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-bold transition spell-spring shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden md:inline">Đăng xuất</span>
              </button>
            </div>
          ) : (
            <button
              onClick={handleLoginClick}
              className="canva-btn-primary flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl shadow-xs canva-tap"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng Nhập</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
