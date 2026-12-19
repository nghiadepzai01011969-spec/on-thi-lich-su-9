import React, { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Flame,
  Heart,
  Lightbulb,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import type { Deck, MCQQuestion, QuestionProgress } from '../types/study';
import { RichText } from '../utils/mathRender';
import { playTone } from '../utils/sound';

interface LearnModeViewProps {
  deck: Deck;
  getQProgress: (qId: string) => QuestionProgress;
  mistakeIds: string[];
  soundEnabled: boolean;
  initialFilter?: 'all' | 'unmastered' | 'mistakes';
  onAnswer: (qId: string, isCorrect: boolean) => void;
  onToggleBookmark: (qId: string) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const LearnModeView: React.FC<LearnModeViewProps> = ({
  deck,
  getQProgress,
  mistakeIds,
  soundEnabled,
  initialFilter = 'all',
  onAnswer,
  onToggleBookmark,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'unmastered' | 'mistakes'>(initialFilter);
  const [hardcoreMode, setHardcoreMode] = useState(false);
  const [hearts, setHearts] = useState(3);
  const [queue, setQueue] = useState<MCQQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [eliminatedOpts, setEliminatedOpts] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [localCombo, setLocalCombo] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionWrong, setSessionWrong] = useState(0);
  const [finished, setFinished] = useState<'none' | 'won' | 'lost'>('none');

  const buildQueue = useCallback(
    (mode: 'all' | 'unmastered' | 'mistakes') => {
      let pool = deck.mcqs;
      if (mode === 'mistakes') {
        pool = deck.mcqs.filter((q) => mistakeIds.includes(q.id));
      } else if (mode === 'unmastered') {
        pool = deck.mcqs.filter((q) => getQProgress(q.id).status !== 'mastered');
      }
      if (pool.length === 0) pool = deck.mcqs;
      // Sort high-yield / weak first with light shuffle
      return [...pool].sort(() => Math.random() - 0.5);
    },
    [deck.mcqs, mistakeIds, getQProgress],
  );

  const startSession = useCallback(
    (mode: 'all' | 'unmastered' | 'mistakes', isHardcore: boolean) => {
      setQueue(buildQueue(mode));
      setIdx(0);
      setSelectedOpt(null);
      setEliminatedOpts([]);
      setShowHint(false);
      setLocalCombo(0);
      setSessionCorrect(0);
      setSessionWrong(0);
      setHearts(3);
      setHardcoreMode(isHardcore);
      setFinished('none');
    },
    [buildQueue],
  );

  useEffect(() => {
    setFilterMode(initialFilter);
    startSession(initialFilter, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck.id, initialFilter]);

  const currentQ = queue[idx];

  const handleChoose = useCallback(
    (optIdx: number) => {
      if (!currentQ || selectedOpt !== null || eliminatedOpts.includes(optIdx)) return;
      setSelectedOpt(optIdx);
      const isCorrect = optIdx === currentQ.correctIndex;
      onAnswer(currentQ.id, isCorrect);

      if (isCorrect) {
        const nextCombo = localCombo + 1;
        setLocalCombo(nextCombo);
        setSessionCorrect((c) => c + 1);
        playTone(nextCombo >= 3 ? 'combo' : 'correct', soundEnabled);
      } else {
        setLocalCombo(0);
        setSessionWrong((w) => w + 1);
        playTone('wrong', soundEnabled);
        // Adaptive re-queue: push wrong question 2 slots later so the brain MUST recall it!
        setQueue((prev) => {
          const next = [...prev];
          const insertAt = Math.min(next.length, idx + 3);
          next.splice(insertAt, 0, currentQ);
          return next;
        });

        if (hardcoreMode) {
          setHearts((h) => {
            const left = h - 1;
            if (left <= 0) {
              setTimeout(() => setFinished('lost'), 850);
            }
            return left;
          });
        }
      }
    },
    [currentQ, eliminatedOpts, hardcoreMode, idx, localCombo, onAnswer, selectedOpt, soundEnabled],
  );

  const handleNext = useCallback(() => {
    if (selectedOpt === null) return;
    if (idx + 1 >= queue.length) {
      setFinished('won');
      playTone('complete', soundEnabled);
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
      return;
    }
    setIdx((i) => i + 1);
    setSelectedOpt(null);
    setEliminatedOpts([]);
    setShowHint(false);
  }, [idx, queue.length, selectedOpt, soundEnabled]);

  const handleFiftyFifty = () => {
    if (!currentQ || selectedOpt !== null || eliminatedOpts.length > 0) return;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== currentQ.correctIndex);
    const shuffled = wrongIndices.sort(() => Math.random() - 0.5);
    setEliminatedOpts(shuffled.slice(0, 2));
  };

  // Keyboard shortcuts: 1-4 / A-D to answer, Enter/Space for next
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (finished !== 'none') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (selectedOpt === null) {
        if (k === '1' || k === 'a') handleChoose(0);
        if (k === '2' || k === 'b') handleChoose(1);
        if (k === '3' || k === 'c') handleChoose(2);
        if (k === '4' || k === 'd') handleChoose(3);
      } else if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finished, handleChoose, handleNext, selectedOpt]);

  const feedbackRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (selectedOpt !== null) {
      feedbackRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedOpt]);

  const progressPct = useMemo(
    () => (queue.length > 0 ? Math.round(((idx + (selectedOpt !== null ? 1 : 0)) / queue.length) * 100) : 0),
    [idx, queue.length, selectedOpt],
  );

  if (finished !== 'none') {
    const accuracy =
      sessionCorrect + sessionWrong > 0
        ? Math.round((sessionCorrect / (sessionCorrect + sessionWrong)) * 100)
        : 100;
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-5 shadow-2xl">
        <div
          className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center ${
            finished === 'won' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
          }`}
        >
          {finished === 'won' ? <CheckCircle2 className="w-9 h-9" /> : <ShieldAlert className="w-9 h-9" />}
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          {finished === 'won'
            ? 'Hoàn thành phiên Học Thích Ứng!'
            : 'Hết 3 tim ở chế độ Hardcore!'}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {finished === 'won'
            ? 'Mọi câu bạn làm sai đã được lặp lại và xử lí gọn ghẽ.'
            : 'Chế độ Hardcore hơi gắt nhưng cực dễ nhớ lỗi sai. Làm lại phục thù ngay!'}
        </p>

        <div className="grid grid-cols-3 gap-3 py-2">
          <div className="rounded-2xl bg-emerald-500/10 p-3">
            <div className="text-2xl font-mono font-extrabold text-emerald-500">{sessionCorrect}</div>
            <div className="text-xs text-slate-500">Trả lời đúng</div>
          </div>
          <div className="rounded-2xl bg-rose-500/10 p-3">
            <div className="text-2xl font-mono font-extrabold text-rose-500">{sessionWrong}</div>
            <div className="text-xs text-slate-500">Đã sửa sai</div>
          </div>
          <div className="rounded-2xl bg-indigo-500/10 p-3">
            <div className="text-2xl font-mono font-extrabold text-indigo-500">{accuracy}%</div>
            <div className="text-xs text-slate-500">Độ chính xác</div>
          </div>
        </div>

        <button
          onClick={() => startSession(filterMode, hardcoreMode)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Luyện thêm vòng mới
        </button>
      </div>
    );
  }

  if (!currentQ) return null;
  const prog = getQProgress(currentQ.id);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Mode & Gamification Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'Tất cả'],
              ['unmastered', 'Chưa thuộc'],
              ['mistakes', `Sổ lỗi sai (${mistakeIds.length})`],
            ] as const
          ).map(([m, lbl]) => (
            <button
              key={m}
              onClick={() => {
                setFilterMode(m);
                startSession(m, hardcoreMode);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                filterMode === m
                  ? 'bg-indigo-600 text-white shadow'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-500'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {/* Combo Badge */}
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-extrabold ${
              localCombo >= 3
                ? 'bg-orange-500/20 text-orange-500 animate-pulse'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" /> Combo x{localCombo}
          </span>

          {/* Hardcore 3 Hearts Toggle */}
          <button
            onClick={() => startSession(filterMode, !hardcoreMode)}
            title="Chế độ Hardcore 3 Tim (Gizmo Style) chống buồn ngủ!"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
              hardcoreMode
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500'
            }`}
          >
            {hardcoreMode ? (
              <span className="flex items-center gap-0.5">
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 ${i < hearts ? 'fill-rose-500 text-rose-500' : 'text-slate-400 opacity-30'}`}
                  />
                ))}
              </span>
            ) : (
              <>
                <Heart className="w-3.5 h-3.5" /> 3 Tim
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="font-mono text-xs font-bold text-slate-500">
          {idx + 1}/{queue.length}
        </span>
      </div>

      {/* Question Card */}
      <div className="rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-xl space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
              Câu {currentQ.number} • {currentQ.topic}
            </span>
            {currentQ.highYield && (
              <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-500">
                ★ Câu tủ
              </span>
            )}
            {prog.wrongCount > 0 && prog.status !== 'mastered' && (
              <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-500/15 text-amber-500">
                Từng sai {prog.wrongCount} lần
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleFiftyFifty}
              disabled={selectedOpt !== null || eliminatedOpts.length > 0}
              title="Loại trừ 2 đáp án sai (50:50)"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-violet-500/10 text-violet-600 dark:text-violet-300 hover:bg-violet-500/20 disabled:opacity-40 transition cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" /> 50:50
            </button>
            <button
              onClick={() => setShowHint((v) => !v)}
              title="Gợi ý không lộ đáp án"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" /> Gợi ý
            </button>
            <button
              onClick={() => onToggleBookmark(currentQ.id)}
              className={`p-1.5 rounded-xl transition cursor-pointer ${
                prog.bookmarked
                  ? 'text-amber-500 bg-amber-500/15'
                  : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${prog.bookmarked ? 'fill-amber-500' : ''}`} />
            </button>
          </div>
        </div>

        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
          <RichText text={currentQ.question} />
        </h2>

        {showHint && selectedOpt === null && (
          <div className="px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300">
            💡 <strong>Gợi ý:</strong> <RichText text={currentQ.hint} />
          </div>
        )}

        {/* Options */}
        <div className="grid grid-cols-1 gap-2.5">
          {currentQ.options.map((opt, optIdx) => {
            const isEliminated = eliminatedOpts.includes(optIdx);
            const isCorrect = optIdx === currentQ.correctIndex;
            const isChosen = selectedOpt === optIdx;

            let styleClass =
              'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700/80 hover:border-indigo-500 hover:bg-indigo-500/5 text-slate-800 dark:text-slate-100';

            if (isEliminated) {
              styleClass =
                'bg-slate-100/50 dark:bg-slate-900/30 border-slate-200/50 dark:border-slate-800/50 opacity-35 line-through cursor-not-allowed';
            } else if (selectedOpt !== null) {
              if (isCorrect) {
                styleClass =
                  'bg-emerald-500/15 border-emerald-500 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-500/40';
              } else if (isChosen && !isCorrect) {
                styleClass =
                  'bg-rose-500/15 border-rose-500 text-rose-800 dark:text-rose-200 animate-shake';
              } else {
                styleClass =
                  'bg-slate-50 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800 opacity-60';
              }
            }

            return (
              <button
                key={optIdx}
                disabled={selectedOpt !== null || isEliminated}
                onClick={() => handleChoose(optIdx)}
                className={`w-full text-left flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border font-medium text-sm transition-all cursor-pointer ${styleClass}`}
              >
                <span
                  className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center font-mono font-extrabold text-xs ${
                    selectedOpt !== null && isCorrect
                      ? 'bg-emerald-500 text-white'
                      : selectedOpt !== null && isChosen
                        ? 'bg-rose-500 text-white'
                        : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {LETTERS[optIdx]}
                </span>
                <span className="flex-1 leading-relaxed">
                  <RichText text={opt} />
                </span>
                {selectedOpt !== null && isCorrect && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                )}
                {selectedOpt !== null && isChosen && !isCorrect && (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Explanation Feedback */}
        {selectedOpt !== null && (
          <div ref={feedbackRef} className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div
              className={`rounded-2xl p-4 text-xs sm:text-sm leading-relaxed border ${
                selectedOpt === currentQ.correctIndex
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-100'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-100'
              }`}
            >
              <div className="font-extrabold mb-1">
                {selectedOpt === currentQ.correctIndex
                  ? '✅ Chính xác! (+15 XP)'
                  : '❌ Chưa chính xác — Câu này sẽ tự động quay lại sau 2 câu để bạn nhớ chắc!'}
              </div>
              <RichText text={currentQ.explanation} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-indigo-500/10 border border-indigo-500/25 px-3.5 py-2.5 text-xs text-indigo-800 dark:text-indigo-200 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Mẹo nhớ nhanh:</strong> <RichText text={currentQ.mnemonic} />
                </span>
              </div>
              {currentQ.trap && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>Bẫy cần tránh:</strong> <RichText text={currentQ.trap} />
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-400">
                Mẹo: Phím 1–4 (hoặc A–D) để chọn, Enter để sang câu tiếp
              </span>
              <button
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 cursor-pointer"
              >
                {idx + 1 >= queue.length ? 'Hoàn thành vòng' : 'Câu tiếp theo'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
