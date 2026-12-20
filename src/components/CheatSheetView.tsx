import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Printer,
  Search,
  Sparkles,
} from 'lucide-react';
import type { Deck } from '../types/study';
import { RichText } from '../utils/mathRender';

interface CheatSheetViewProps {
  deck: Deck;
  knownIds: string[];
  flaggedIds: string[];
  onToggleKnown: (id: string) => void;
  onToggleFlagged: (id: string) => void;
}

export const CheatSheetView: React.FC<CheatSheetViewProps> = ({
  deck,
  knownIds,
  flaggedIds,
  onToggleKnown,
  onToggleFlagged,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [filterMode, setFilterMode] = useState<'all' | 'unknown' | 'flagged'>('all');
  const [search, setSearch] = useState('');
  const [blurRecall, setBlurRecall] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [showTimeline, setShowTimeline] = useState(true);
  const [timelineQuizMode, setTimelineQuizMode] = useState<'none' | 'dates' | 'events'>('none');
  const [revealedTimeline, setRevealedTimeline] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deck.cheatSheet.filter((item) => {
      if (selectedTopic !== 'ALL' && item.topic !== selectedTopic) return false;
      if (filterMode === 'unknown' && knownIds.includes(item.id)) return false;
      if (filterMode === 'flagged' && !flaggedIds.includes(item.id)) return false;
      if (q) {
        const hay = `${item.title} ${item.formulaOrFact} ${item.details} ${item.topic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [deck.cheatSheet, selectedTopic, filterMode, search, knownIds, flaggedIds]);

  const knownCount = deck.cheatSheet.filter((c) => knownIds.includes(c.id)).length;
  const pct = deck.cheatSheet.length > 0 ? Math.round((knownCount / deck.cheatSheet.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="no-print rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              {deck.subject === 'technology'
                ? 'Phao Cứu Sinh & Từ Khóa Công Nghệ 9'
                : deck.subject === 'geography'
                  ? 'Phao Cứu Sinh & Số Liệu Địa Lí Cốt Lõi'
                  : 'Phao Cứu Sinh & Bảng Mốc Lịch Sử Cốt Lõi'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Đã thuộc <strong className="text-emerald-500">{knownCount}/{deck.cheatSheet.length}</strong> mục ({pct}%). Bật chế độ <strong>Che đáp án để tự dò bài</strong> để thuộc nhanh {deck.mcqs.length} câu trắc nghiệm trong 10 phút!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setBlurRecall((v) => !v);
                setRevealedIds({});
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                blurRecall
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
              }`}
            >
              {blurRecall ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {blurRecall ? 'Đang che đáp án (Bấm thẻ để soi)' : 'Che nội dung để tự dò bài'}
            </button>

            {deck.timeline && deck.timeline.length > 0 && (
              <button
                onClick={() => setShowTimeline((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  showTimeline
                    ? 'bg-sky-600 text-white border-sky-500'
                    : 'bg-sky-500/10 text-sky-600 dark:text-sky-300 border-sky-500/30 hover:bg-sky-500/20'
                }`}
              >
                <CalendarClock className="w-4 h-4" />
                {showTimeline
                  ? deck.subject === 'technology'
                    ? 'Ẩn Bảng Từ Khóa'
                    : deck.subject === 'geography'
                      ? 'Ẩn Bảng Số Liệu'
                      : 'Ẩn Dòng Thời Gian'
                  : deck.subject === 'technology'
                    ? 'Bảng Từ Khóa'
                    : deck.subject === 'geography'
                      ? 'Bảng Số Liệu & Địa Danh'
                      : 'Dòng Thời Gian 1940–1991'}
              </button>
            )}

            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              In Phao A4
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-indigo-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                deck.subject === 'technology'
                  ? 'Tìm nhanh từ khóa (VD: cây nghề, 3 bước, FDI, Cao đẳng)...'
                  : deck.subject === 'geography'
                    ? 'Tìm nhanh số liệu, địa danh (VD: 14,9, Quảng Ninh, sông Đà, a-pa-tit)...'
                    : 'Tìm nhanh mốc năm, sự kiện, nhân vật (VD: 1957, Việt Minh, Mác-san)...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
            />
          </div>

          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Tất cả chuyên đề ({deck.cheatSheet.length})</option>
            {deck.topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
            {(
              [
                ['all', 'Tất cả'],
                ['unknown', 'Chưa thuộc'],
                ['flagged', `Hay quên (${flaggedIds.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setFilterMode(k)}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  filterMode === k
                    ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Chronological Timeline (1940–1991) */}
      {showTimeline && deck.timeline && deck.timeline.length > 0 && (
        <section className="print-card rounded-2xl bg-gradient-to-br from-slate-900 via-[#121b35] to-indigo-950 border border-indigo-500/30 p-5 text-white shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-sky-400" />
                {deck.quickBoardTitle ?? 'Dòng Thời Gian Cấp Tốc 1940 – 1991'}
              </h2>
              <p className="text-[11px] text-slate-300 mt-0.5">
                {deck.quickBoardSubtitle ??
                  'Thử bật "Che mốc năm" hoặc "Che sự kiện" rồi bấm từng dòng để tự dò trí nhớ!'}
              </p>
            </div>
            <div className="no-print flex flex-wrap gap-1.5">
              {(
                [
                  ['none', 'Hiện tất cả'],
                  ['dates', deck.quickBoardHideLeftLabel ?? 'Che mốc năm'],
                  ['events', deck.quickBoardHideRightLabel ?? 'Che sự kiện'],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  onClick={() => {
                    setTimelineQuizMode(m);
                    setRevealedTimeline({});
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    timelineQuizMode === m
                      ? 'bg-sky-500 text-white shadow'
                      : 'bg-white/10 text-sky-200 hover:bg-white/20'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {deck.timeline.map((m) => {
              const rev = Boolean(revealedTimeline[m.id]);
              const hideDate = timelineQuizMode === 'dates' && !rev;
              const hideEvent = timelineQuizMode === 'events' && !rev;
              return (
                <div
                  key={m.id}
                  onClick={() => {
                    if (timelineQuizMode !== 'none') {
                      setRevealedTimeline((prev) => ({ ...prev, [m.id]: !prev[m.id] }));
                    }
                  }}
                  className={`flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10 transition ${
                    timelineQuizMode !== 'none' ? 'cursor-pointer hover:bg-white/10' : ''
                  }`}
                >
                  <div className="shrink-0 w-28 text-center">
                    <div
                      className={`px-2 py-1 rounded-lg font-mono text-[11px] font-extrabold leading-tight ${
                        hideDate
                          ? 'bg-indigo-500/30 border border-dashed border-sky-400 text-sky-200'
                          : m.region === 'Việt Nam' || m.region === 'Số liệu'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                            : m.region === 'ĐBSH'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : m.region === 'TDMN Bắc Bộ'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                                : 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                      }`}
                    >
                      {hideDate ? '??? (Soi)' : m.date}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">{m.questionRef}</div>
                  </div>
                  <div className="flex-1 text-xs leading-relaxed text-slate-100">
                    {hideEvent ? (
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-indigo-500/25 border border-dashed border-sky-400 text-sky-200 font-semibold">
                        {deck.subject === 'technology'
                          ? '🙈 Từ khóa này gắn với ý nào? (Bấm soi)'
                          : deck.subject === 'geography'
                            ? '🙈 Mục này gắn với kiến thức nào? (Bấm soi)'
                            : '🙈 Sự kiện nào xảy ra vào mốc này? (Bấm soi)'}
                      </span>
                    ) : (
                      <RichText text={m.event} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Print-Only Header */}
      <div className="hidden print-only mb-4 border-b pb-2">
        <h1 className="text-xl font-bold">{deck.title} — PHAO CỨU SINH ÔN THI</h1>
        <p className="text-xs">Tổng hợp mốc sự kiện & kiến thức trọng tâm (CấpTốc.edu)</p>
      </div>

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          Không tìm thấy mục nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const isKnown = knownIds.includes(item.id);
            const isFlagged = flaggedIds.includes(item.id);
            const isHidden = blurRecall && !revealedIds[item.id];

            return (
              <article
                key={item.id}
                onClick={() => {
                  if (blurRecall) {
                    setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                  }
                }}
                className={`print-card rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                  blurRecall ? 'cursor-pointer' : ''
                } ${
                  isKnown
                    ? 'bg-emerald-500/5 border-emerald-500/30 dark:bg-emerald-950/20'
                    : isFlagged
                      ? 'bg-amber-500/5 border-amber-500/40 dark:bg-amber-950/20'
                      : 'bg-white dark:bg-[#11192e] border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                        {item.topic}
                      </span>
                      {item.highYield && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-500/15 text-rose-500">
                          ★ Trọng tâm
                        </span>
                      )}
                    </div>
                    {item.unitOrContext && (
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0">
                        <RichText text={item.unitOrContext} />
                      </span>
                    )}
                  </div>

                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-2.5">
                    {item.title}
                  </h3>

                  {/* Core Fact Box */}
                  <div
                    className={`rounded-xl px-4 py-3 mb-3 border transition-all ${
                      isHidden
                        ? 'bg-slate-200/80 dark:bg-slate-800/90 border-dashed border-indigo-400/50 select-none'
                        : 'bg-slate-50 dark:bg-slate-900/90 border-slate-200/80 dark:border-slate-700/80'
                    }`}
                  >
                    {isHidden ? (
                      <div className="text-center py-2 text-xs font-semibold text-indigo-500 dark:text-indigo-300">
                        🙈 Đã che — Tự nhẩm trong đầu rồi bấm vào thẻ để kiểm tra!
                      </div>
                    ) : (
                      <div className="text-sm sm:text-base font-semibold text-indigo-700 dark:text-indigo-200">
                        <RichText text={item.formulaOrFact} />
                      </div>
                    )}
                  </div>

                  <p className={`text-xs text-slate-600 dark:text-slate-300 leading-relaxed ${isHidden ? 'blur-sm select-none' : ''}`}>
                    <RichText text={item.details} />
                  </p>

                  {item.warning && !isHidden && (
                    <div className="mt-3 flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Bẫy hay sai:</strong> <RichText text={item.warning} />
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div
                  className="no-print mt-4 pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => onToggleKnown(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isKnown
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-500/15 hover:text-emerald-500'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isKnown ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                  </button>

                  <button
                    onClick={() => onToggleFlagged(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      isFlagged
                        ? 'bg-amber-500 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-amber-500'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    {isFlagged ? 'Đang ghim hay quên' : 'Ghim hay quên'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
