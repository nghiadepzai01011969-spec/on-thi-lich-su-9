import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Clock,
  Cpu,
  Flame,
  FolderPlus,
  Globe2,
  Moon,
  ScrollText,
  Sparkles,
  Sun,
  Timer,
  Volume2,
  VolumeX,
  Menu,
  X,
} from 'lucide-react';
import type { Deck } from '../types/study';

interface TopBarProps {
  decks: Deck[];
  activeDeck: Deck;
  onSelectDeck: (id: string) => void;
  onOpenImport: () => void;
  examTargetISO: string;
  onChangeExamTarget: (iso: string) => void;
  xp: number;
  level: number;
  streak: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  pomodoroOpen: boolean;
  pomodoroRunning: boolean;
  pomodoroTimeText: string;
  onTogglePomodoro: () => void;
  mobileNavOpen: boolean;
  onToggleMobileNav: () => void;
}

function formatCountdown(targetISO: string, nowMs: number): { text: string; urgent: boolean } {
  const targetMs = new Date(targetISO).getTime();
  if (Number.isNaN(targetMs)) return { text: 'Chưa đặt giờ', urgent: false };
  const diff = targetMs - nowMs;
  if (diff <= 0) return { text: 'ĐÃ TỚI GIỜ THI!', urgent: true };
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const text =
    days > 0
      ? `${days}n ${pad(hours)}:${pad(mins)}:${pad(secs)}`
      : `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return { text, urgent: totalSec < 18 * 3600 };
}

export const TopBar: React.FC<TopBarProps> = ({
  decks,
  activeDeck,
  onSelectDeck,
  onOpenImport,
  examTargetISO,
  onChangeExamTarget,
  xp,
  level,
  streak,
  soundEnabled,
  onToggleSound,
  theme,
  onToggleTheme,
  pomodoroOpen,
  pomodoroRunning,
  pomodoroTimeText,
  onTogglePomodoro,
  mobileNavOpen,
  onToggleMobileNav,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [editingTime, setEditingTime] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const countdown = formatCountdown(examTargetISO, nowMs);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#0c1222]/85 backdrop-blur-xl">
      <div className="flex items-center justify-between gap-2 px-3 sm:px-5 h-16">
        {/* Left: Mobile Menu + Brand + Quick Deck Switcher */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={onToggleMobileNav}
            className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Mở menu điều hướng"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-400 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="hidden sm:block leading-tight">
              <div className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                CấpTốc<span className="text-indigo-500">.edu</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                Cứu hộ đêm trước ngày thi
              </div>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden md:block mx-1" />

          {/* Deck Switcher */}
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="relative flex items-center min-w-0">
              <span className="pointer-events-none absolute left-2.5 text-indigo-500">
                {activeDeck.subject === 'technology' ? (
                  <Cpu className="w-4 h-4" />
                ) : activeDeck.subject === 'geography' ? (
                  <Globe2 className="w-4 h-4" />
                ) : activeDeck.subject === 'history' ? (
                  <ScrollText className="w-4 h-4" />
                ) : (
                  <BookOpen className="w-4 h-4" />
                )}
              </span>
              <select
                value={activeDeck.id}
                onChange={(e) => onSelectDeck(e.target.value)}
                aria-label="Chọn bộ đề ôn tập"
                className="pl-8 pr-6 py-1.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 cursor-pointer w-full max-w-[140px] sm:max-w-[190px] xl:max-w-[240px] truncate transition"
              >
                {decks.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.shortTitle}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={onOpenImport}
              title="Nhập đề cương mới (Text / JSON)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20 transition shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              <span className="hidden xl:inline">Nhập đề</span>
            </button>
          </div>
        </div>

        {/* Right: Countdown + Gamification + Pomodoro + Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Exam Countdown */}
          <div className="relative hidden md:block">
            <button
              onClick={() => setEditingTime((v) => !v)}
              title="Bấm để chỉnh giờ thi ngày mai"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold border transition ${
                countdown.urgent
                  ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline font-sans font-medium opacity-75">Còn:</span>
              <span>{countdown.text}</span>
            </button>

            {editingTime && (
              <div className="absolute right-0 mt-2 w-64 p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl z-50">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                  Đặt mốc giờ thi của bạn
                </div>
                <input
                  type="datetime-local"
                  value={examTargetISO}
                  onChange={(e) => onChangeExamTarget(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
                <button
                  onClick={() => setEditingTime(false)}
                  className="mt-2 w-full py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition"
                >
                  Lưu giờ thi
                </button>
              </div>
            )}
          </div>

          {/* Streak + XP */}
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold">
            <span className="flex items-center gap-1 text-orange-500" title="Chuỗi trả lời đúng liên tiếp">
              <Flame className="w-3.5 h-3.5 fill-orange-500/20" />
              {streak}
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="text-indigo-600 dark:text-indigo-300 font-mono" title={`Cấp độ ${level}`}>
              Lv.{level} · {xp} XP
            </span>
          </div>

          {/* Pomodoro toggle */}
          <button
            onClick={onTogglePomodoro}
            title="Đồng hồ Pomodoro & Âm thanh tập trung"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-mono font-semibold border transition ${
              pomodoroOpen || pomodoroRunning
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/40'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
            }`}
          >
            <Timer className={`w-3.5 h-3.5 ${pomodoroRunning ? 'animate-pulse' : ''}`} />
            <span>{pomodoroTimeText}</span>
          </button>

          {/* Sound Toggle */}
          <button
            onClick={onToggleSound}
            title={soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Bật tắt âm thanh"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 opacity-50" />}
          </button>

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện học đêm'}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            aria-label="Đổi giao diện sáng tối"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>
        </div>
      </div>
    </header>
  );
};
