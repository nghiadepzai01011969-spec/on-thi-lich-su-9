import React, { useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  Brain,
  CheckCircle2,
  StickyNote,
  Sparkles,
} from 'lucide-react';
import type { Deck, QuestionProgress } from '../types/study';
import { RichText } from '../utils/mathRender';

interface MistakesViewProps {
  deck: Deck;
  mistakeIds: string[];
  bookmarkedIds: string[];
  getQProgress: (qId: string) => QuestionProgress;
  onMarkResolved: (qId: string) => void;
  onToggleBookmark: (qId: string) => void;
  onSaveNote: (qId: string, note: string) => void;
  onPracticeMistakes: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const MistakesView: React.FC<MistakesViewProps> = ({
  deck,
  mistakeIds,
  bookmarkedIds,
  getQProgress,
  onMarkResolved,
  onToggleBookmark,
  onSaveNote,
  onPracticeMistakes,
}) => {
  const [tab, setTab] = useState<'mistakes' | 'bookmarks'>('mistakes');

  const items = (tab === 'mistakes'
    ? deck.mcqs.filter((q) => mistakeIds.includes(q.id))
    : deck.mcqs.filter((q) => bookmarkedIds.includes(q.id))
  ).sort((a, b) => getQProgress(b.id).wrongCount - getQProgress(a.id).wrongCount);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            Sổ Tay Lỗi Sai & Câu Đánh Dấu Sao
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Mọi câu bạn làm sai trong Learn Mode hoặc Thi thử đều tự động gom về đây để bạn "trị dứt điểm" trước giờ thi!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold">
            <button
              onClick={() => setTab('mistakes')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                tab === 'mistakes' ? 'bg-rose-500 text-white' : 'text-slate-500'
              }`}
            >
              Câu hay sai ({mistakeIds.length})
            </button>
            <button
              onClick={() => setTab('bookmarks')}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                tab === 'bookmarks' ? 'bg-amber-500 text-white' : 'text-slate-500'
              }`}
            >
              Đánh dấu sao ({bookmarkedIds.length})
            </button>
          </div>

          {mistakeIds.length > 0 && (
            <button
              onClick={onPracticeMistakes}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold shadow-lg shadow-indigo-500/20 cursor-pointer"
            >
              <Brain className="w-4 h-4" />
              Diệt sạch {mistakeIds.length} lỗi sai ngay!
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            {tab === 'mistakes'
              ? 'Sổ tay lỗi sai đang sạch bóng!'
              : 'Chưa có câu nào được gắn dấu sao'}
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {tab === 'mistakes'
              ? 'Khi bạn làm sai bất kỳ câu nào ở Học Thích Ứng hay Thi Thử, câu đó sẽ tự động xuất hiện ở đây kèm số lần sai.'
              : 'Bấm biểu tượng dấu sao (Bookmark) ở Flashcard hoặc Learn Mode để lưu câu khó cần xem lại sáng mai.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((q) => {
            const p = getQProgress(q.id);
            return (
              <div
                key={q.id}
                className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                      Câu {q.number} • {q.topic}
                    </span>
                    {p.wrongCount > 0 && (
                      <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-rose-500/15 text-rose-500">
                        Sai {p.wrongCount} lần
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onToggleBookmark(q.id)}
                      className={`p-1.5 rounded-lg cursor-pointer ${
                        p.bookmarked ? 'text-amber-500 bg-amber-500/10' : 'text-slate-400'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${p.bookmarked ? 'fill-amber-500' : ''}`} />
                    </button>
                    {tab === 'mistakes' && (
                      <button
                        onClick={() => onMarkResolved(q.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500 text-emerald-600 dark:text-emerald-300 hover:text-white text-xs font-bold transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã thuộc — Xóa khỏi sổ sai
                      </button>
                    )}
                  </div>
                </div>

                <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  <RichText text={q.question} />
                </div>

                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                  <strong>Đáp án đúng ({LETTERS[q.correctIndex]}): </strong>
                  <RichText text={q.options[q.correctIndex]} />
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  <RichText text={q.explanation} />
                </div>

                <div className="rounded-xl bg-indigo-500/10 px-3 py-2 text-xs text-indigo-700 dark:text-indigo-300 flex items-start gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    <strong>Mẹo nhớ:</strong> <RichText text={q.mnemonic} />
                  </span>
                </div>

                {/* Personal Note */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <StickyNote className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={p.note ?? ''}
                    onChange={(e) => onSaveNote(q.id, e.target.value)}
                    placeholder="Ghi chú nhắc bản thân cho câu này (tự lưu)..."
                    className="flex-1 bg-transparent text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
