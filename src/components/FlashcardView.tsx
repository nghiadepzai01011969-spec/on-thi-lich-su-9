import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Lightbulb,
  RotateCw,
  Shuffle,
  Sparkles,
  Volume2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import type { Deck, MCQQuestion, QuestionProgress } from '../types/study';
import { RichText } from '../utils/mathRender';
import { playTone, speakVietnamese } from '../utils/sound';

interface FlashcardViewProps {
  deck: Deck;
  getQProgress: (qId: string) => QuestionProgress;
  soundEnabled: boolean;
  onRate: (qId: string, rating: 'again' | 'hard' | 'good' | 'easy') => void;
  onToggleBookmark: (qId: string) => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  deck,
  getQProgress,
  soundEnabled,
  onRate,
  onToggleBookmark,
}) => {
  const [filterTopic, setFilterTopic] = useState<string>('ALL');
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [queue, setQueue] = useState<MCQQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [requeuedMsg, setRequeuedMsg] = useState<string | null>(null);
  const [sessionDone, setSessionDone] = useState(false);

  const baseList = useMemo(() => {
    return deck.mcqs.filter((q) => {
      if (filterTopic !== 'ALL' && q.topic !== filterTopic) return false;
      if (onlyUnmastered && getQProgress(q.id).status === 'mastered') return false;
      return true;
    });
  }, [deck.mcqs, filterTopic, onlyUnmastered, getQProgress]);

  useEffect(() => {
    setQueue(baseList);
    setCurrentIndex(0);
    setFlipped(false);
    setShowHint(false);
    setSessionDone(false);
    setRequeuedMsg(null);
  }, [deck.id, filterTopic, onlyUnmastered]);

  const currentCard = queue[currentIndex];

  const handleFlip = useCallback(() => {
    setFlipped((v) => !v);
    playTone('flip', soundEnabled);
  }, [soundEnabled]);

  const handleRate = useCallback(
    (rating: 'again' | 'hard' | 'good' | 'easy') => {
      if (!currentCard) return;
      onRate(currentCard.id, rating);
      playTone(rating === 'again' ? 'wrong' : 'correct', soundEnabled);

      setQueue((prev) => {
        const next = [...prev];
        if (rating === 'again') {
          // Insert again 2 cards later (Cram-SRS!)
          const insertAt = Math.min(next.length, currentIndex + 3);
          next.splice(insertAt, 0, currentCard);
          setRequeuedMsg('Đã đưa thẻ này quay lại sau 2 câu để ép nhớ!');
        } else if (rating === 'hard') {
          const insertAt = Math.min(next.length, currentIndex + 5);
          next.splice(insertAt, 0, currentCard);
          setRequeuedMsg('Thẻ khó — sẽ xuất hiện lại sớm trong phiên này!');
        } else {
          setRequeuedMsg(null);
        }
        return next;
      });

      setFlipped(false);
      setShowHint(false);

      setTimeout(() => {
        setCurrentIndex((idx) => {
          // Check against updated queue length
          const extra = rating === 'again' || rating === 'hard' ? 1 : 0;
          if (idx + 1 >= queue.length + extra) {
            setSessionDone(true);
            playTone('complete', soundEnabled);
            return idx;
          }
          return idx + 1;
        });
      }, 120);
    },
    [currentCard, currentIndex, onRate, queue.length, soundEnabled],
  );

  // Keyboard shortcuts (Anki style!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      } else if (e.key.toLowerCase() === 'h') {
        setShowHint((v) => !v);
      } else if (flipped) {
        if (e.key === '1') handleRate('again');
        if (e.key === '2') handleRate('hard');
        if (e.key === '3') handleRate('good');
        if (e.key === '4') handleRate('easy');
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(queue.length - 1, i + 1));
        setFlipped(false);
        setShowHint(false);
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
        setFlipped(false);
        setShowHint(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [flipped, handleFlip, handleRate, queue.length]);

  const handleShuffle = () => {
    const shuffled = [...baseList].sort(() => Math.random() - 0.5);
    setQueue(shuffled);
    setCurrentIndex(0);
    setFlipped(false);
    setShowHint(false);
    setSessionDone(false);
  };

  if (queue.length === 0) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Tuyệt vời! Bạn đã thuộc hết thẻ trong bộ lọc này!
        </h2>
        <button
          onClick={() => {
            setOnlyUnmastered(false);
            setFilterTopic('ALL');
          }}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
        >
          Xem lại toàn bộ thẻ
        </button>
      </div>
    );
  }

  if (sessionDone) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4 shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
          Hoàn thành vòng Flashcard SRS!
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Bạn vừa quét sạch {queue.length} lượt ôn thẻ. Chuyển sang Learn Mode hoặc Thi thử để khóa chặt kiến thức nhé!
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={handleShuffle}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold cursor-pointer"
          >
            Trộn lại & ôn vòng mới
          </button>
        </div>
      </div>
    );
  }

  const prog = getQProgress(currentCard.id);
  const answerText = currentCard.options[currentCard.correctIndex];
  const pct = Math.round(((currentIndex + 1) / queue.length) * 100);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterTopic}
            onChange={(e) => setFilterTopic(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Tất cả chương ({deck.mcqs.length})</option>
            {deck.topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyUnmastered}
              onChange={(e) => setOnlyUnmastered(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            Chỉ thẻ chưa thuộc
          </label>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">
            Thẻ {currentIndex + 1} / {queue.length}
          </span>
          <button
            onClick={handleShuffle}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-500/15 hover:text-indigo-500 transition cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" /> Trộn thẻ
          </button>
        </div>
      </div>

      {/* Thin progress */}
      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {requeuedMsg && (
        <div className="px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-600 dark:text-amber-300 text-center">
          🔁 {requeuedMsg}
        </div>
      )}

      {/* 3D Flip Card */}
      <div className="perspective-1200">
        <div
          onClick={handleFlip}
          className={`relative w-full min-h-[370px] sm:min-h-[400px] cursor-pointer transition-transform duration-500 transform-style-3d ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* FRONT */}
          <div className="absolute inset-0 backface-hidden rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-700/80 shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                  Câu {currentCard.number} • {currentCard.topic}
                </span>
                {currentCard.highYield && (
                  <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-rose-500/15 text-rose-500">
                    ★ Câu tủ
                  </span>
                )}
                {prog.status === 'mastered' && (
                  <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                    Đã thuộc
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => speakVietnamese(currentCard.question)}
                  title="Đọc câu hỏi bằng giọng nói Tiếng Việt"
                  className="p-2 rounded-xl text-slate-400 hover:text-sky-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onToggleBookmark(currentCard.id)}
                  title="Đánh dấu sao xem lại"
                  className={`p-2 rounded-xl transition cursor-pointer ${
                    prog.bookmarked
                      ? 'text-amber-500 bg-amber-500/10'
                      : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Bookmark className={`w-4 h-4 ${prog.bookmarked ? 'fill-amber-500' : ''}`} />
                </button>
              </div>
            </div>

            <div className="my-auto py-4 text-center space-y-4">
              <div className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">
                <RichText text={currentCard.question} />
              </div>

              {showHint && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-xl mx-auto px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-700 dark:text-amber-300"
                >
                  💡 <strong>Gợi ý:</strong> <RichText text={currentCard.hint} />
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs text-slate-500">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowHint((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
              >
                <Lightbulb className="w-4 h-4" />
                {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý (H)'}
              </button>
              <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-500">
                <RotateCw className="w-3.5 h-3.5" /> Bấm thẻ hoặc nhấn Space để lật
              </span>
            </div>
          </div>

          {/* BACK */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-indigo-950 via-[#131d38] to-slate-950 text-white border border-indigo-500/40 shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                ĐÁP ÁN ĐÚNG ({LETTERS[currentCard.correctIndex]})
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  speakVietnamese(`${answerText}. ${currentCard.mnemonic}`);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Nghe đáp án
              </button>
            </div>

            <div className="my-auto py-3 space-y-3 overflow-y-auto">
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-300 leading-snug">
                <RichText text={answerText} />
              </div>

              <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5 text-xs sm:text-sm text-slate-200 leading-relaxed">
                <RichText text={currentCard.explanation} />
              </div>

              <div className="rounded-2xl bg-indigo-500/15 border border-indigo-400/30 px-3.5 py-2.5 text-xs text-indigo-200 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <span>
                  <strong>Mẹo nhớ siêu tốc:</strong> <RichText text={currentCard.mnemonic} />
                </span>
              </div>

              {currentCard.trap && (
                <div className="rounded-2xl bg-rose-500/15 border border-rose-400/30 px-3.5 py-2 text-xs text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>Cẩn thận bẫy:</strong> <RichText text={currentCard.trap} />
                  </span>
                </div>
              )}
            </div>

            <div className="text-center text-[11px] text-slate-400">
              Chọn mức độ ghi nhớ bên dưới (hoặc phím 1 • 2 • 3 • 4)
            </div>
          </div>
        </div>
      </div>

      {/* SRS Rating Bar or Prev/Next */}
      {flipped ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            onClick={() => handleRate('again')}
            className="rounded-2xl p-3 bg-rose-500/15 hover:bg-rose-500 text-rose-600 dark:text-rose-300 hover:text-white border border-rose-500/30 transition cursor-pointer text-center"
          >
            <div className="font-extrabold text-sm">1 · Quên sạch</div>
            <div className="text-[11px] opacity-80">Lặp lại sau 2 câu</div>
          </button>
          <button
            onClick={() => handleRate('hard')}
            className="rounded-2xl p-3 bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-300 hover:text-white border border-amber-500/30 transition cursor-pointer text-center"
          >
            <div className="font-extrabold text-sm">2 · Hơi khó</div>
            <div className="text-[11px] opacity-80">Lặp lại sớm</div>
          </button>
          <button
            onClick={() => handleRate('good')}
            className="rounded-2xl p-3 bg-sky-500/15 hover:bg-sky-500 text-sky-600 dark:text-sky-300 hover:text-white border border-sky-500/30 transition cursor-pointer text-center"
          >
            <div className="font-extrabold text-sm">3 · Nhớ ổn</div>
            <div className="text-[11px] opacity-80">+10 XP</div>
          </button>
          <button
            onClick={() => handleRate('easy')}
            className="rounded-2xl p-3 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-300 hover:text-white border border-emerald-500/30 transition cursor-pointer text-center"
          >
            <div className="font-extrabold text-sm">4 · Thuộc lòng</div>
            <div className="text-[11px] opacity-80">Đánh dấu Master</div>
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => {
              setCurrentIndex((i) => Math.max(0, i - 1));
              setShowHint(false);
            }}
            disabled={currentIndex === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Thẻ trước
          </button>
          <button
            onClick={handleFlip}
            className="flex-1 max-w-xs py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold shadow-lg shadow-indigo-500/25 cursor-pointer"
          >
            Lật xem đáp án (Space)
          </button>
          <button
            onClick={() => {
              setCurrentIndex((i) => Math.min(queue.length - 1, i + 1));
              setShowHint(false);
            }}
            disabled={currentIndex >= queue.length - 1}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            Thẻ sau <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
