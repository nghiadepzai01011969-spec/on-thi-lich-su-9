import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flag,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { Deck, ExamAttempt, MCQQuestion } from '../types/study';
import { RichText } from '../utils/mathRender';
import { playTone } from '../utils/sound';

interface MockExamViewProps {
  deck: Deck;
  mistakeIds: string[];
  soundEnabled: boolean;
  onCompleteExam: (attempt: ExamAttempt) => void;
  onReviewMistakesInLearn: () => void;
}

interface PreparedQuestion {
  original: MCQQuestion;
  displayOptions: string[];
  /** Index inside displayOptions that matches original.correctIndex */
  displayCorrectIndex: number;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export const MockExamView: React.FC<MockExamViewProps> = ({
  deck,
  mistakeIds,
  soundEnabled,
  onCompleteExam,
  onReviewMistakesInLearn,
}) => {
  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup');

  // Config
  const [minutes, setMinutes] = useState<number>(deck.defaultExamMinutes);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [onlyMistakes, setOnlyMistakes] = useState(false);

  // Exam Runtime
  const [questions, setQuestions] = useState<PreparedQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [activeIdx, setActiveIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAtMs, setStartedAtMs] = useState(0);

  // Result state
  const [lastAttempt, setLastAttempt] = useState<ExamAttempt | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'wrong' | 'flagged'>('wrong');

  useEffect(() => {
    setPhase('setup');
    setMinutes(deck.defaultExamMinutes);
    setOnlyMistakes(false);
  }, [deck.id, deck.defaultExamMinutes]);

  const startExam = () => {
    let pool = onlyMistakes && mistakeIds.length > 0
      ? deck.mcqs.filter((q) => mistakeIds.includes(q.id))
      : [...deck.mcqs];

    if (shuffleQuestions) {
      pool = [...pool].sort(() => Math.random() - 0.5);
    }

    const prepared: PreparedQuestion[] = pool.map((q) => {
      const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctIndex }));
      const finalOpts = shuffleOptions ? [...indexed].sort(() => Math.random() - 0.5) : indexed;
      return {
        original: q,
        displayOptions: finalOpts.map((o) => o.text),
        displayCorrectIndex: finalOpts.findIndex((o) => o.isCorrect),
      };
    });

    setQuestions(prepared);
    setAnswers({});
    setFlagged({});
    setActiveIdx(0);
    setSecondsLeft(minutes * 60);
    setStartedAtMs(Date.now());
    setPhase('running');
  };

  const submitExam = () => {
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
    let correct = 0;
    const wrongIds: string[] = [];
    const topicBreakdown: Record<string, { correct: number; total: number }> = {};

    questions.forEach((pq) => {
      const t = pq.original.topic;
      if (!topicBreakdown[t]) topicBreakdown[t] = { correct: 0, total: 0 };
      topicBreakdown[t].total += 1;

      const chosen = answers[pq.original.id];
      if (chosen === pq.displayCorrectIndex) {
        correct += 1;
        topicBreakdown[t].correct += 1;
      } else {
        wrongIds.push(pq.original.id);
      }
    });

    const score10 =
      questions.length > 0 ? Math.round((correct / questions.length) * 100) / 10 : 0;

    const attempt: ExamAttempt = {
      id: `exam-${Date.now()}`,
      deckId: deck.id,
      completedAt: Date.now(),
      score10,
      mcqCorrect: correct,
      mcqTotal: questions.length,
      durationSeconds,
      wrongQuestionIds: wrongIds,
      topicBreakdown,
      modeLabel: onlyMistakes ? 'Đề chữa lỗi sai' : `Thi thử ${minutes}p`,
    };

    setLastAttempt(attempt);
    onCompleteExam(attempt);
    setReviewFilter(wrongIds.length > 0 ? 'wrong' : 'all');
    setPhase('result');
    playTone(score10 >= 8 ? 'complete' : 'alarm', soundEnabled);

    if (score10 >= 8) {
      confetti({ particleCount: 95, spread: 75, origin: { y: 0.6 } });
    }
  };

  // Countdown tick
  useEffect(() => {
    if (phase !== 'running' || minutes === 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, minutes]);

  // Auto-submit when timer reaches 0
  useEffect(() => {
    if (phase === 'running' && minutes > 0 && secondsLeft === 0) {
      submitExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, phase, minutes]);

  const answeredCount = Object.keys(answers).length;
  const formattedTime = useMemo(() => {
    if (minutes === 0) return 'Không giới hạn';
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [minutes, secondsLeft]);

  // SETUP SCREEN
  if (phase === 'setup') {
    return (
      <div className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-emerald-500/25">
            <ClipboardCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Phòng Thi Thử Áp Lực (Chuẩn Azota)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Mô phỏng phòng thi thật: bấm giờ đếm ngược, trộn mã đề, xáo trộn đáp án A–D, cắm cờ xem lại và phân tích lỗ hổng từng chương ngay sau khi nộp bài!
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Timer Choice */}
          <div>
            <label className="text-xs font-bold text-slate-600 dark:text-slate-300 block mb-2">
              Thời gian làm bài:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[15, 30, 45, 0].map((m) => (
                <button
                  key={m}
                  onClick={() => setMinutes(m)}
                  className={`py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    minutes === m
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m === 0 ? 'Không giờ' : `${m} phút`}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 text-xs">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <Shuffle className="w-4 h-4 text-indigo-500" />
                Xáo trộn thứ tự câu hỏi (chống học vẹt số câu)
              </span>
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-500" />
                Xáo trộn đáp án A / B / C / D (chống học vẹt chữ cái)
              </span>
              <input
                type="checkbox"
                checked={shuffleOptions}
                onChange={(e) => setShuffleOptions(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
            </label>
            {mistakeIds.length > 0 && (
              <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="font-semibold text-rose-500 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Chỉ thi lại {mistakeIds.length} câu đang nằm trong Sổ Tay Lỗi Sai
                </span>
                <input
                  type="checkbox"
                  checked={onlyMistakes}
                  onChange={(e) => setOnlyMistakes(e.target.checked)}
                  className="w-4 h-4 accent-rose-500"
                />
              </label>
            )}
          </div>
        </div>

        <button
          onClick={startExam}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-extrabold text-sm shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-2 cursor-pointer transition"
        >
          <Play className="w-4 h-4 fill-white" />
          BẮT ĐẦU LÀM BÀI THI ({onlyMistakes && mistakeIds.length > 0 ? mistakeIds.length : deck.mcqs.length} CÂU)
        </button>
      </div>
    );
  }

  // RUNNING EXAM ROOM
  if (phase === 'running') {
    const pq = questions[activeIdx];
    const urgent = minutes > 0 && secondsLeft <= 180;

    return (
      <div className="space-y-4">
        {/* Top Exam Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 px-5 py-3 shadow-sm">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono text-sm font-extrabold border ${
                urgent
                  ? 'bg-rose-500/15 border-rose-500 text-rose-500 animate-pulse'
                  : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-600 dark:text-indigo-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              {formattedTime}
            </span>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Đã làm: <strong className="text-emerald-500">{answeredCount}</strong>/{questions.length} câu
            </span>
          </div>

          <button
            onClick={() => {
              const unanswered = questions.length - answeredCount;
              if (
                unanswered === 0 ||
                window.confirm(`Bạn vẫn còn ${unanswered} câu chưa chọn đáp án. Chắc chắn nộp bài chứ?`)
              ) {
                submitExam();
              }
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            Nộp bài & Chấm điểm
          </button>
        </div>

        {/* Exam Body + Navigator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Active Question */}
          <div className="lg:col-span-8 rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-lg text-xs font-extrabold bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                Câu {activeIdx + 1} / {questions.length} • {pq.original.topic}
              </span>
              <button
                onClick={() =>
                  setFlagged((p) => ({ ...p, [pq.original.id]: !p[pq.original.id] }))
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  flagged[pq.original.id]
                    ? 'bg-amber-500 text-white border-amber-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                {flagged[pq.original.id] ? 'Đã cắm cờ xem lại' : 'Cắm cờ phân vân'}
              </button>
            </div>

            <div className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
              <RichText text={pq.original.question} />
            </div>

            <div className="space-y-2.5">
              {pq.displayOptions.map((optText, oIdx) => {
                const selected = answers[pq.original.id] === oIdx;
                return (
                  <button
                    key={oIdx}
                    onClick={() => {
                      setAnswers((prev) => ({ ...prev, [pq.original.id]: oIdx }));
                      playTone('flip', soundEnabled);
                    }}
                    className={`w-full text-left flex items-center gap-3.5 px-4 py-3.5 rounded-2xl border text-sm font-medium transition cursor-pointer ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-500/20'
                        : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 hover:border-indigo-400'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center font-mono font-extrabold text-xs ${
                        selected
                          ? 'bg-white/20 text-white'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {LETTERS[oIdx]}
                    </span>
                    <span className="flex-1 leading-relaxed">
                      <RichText text={optText} />
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                disabled={activeIdx === 0}
                className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                ← Câu trước
              </button>
              <button
                onClick={() => setActiveIdx((i) => Math.min(questions.length - 1, i + 1))}
                disabled={activeIdx >= questions.length - 1}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
              >
                Câu tiếp theo →
              </button>
            </div>
          </div>

          {/* Right Question Sheet Navigator */}
          <div className="lg:col-span-4 rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 h-fit space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Phiếu Tô Đáp Án ({answeredCount}/{questions.length})
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((item, i) => {
                const isDone = answers[item.original.id] !== undefined;
                const isFlag = Boolean(flagged[item.original.id]);
                const isCurrent = i === activeIdx;
                return (
                  <button
                    key={item.original.id}
                    onClick={() => setActiveIdx(i)}
                    className={`relative h-10 rounded-xl font-mono text-xs font-bold border transition cursor-pointer ${
                      isCurrent
                        ? 'ring-2 ring-indigo-500 border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-200'
                        : isDone
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {i + 1}
                    {isFlag && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white dark:border-slate-900" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Đã làm
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700 inline-block" /> Chưa làm
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Cắm cờ
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // RESULT SCREEN
  if (!lastAttempt) return null;
  const gradeLabel =
    lastAttempt.score10 >= 9
      ? 'Xuất sắc! Đủ trình đi ngủ ngon giấc 🏆'
      : lastAttempt.score10 >= 8
        ? 'Giỏi! Vượt ngưỡng an toàn ngày mai 🎉'
        : lastAttempt.score10 >= 6.5
          ? 'Khá ổn — Gỡ nốt mấy câu sai là lên 9+!'
          : 'Báo động đỏ — Cần ôn ngay các câu vừa sai!';

  const reviewedList = questions.filter((pq) => {
    const isWrong = answers[pq.original.id] !== pq.displayCorrectIndex;
    const isFlag = Boolean(flagged[pq.original.id]);
    if (reviewFilter === 'wrong') return isWrong;
    if (reviewFilter === 'flagged') return isFlag;
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Score Summary */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-[#131d38] to-indigo-950 text-white p-6 sm:p-8 border border-indigo-500/30 shadow-2xl">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-5 text-center md:text-left">
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-300">
              KẾT QUẢ BÀI THI THỬ
            </div>
            <div
              className={`text-6xl font-mono font-extrabold mt-1 ${
                lastAttempt.score10 >= 8
                  ? 'text-emerald-400'
                  : lastAttempt.score10 >= 6.5
                    ? 'text-sky-400'
                    : lastAttempt.score10 >= 5
                      ? 'text-amber-400'
                      : 'text-rose-400'
              }`}
            >
              {lastAttempt.score10.toFixed(1)}
              <span className="text-2xl text-slate-400">/10</span>
            </div>
            <p className="text-sm font-semibold text-slate-200 mt-2">{gradeLabel}</p>
            <div className="text-xs text-slate-400 mt-1">
              Đúng {lastAttempt.mcqCorrect}/{lastAttempt.mcqTotal} câu • Thời gian:{' '}
              {Math.floor(lastAttempt.durationSeconds / 60)}p {lastAttempt.durationSeconds % 60}s
            </div>
          </div>

          <div className="md:col-span-7 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Phân tích điểm theo từng chương:
            </div>
            {Object.entries(lastAttempt.topicBreakdown).map(([t, st]) => {
              const p = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
              return (
                <div key={t}>
                  <div className="flex justify-between text-xs mb-1">
                    <span>{t}</span>
                    <span className="font-mono font-bold">
                      {st.correct}/{st.total} ({p}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        p >= 80 ? 'bg-emerald-400' : p >= 50 ? 'bg-amber-400' : 'bg-rose-400'
                      }`}
                      style={{ width: `${p}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="flex flex-wrap gap-2.5 pt-3">
              {lastAttempt.wrongQuestionIds.length > 0 && (
                <button
                  onClick={onReviewMistakesInLearn}
                  className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-extrabold cursor-pointer shadow-lg shadow-rose-500/25"
                >
                  🔥 Ôn ngay {lastAttempt.wrongQuestionIds.length} câu vừa sai trong Learn Mode
                </button>
              )}
              <button
                onClick={() => setPhase('setup')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Thi đề trộn mới
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Answer Key Review */}
      <div className="rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            Chi tiết bài làm & Lời giải
          </h2>
          <div className="flex items-center gap-1.5 text-xs font-bold">
            {(
              [
                ['wrong', `Câu sai (${lastAttempt.wrongQuestionIds.length})`],
                ['flagged', 'Đã cắm cờ'],
                ['all', `Tất cả (${questions.length})`],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setReviewFilter(k)}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                  reviewFilter === k
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {reviewedList.length === 0 ? (
          <div className="py-8 text-center text-sm text-emerald-500 font-bold">
            Không có câu nào trong bộ lọc này! 🎉
          </div>
        ) : (
          <div className="space-y-3">
            {reviewedList.map((pq) => {
              const chosen = answers[pq.original.id];
              const isCorrect = chosen === pq.displayCorrectIndex;
              return (
                <div
                  key={pq.original.id}
                  className={`rounded-2xl p-4 border space-y-2.5 ${
                    isCorrect
                      ? 'bg-emerald-500/5 border-emerald-500/25'
                      : 'bg-rose-500/5 border-rose-500/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      <span className="text-indigo-500 mr-1.5">Câu {pq.original.number}.</span>
                      <RichText text={pq.original.question} />
                    </div>
                    {isCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-900/70">
                      <span className="text-slate-500">Bạn chọn: </span>
                      <strong className={isCorrect ? 'text-emerald-500' : 'text-rose-500'}>
                        {chosen !== undefined ? (
                          <RichText text={`${LETTERS[chosen]}. ${pq.displayOptions[chosen]}`} />
                        ) : (
                          'Bỏ trống'
                        )}
                      </strong>
                    </div>
                    <div className="px-3 py-2 rounded-xl bg-emerald-500/10">
                      <span className="text-slate-500 dark:text-slate-300">Đáp án đúng: </span>
                      <strong className="text-emerald-600 dark:text-emerald-300">
                        <RichText
                          text={`${LETTERS[pq.displayCorrectIndex]}. ${pq.displayOptions[pq.displayCorrectIndex]}`}
                        />
                      </strong>
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    <strong>Giải thích:</strong> <RichText text={pq.original.explanation} />
                    <span className="block mt-1 text-indigo-500 dark:text-indigo-300">
                      💡 <strong>Mẹo nhớ:</strong> <RichText text={pq.original.mnemonic} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
