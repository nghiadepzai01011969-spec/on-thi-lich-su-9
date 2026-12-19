import React from 'react';
import { CloudRain, Pause, Play, RotateCcw, X, Coffee, Zap } from 'lucide-react';

interface PomodoroDrawerProps {
  open: boolean;
  onClose: () => void;
  mode: 'sprint' | 'classic' | 'break';
  secondsLeft: number;
  running: boolean;
  ambientOn: boolean;
  onSelectMode: (mode: 'sprint' | 'classic' | 'break') => void;
  onToggleRun: () => void;
  onReset: () => void;
  onToggleAmbient: () => void;
}

export const PomodoroDrawer: React.FC<PomodoroDrawerProps> = ({
  open,
  onClose,
  mode,
  secondsLeft,
  running,
  ambientOn,
  onSelectMode,
  onToggleRun,
  onReset,
  onToggleAmbient,
}) => {
  if (!open) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div className="no-print fixed right-4 top-20 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-700/80 shadow-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Pomodoro Chống Ngủ Gật
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Mode Pills */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 mb-4">
        <button
          onClick={() => onSelectMode('sprint')}
          className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold transition ${
            mode === 'sprint'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Zap className="w-3.5 h-3.5" /> 15p Gấp
        </button>
        <button
          onClick={() => onSelectMode('classic')}
          className={`py-1.5 rounded-lg text-xs font-semibold transition ${
            mode === 'classic'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          25p Chuẩn
        </button>
        <button
          onClick={() => onSelectMode('break')}
          className={`flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-semibold transition ${
            mode === 'break'
              ? 'bg-emerald-600 text-white shadow'
              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Coffee className="w-3.5 h-3.5" /> 5p Nghỉ
        </button>
      </div>

      {/* Big Timer */}
      <div className="text-center py-3 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 mb-4">
        <div className="text-4xl font-mono font-bold tracking-wider text-slate-900 dark:text-white">
          {formatted}
        </div>
        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
          {mode === 'break'
            ? 'Uống nước, đứng dậy vươn vai 5 phút nhé!'
            : 'Tắt thông báo điện thoại — tập trung 100%!'}
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2 mb-3">
        <button
          onClick={onToggleRun}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white transition shadow-lg ${
            running
              ? 'bg-amber-500 hover:bg-amber-400 shadow-amber-500/20'
              : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-500/25'
          }`}
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? 'Tạm dừng' : 'Bắt đầu học'}
        </button>
        <button
          onClick={onReset}
          title="Đặt lại đồng hồ"
          className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Ambient Focus Sound */}
      <button
        onClick={onToggleAmbient}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold border transition ${
          ambientOn
            ? 'bg-sky-500/15 border-sky-500/40 text-sky-600 dark:text-sky-300'
            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/70 text-slate-600 dark:text-slate-300 hover:border-sky-400/60'
        }`}
      >
        <span className="flex items-center gap-2">
          <CloudRain className="w-4 h-4" />
          Tiếng mưa đêm (Brown Noise)
        </span>
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            ambientOn ? 'bg-sky-500 text-white' : 'bg-slate-200 dark:bg-slate-700'
          }`}
        >
          {ambientOn ? 'ĐANG BẬT' : 'TẮT'}
        </span>
      </button>
    </div>
  );
};
