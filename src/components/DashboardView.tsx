import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookMarked,
  Brain,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Flame,
  Gamepad2,
  Layers,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { AppTab, Deck, DeckProgressStore } from '../types/study';

interface DashboardViewProps {
  deck: Deck;
  allDecks: Deck[];
  progress: DeckProgressStore;
  analytics: {
    totalMCQs: number;
    masteredMCQs: number;
    learningMCQs: number;
    newMCQs: number;
    mistakeIds: string[];
    bookmarkedIds: string[];
    topicStats: Record<string, { total: number; mastered: number; mistakes: number }>;
    totalCheat: number;
    knownCheat: number;
    totalEssays: number;
    essayRubricChecked: number;
    essayRubricTotal: number;
    latestExam?: { score10: number; mcqCorrect: number; mcqTotal: number; completedAt: number };
    bestExam?: { score10: number };
    predictedScore: number;
    level: number;
    xpInLevel: number;
  };
  onNavigate: (tab: AppTab) => void;
  onSelectDeck: (deckId: string) => void;
  onResetProgress: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  deck,
  allDecks,
  progress,
  analytics,
  onNavigate,
  onSelectDeck,
  onResetProgress,
}) => {
  const cheatPct = analytics.totalCheat > 0 ? Math.round((analytics.knownCheat / analytics.totalCheat) * 100) : 100;
  const mcqPct = analytics.totalMCQs > 0 ? Math.round((analytics.masteredMCQs / analytics.totalMCQs) * 100) : 0;
  const essayPct =
    analytics.essayRubricTotal > 0
      ? Math.round((analytics.essayRubricChecked / analytics.essayRubricTotal) * 100)
      : 100;
  const examPassed = (analytics.bestExam?.score10 ?? 0) >= 8.0;

  // Recommend the smartest next step for a zero-prep crammer
  const nextStep: { title: string; subtitle: string; tab: AppTab } =
    cheatPct < 60
      ? {
          title:
            deck.subject === 'technology'
              ? 'Bước 1: Quét Phao Cứu Sinh & Từ Khóa (15 phút)'
              : deck.subject === 'geography'
                ? 'Bước 1: Quét Phao Cứu Sinh & Số Liệu (15 phút)'
                : 'Bước 1: Quét Phao Cứu Sinh & Mốc Năm (15 phút)',
          subtitle:
            deck.subject === 'technology'
              ? 'Chưa học gì thì ĐỪNG làm đề ngay! Quét nhanh Bảng từ khóa & đáp án OLM trước đã.'
              : deck.subject === 'geography'
                ? 'Chưa học gì thì ĐỪNG làm đề ngay! Quét nhanh Bảng số liệu & 12 thẻ Địa Lí cốt lõi trước đã.'
                : 'Chưa học gì thì ĐỪNG làm đề ngay! Quét nhanh Dòng thời gian 1940–1991 và 9 thẻ cốt lõi trước đã.',
          tab: 'cheatsheet',
        }
      : mcqPct < 80
        ? {
            title: 'Bước 2: Cày Học Thích Ứng — Learn Mode',
            subtitle: 'Hệ thống sẽ ép nhớ từng câu bạn sai cho tới khi đúng 2 lần liên tiếp.',
            tab: 'learn',
          }
        : analytics.totalEssays > 0 && essayPct < 80
          ? {
              title: 'Bước 3: Chốt Tủ Tự Luận Ăn Trọn Điểm',
              subtitle: 'Luyện ẩn từ khóa & tự chấm theo biểu điểm để không mất điểm oan.',
              tab: 'essay',
            }
          : {
              title: 'Bước 4: Vào Phòng Thi Thử Bấm Giờ (Azota)',
              subtitle: 'Trộn câu, trộn đáp án A-D, vượt mốc 8.5+ điểm là yên tâm đi ngủ!',
              tab: 'exam',
            };

  const stages = [
    {
      step: 'Chặng 1',
      duration: '15 phút',
      title: 'Quét Phao Cứu Sinh',
      desc: `Đã thuộc ${analytics.knownCheat}/${analytics.totalCheat} mục cốt lõi`,
      pct: cheatPct,
      done: cheatPct >= 80,
      tab: 'cheatsheet' as AppTab,
      icon: FileText,
      color: 'from-amber-500 to-orange-500',
    },
    {
      step: 'Chặng 2',
      duration: '25 phút',
      title: 'Ép Nhớ Trắc Nghiệm',
      desc: `Thành thạo ${analytics.masteredMCQs}/${analytics.totalMCQs} câu (còn ${analytics.mistakeIds.length} câu hay sai)`,
      pct: mcqPct,
      done: mcqPct >= 85,
      tab: 'learn' as AppTab,
      icon: Brain,
      color: 'from-indigo-500 to-violet-500',
    },
    {
      step: 'Chặng 3',
      duration: '20 phút',
      title: analytics.totalEssays > 0 ? 'Chốt Tủ Tự Luận' : 'Game Ghép Thẻ Tốc Độ',
      desc:
        analytics.totalEssays > 0
          ? `Đã nắm ${analytics.essayRubricChecked}/${analytics.essayRubricTotal} ý biểu điểm`
          : progress.bestMatchTimeSec
            ? `Kỷ lục ghép thẻ: ${progress.bestMatchTimeSec.toFixed(1)}s`
            : 'Chơi 2 ván để phản xạ cực nhanh',
      pct: analytics.totalEssays > 0 ? essayPct : progress.bestMatchTimeSec ? 100 : 0,
      done: analytics.totalEssays > 0 ? essayPct >= 80 : Boolean(progress.bestMatchTimeSec),
      tab: (analytics.totalEssays > 0 ? 'essay' : 'match') as AppTab,
      icon: analytics.totalEssays > 0 ? BookMarked : Gamepad2,
      color: 'from-sky-500 to-cyan-500',
    },
    {
      step: 'Chặng 4',
      duration: '30 phút',
      title: 'Thi Thử Bấm Giờ',
      desc: analytics.bestExam
        ? `Điểm cao nhất: ${analytics.bestExam.score10.toFixed(1)}/10 (${progress.examHistory.length} lần thi)`
        : 'Chưa thi thử lần nào — mục tiêu ≥ 8.0 điểm',
      pct: analytics.bestExam ? Math.min(100, Math.round((analytics.bestExam.score10 / 10) * 100)) : 0,
      done: examPassed,
      tab: 'exam' as AppTab,
      icon: ClipboardCheck,
      color: 'from-emerald-500 to-teal-500',
    },
  ];

  const scoreColor =
    analytics.predictedScore >= 8
      ? 'text-emerald-400'
      : analytics.predictedScore >= 6.5
        ? 'text-sky-400'
        : analytics.predictedScore >= 5
          ? 'text-amber-400'
          : 'text-rose-400';

  return (
    <div className="space-y-6">
      {/* Hero SOS Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-[#141d38] to-indigo-950 text-white p-6 sm:p-8 border border-indigo-500/25 shadow-2xl shadow-indigo-950/30">
        <div className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-24 w-64 h-64 rounded-full bg-sky-400/15 blur-3xl" />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-400/15 text-amber-300 border border-amber-400/30">
                <Flame className="w-3.5 h-3.5" /> CHẾ ĐỘ CẤP CỨU: MAI THI CHƯA HỌC GÌ
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-white/10 text-indigo-200 border border-white/10">
                {deck.badgeText}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
              {deck.title}
            </h1>
            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              {deck.description}
            </p>

            {/* Primary CTA */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onNavigate(nextStep.tab)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {nextStep.title}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigate('exam')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm border border-white/15 transition cursor-pointer"
              >
                <ClipboardCheck className="w-4 h-4" />
                Thi thử ngay
              </button>

              {analytics.mistakeIds.length > 0 && (
                <button
                  onClick={() => onNavigate('mistakes')}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold text-sm border border-rose-400/30 transition cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Gỡ {analytics.mistakeIds.length} câu đang sai
                </button>
              )}
            </div>
            <p className="text-xs text-indigo-200/80 pt-1">💡 Gợi ý AI cấp tốc: {nextStep.subtitle}</p>
          </div>

          {/* Right Predicted Score Gauge */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 p-5 text-center">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Dự đoán điểm thi lúc này
              </div>
              <div className={`text-5xl font-mono font-extrabold ${scoreColor}`}>
                {analytics.predictedScore.toFixed(1)}
                <span className="text-lg text-slate-400 font-normal">/10</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center pt-3 border-t border-white/10">
                <div>
                  <div className="text-lg font-mono font-bold text-white">
                    {analytics.masteredMCQs}/{analytics.totalMCQs}
                  </div>
                  <div className="text-[11px] text-slate-400">Thuộc TN</div>
                </div>
                <div>
                  <div className="text-lg font-mono font-bold text-amber-300">
                    {analytics.knownCheat}/{analytics.totalCheat}
                  </div>
                  <div className="text-[11px] text-slate-400">Phao nhớ</div>
                </div>
                <div>
                  <div className="text-lg font-mono font-bold text-emerald-300">
                    {analytics.bestExam ? analytics.bestExam.score10.toFixed(1) : '--'}
                  </div>
                  <div className="text-[11px] text-slate-400">Đỉnh thi thử</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Deck Switch Pills (So both Fake Physics and Attached History PDF are immediately obvious!) */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
            Bộ đề sẵn có:
          </span>
          {allDecks.map((d) => {
            const active = d.id === deck.id;
            return (
              <button
                key={d.id}
                onClick={() => onSelectDeck(d.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {d.shortTitle}
                <span className={`ml-1.5 px-1.5 py-0.5 rounded-md text-[10px] ${active ? 'bg-white/20' : 'bg-slate-200 dark:bg-slate-700'}`}>
                  {d.mcqs.length} TN{d.essays.length > 0 ? ` + ${d.essays.length} TL` : ''}
                </span>
              </button>
            );
          })}
        </div>

        <button
          onClick={() => {
            if (window.confirm('Đặt lại toàn bộ tiến độ học của bộ đề hiện tại về 0%?')) {
              onResetProgress();
            }
          }}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-rose-500 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset tiến độ đề này
        </button>
      </section>

      {/* 4-Stage 90-Minute Rescue Roadmap */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-500" />
            Lộ Trình Cấp Tốc 90 Phút (Zero → 8.5+)
          </h2>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Bấm từng chặng để học ngay
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {stages.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.step}
                onClick={() => onNavigate(s.tab)}
                className="group text-left rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/70 p-5 transition-all hover:-translate-y-0.5 shadow-sm hover:shadow-xl cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${s.color} text-white flex items-center justify-center shadow-lg`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {s.duration}
                      </span>
                      {s.done && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                    </div>
                  </div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-500">
                    {s.step}
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5 group-hover:text-indigo-500 transition">
                    {s.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                    {s.desc}
                  </p>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-[11px] font-mono font-semibold mb-1.5">
                    <span className="text-slate-500 dark:text-slate-400">Tiến độ</span>
                    <span className="text-slate-800 dark:text-slate-200">{s.pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${s.color} transition-all duration-500`}
                      style={{ width: `${s.pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Grid: Topic Mastery + Quick Shortcuts & Exam History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Topic Mastery */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-sky-500" />
              Bản Đồ Lỗ Hổng Kiến Thức Theo Chương
            </h2>
            <button
              onClick={() => onNavigate('flashcards')}
              className="text-xs font-semibold text-indigo-500 hover:underline cursor-pointer"
            >
              Ôn bằng Flashcard →
            </button>
          </div>

          <div className="space-y-4">
            {Object.entries(analytics.topicStats).map(([topic, stat]) => {
              const pct = stat.total > 0 ? Math.round((stat.mastered / stat.total) * 100) : 0;
              const barColor =
                pct >= 80
                  ? 'bg-emerald-500'
                  : pct >= 45
                    ? 'bg-sky-500'
                    : stat.mistakes > 0
                      ? 'bg-rose-500'
                      : 'bg-amber-500';
              return (
                <div key={topic}>
                  <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {topic}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {stat.mistakes > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-500">
                          {stat.mistakes} câu sai
                        </span>
                      )}
                      <span className="font-mono font-bold text-slate-600 dark:text-slate-300">
                        {stat.mastered}/{stat.total} ({pct}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${barColor} transition-all duration-500`}
                      style={{ width: `${Math.max(pct, 3)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Fun Modes + Exam History */}
        <section className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate('flashcards')}
              className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 hover:border-indigo-400 p-4 text-left transition cursor-pointer"
            >
              <Layers className="w-5 h-5 text-violet-500 mb-2" />
              <div className="font-bold text-sm text-slate-900 dark:text-white">Flashcard SRS</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Lật 3D + Đọc giọng Việt
              </div>
            </button>
            <button
              onClick={() => onNavigate('match')}
              className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 hover:border-emerald-400 p-4 text-left transition cursor-pointer"
            >
              <Gamepad2 className="w-5 h-5 text-emerald-500 mb-2" />
              <div className="font-bold text-sm text-slate-900 dark:text-white">Ghép Thẻ Tốc Độ</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {progress.bestMatchTimeSec
                  ? `Kỷ lục: ${progress.bestMatchTimeSec.toFixed(1)} giây`
                  : 'Chống buồn ngủ cực đã!'}
              </div>
            </button>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-amber-500" />
              Lịch Sử Thi Thử Gần Đây
            </h3>
            {progress.examHistory.length === 0 ? (
              <div className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-dashed border-slate-200 dark:border-slate-700">
                Bạn chưa làm bài thi thử nào. Hãy hoàn thành Chặng 1 & 2 rồi thử sức nhé!
              </div>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {progress.examHistory.slice(0, 5).map((attempt) => (
                  <div
                    key={attempt.id}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800 dark:text-slate-200">
                        {attempt.modeLabel}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {attempt.mcqCorrect}/{attempt.mcqTotal} câu đúng •{' '}
                        {Math.floor(attempt.durationSeconds / 60)}p{attempt.durationSeconds % 60}s
                      </div>
                    </div>
                    <span
                      className={`font-mono font-extrabold text-sm px-2.5 py-1 rounded-lg ${
                        attempt.score10 >= 8
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : attempt.score10 >= 5
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {attempt.score10.toFixed(1)}đ
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
