import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  CheckSquare,
  Eye,
  EyeOff,
  Lightbulb,
  PenLine,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import type { Deck, EssayProgress, EssayQuestion } from '../types/study';
import { RichText } from '../utils/mathRender';
import { speakVietnamese } from '../utils/sound';

interface EssayTrainerViewProps {
  deck: Deck;
  essayProgressMap: Record<string, EssayProgress>;
  onUpdateEssay: (essayId: string, patch: Partial<EssayProgress>) => void;
}

export const EssayTrainerView: React.FC<EssayTrainerViewProps> = ({
  deck,
  essayProgressMap,
  onUpdateEssay,
}) => {
  const [selectedId, setSelectedId] = useState<string>(deck.essays[0]?.id ?? '');
  const [showSample, setShowSample] = useState(false);
  const [clozeMode, setClozeMode] = useState(false);
  const [revealedKeywords, setRevealedKeywords] = useState<Record<number, boolean>>({});

  const current: EssayQuestion | undefined = useMemo(
    () => deck.essays.find((e) => e.id === selectedId) ?? deck.essays[0],
    [deck.essays, selectedId],
  );

  if (deck.essays.length === 0 || !current) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2">
        <BookMarked className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Bộ đề này hiện chỉ có câu Trắc nghiệm
        </h2>
        <p className="text-xs text-slate-500">
          Chuyển sang bộ đề <strong>Địa Lí 9 (Câu 1–3)</strong> hoặc <strong>Lịch Sử 9 (Câu 19–21)</strong> để luyện phần Tự luận & Biểu điểm!
        </p>
      </div>
    );
  }

  const prog: EssayProgress = essayProgressMap[current.id] ?? {
    checkedRubricIds: [],
    draftText: '',
    mastered: false,
  };

  const earnedPoints = current.rubric
    .filter((r) => prog.checkedRubricIds.includes(r.id))
    .reduce((sum, r) => sum + r.points, 0);

  const toggleRubric = (rid: string) => {
    const exists = prog.checkedRubricIds.includes(rid);
    const next = exists
      ? prog.checkedRubricIds.filter((id) => id !== rid)
      : [...prog.checkedRubricIds, rid];
    onUpdateEssay(current.id, {
      checkedRubricIds: next,
      mastered: next.length === current.rubric.length,
    });
  };

  // Highlight/Cloze keywords in sampleAnswer
  const renderClozeSample = () => {
    if (!clozeMode) {
      return <RichText text={current.sampleAnswer} />;
    }
    // Simple split on plain keywords (case-insensitive)
    const escaped = current.keywords
      .filter((k) => !k.includes('$') && !k.includes('='))
      .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (escaped.length === 0) {
      return (
        <div className="space-y-3">
          <p className="text-xs text-amber-500 font-semibold">
            Bấm từng thẻ từ khóa bên dưới để kiểm tra công thức / bước giải cốt lõi:
          </p>
          <div className="flex flex-wrap gap-2">
            {current.keywords.map((kw, i) => {
              const rev = Boolean(revealedKeywords[i]);
              return (
                <button
                  key={i}
                  onClick={() => setRevealedKeywords((p) => ({ ...p, [i]: !p[i] }))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    rev
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-indigo-500/15 border-dashed border-indigo-400 text-indigo-500'
                  }`}
                >
                  {rev ? <RichText text={kw} /> : `Ẩn bước #${i + 1} (Bấm soi)`}
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = current.sampleAnswer.split(regex);
    let kwCounter = 0;

    return (
      <span className="whitespace-pre-line leading-relaxed">
        {parts.map((part, idx) => {
          const isKw = escaped.some((e) => new RegExp(`^${e}$`, 'i').test(part));
          if (!isKw) return <React.Fragment key={idx}>{part}</React.Fragment>;
          const thisIdx = kwCounter++;
          const revealed = Boolean(revealedKeywords[thisIdx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() =>
                setRevealedKeywords((prev) => ({ ...prev, [thisIdx]: !prev[thisIdx] }))
              }
              className={`inline-block mx-0.5 px-2 py-0.5 rounded-lg text-xs font-bold border align-baseline transition cursor-pointer ${
                revealed
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-700 dark:text-emerald-200'
                  : 'bg-indigo-500/20 border-dashed border-indigo-400 text-transparent hover:bg-indigo-500/30 select-none relative'
              }`}
              title="Bấm để hiện/ẩn từ khóa ăn điểm"
            >
              {revealed ? part : `___ (${part.length} kí tự) ___`}
            </button>
          );
        })}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Essay Tabs */}
      <div className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BookMarked className="w-5 h-5 text-sky-500" />
              Luyện Tủ Tự Luận & Tự Chấm Biểu Điểm
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Tự gõ dàn ý nháp → Dùng chế độ <strong>Ẩn từ khóa</strong> để học thuộc ý chính → Tick từng ý biểu điểm để biết chắc chắn mình ăn bao nhiêu điểm!
            </p>
          </div>
        </div>

        {/* Essay Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {deck.essays.map((e) => {
            const ep = essayProgressMap[e.id];
            const pts = e.rubric
              .filter((r) => ep?.checkedRubricIds.includes(r.id))
              .reduce((s, r) => s + r.points, 0);
            const active = e.id === current.id;
            const full = pts >= e.maxPoints;
            return (
              <button
                key={e.id}
                onClick={() => {
                  setSelectedId(e.id);
                  setShowSample(false);
                  setClozeMode(false);
                  setRevealedKeywords({});
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {full && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                <span>Câu {e.number}</span>
                <span className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${active ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-700'}`}>
                  {pts.toFixed(2).replace(/\.00$/, '')}/{e.maxPoints}đ
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Question + Scratchpad + Answer */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-500/10 text-sky-600 dark:text-sky-300">
                Câu {current.number} ({current.maxPoints} điểm) • {current.topic}
              </span>
              <button
                onClick={() => speakVietnamese(`${current.question}. ${current.sampleAnswer}`)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-500 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" /> Nghe đọc bài mẫu
              </button>
            </div>

            <div className="text-base font-bold text-slate-900 dark:text-white leading-relaxed">
              <RichText text={current.question} />
            </div>

            {/* Cram Tip */}
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <span>
                <strong>Chiến thuật ăn trọn điểm:</strong> <RichText text={current.cramTip} />
              </span>
            </div>

            {/* Draft Area */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                <PenLine className="w-3.5 h-3.5 text-indigo-500" />
                Khung nháp dàn ý câu trả lời của bạn (tự động lưu):
              </label>
              <textarea
                rows={5}
                value={prog.draftText}
                onChange={(e) => onUpdateEssay(current.id, { draftText: e.target.value })}
                placeholder="Gõ nhanh các ý chính, nguyên nhân hoặc bài học bạn nhớ được trước khi mở đáp án chuẩn..."
                className="w-full rounded-2xl p-3.5 text-sm bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            {/* Reveal / Cloze Controls */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                onClick={() => {
                  setShowSample((v) => !v);
                  if (clozeMode) setClozeMode(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-500/20 cursor-pointer"
              >
                {showSample && !clozeMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showSample && !clozeMode ? 'Ẩn đáp án chuẩn' : 'Xem đáp án chuẩn chi tiết'}
              </button>

              <button
                onClick={() => {
                  setShowSample(true);
                  setClozeMode((v) => !v);
                  setRevealedKeywords({});
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  clozeMode
                    ? 'bg-violet-600 text-white border-violet-500'
                    : 'bg-violet-500/10 text-violet-600 dark:text-violet-300 border-violet-500/30 hover:bg-violet-500/20'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {clozeMode ? 'Đang ẩn từ khóa (Bấm chỗ trống để soi)' : 'Chế độ Ẩn từ khóa ăn điểm'}
              </button>
            </div>

            {showSample && (
              <div className="rounded-2xl bg-emerald-500/5 dark:bg-emerald-950/20 border border-emerald-500/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    {clozeMode ? '🧩 Bấm vào từng ô trống để kiểm tra trí nhớ' : '✅ Hướng dẫn giải & Đáp án chuẩn'}
                  </span>
                  {clozeMode && (
                    <button
                      onClick={() => {
                        const all: Record<number, boolean> = {};
                        for (let i = 0; i < 30; i++) all[i] = true;
                        setRevealedKeywords(all);
                      }}
                      className="text-xs font-bold text-indigo-500 hover:underline cursor-pointer"
                    >
                      Hiện tất cả từ khóa
                    </button>
                  )}
                </div>
                <div className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                  {renderClozeSample()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Self-Grading Rubric + Keywords */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Biểu Điểm Tự Chấm (Rubric)
              </h2>
              <span className="font-mono text-base font-extrabold text-emerald-500">
                {earnedPoints.toFixed(2).replace(/\.00$/, '')} / {current.maxPoints} đ
              </span>
            </div>

            <div className="space-y-2">
              {current.rubric.map((r) => {
                const checked = prog.checkedRubricIds.includes(r.id);
                return (
                  <button
                    key={r.id}
                    onClick={() => toggleRubric(r.id)}
                    className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
                      checked
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-slate-900 dark:text-white'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 text-xs leading-relaxed">
                      <RichText text={r.text} />
                    </div>
                    <span className="font-mono text-xs font-bold text-indigo-500 shrink-0">
                      +{r.points}đ
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Must-Have Keywords */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-extrabold text-slate-600 dark:text-slate-300 mb-2">
                🔑 Từ khóa bắt buộc phải có trong bài viết:
              </div>
              {clozeMode ? (
                <div className="rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2.5 text-xs text-slate-500">
                  🙈 Đã tạm ẩn từ khóa vì bạn đang bật <strong>Chế độ Ẩn từ khóa ăn điểm</strong>!
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {current.keywords.map((kw, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20"
                    >
                      <RichText text={kw} />
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
