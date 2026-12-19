import React, { useCallback, useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Gamepad2, RotateCcw, Trophy, Zap } from 'lucide-react';
import type { Deck } from '../types/study';
import { RichText } from '../utils/mathRender';
import { playTone } from '../utils/sound';

interface MatchGameViewProps {
  deck: Deck;
  bestTimeSec?: number;
  soundEnabled: boolean;
  onRecordTime: (sec: number) => void;
}

interface Tile {
  uid: string;
  pairId: string;
  side: 'front' | 'back';
  text: string;
}

export const MatchGameView: React.FC<MatchGameViewProps> = ({
  deck,
  bestTimeSec,
  soundEnabled,
  onRecordTime,
}) => {
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [wrongUids, setWrongUids] = useState<string[]>([]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [penaltyMs, setPenaltyMs] = useState(0);
  const [status, setStatus] = useState<'ready' | 'playing' | 'won'>('ready');
  const [isNewRecord, setIsNewRecord] = useState(false);

  const initRound = useCallback(() => {
    const candidates = deck.mcqs.filter((q) => q.matchFront && q.matchBack);
    const source = candidates.length >= 6 ? candidates : deck.mcqs;
    const picked = [...source].sort(() => Math.random() - 0.5).slice(0, Math.min(6, source.length));

    const created: Tile[] = [];
    picked.forEach((q) => {
      created.push({
        uid: `${q.id}-f`,
        pairId: q.id,
        side: 'front',
        text: q.matchFront ?? (q.question.length > 68 ? q.question.slice(0, 68) + '…' : q.question),
      });
      created.push({
        uid: `${q.id}-b`,
        pairId: q.id,
        side: 'back',
        text: q.matchBack ?? q.options[q.correctIndex],
      });
    });

    setTiles(created.sort(() => Math.random() - 0.5));
    setSelectedUid(null);
    setMatchedPairIds([]);
    setWrongUids([]);
    setElapsedMs(0);
    setPenaltyMs(0);
    setIsNewRecord(false);
    setStatus('playing');
  }, [deck]);

  useEffect(() => {
    setStatus('ready');
    setTiles([]);
  }, [deck.id]);

  useEffect(() => {
    if (status !== 'playing') return;
    const start = performance.now();
    const id = window.setInterval(() => {
      setElapsedMs(performance.now() - start);
    }, 60);
    return () => window.clearInterval(id);
  }, [status]);

  const totalSec = (elapsedMs + penaltyMs) / 1000;

  const handleTileClick = (tile: Tile) => {
    if (status !== 'playing' || matchedPairIds.includes(tile.pairId) || wrongUids.length > 0) return;

    if (!selectedUid) {
      setSelectedUid(tile.uid);
      playTone('flip', soundEnabled);
      return;
    }

    if (selectedUid === tile.uid) {
      setSelectedUid(null);
      return;
    }

    const first = tiles.find((t) => t.uid === selectedUid);
    if (!first) return;

    if (first.pairId === tile.pairId && first.side !== tile.side) {
      const nextMatched = [...matchedPairIds, tile.pairId];
      setMatchedPairIds(nextMatched);
      setSelectedUid(null);
      playTone('correct', soundEnabled);

      if (nextMatched.length * 2 >= tiles.length) {
        const finalSec = Math.round(((elapsedMs + penaltyMs) / 1000) * 10) / 10;
        setStatus('won');
        playTone('complete', soundEnabled);
        const beatRecord = bestTimeSec === undefined || finalSec < bestTimeSec;
        setIsNewRecord(beatRecord);
        onRecordTime(finalSec);
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      }
    } else {
      // Mismatch penalty +1.5s
      playTone('wrong', soundEnabled);
      setWrongUids([first.uid, tile.uid]);
      setPenaltyMs((p) => p + 1500);
      setSelectedUid(null);
      window.setTimeout(() => setWrongUids([]), 420);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 px-5 py-4">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-emerald-500" />
            Game Ghép Thẻ Tốc Độ (Quizlet Match)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Ghép nhanh 6 cặp Câu hỏi / Mốc năm ↔ Sự kiện / Đáp án! Ghép nhầm bị cộng phạt +1.5 giây.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {bestTimeSec !== undefined && (
            <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-mono font-bold flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" />
              Kỷ lục: {bestTimeSec.toFixed(1)}s
            </div>
          )}
          <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-mono text-base font-extrabold text-indigo-600 dark:text-indigo-300 min-w-[82px] text-center">
            {totalSec.toFixed(1)}s
          </div>
          {status === 'playing' && (
            <button
              onClick={initRound}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-500 cursor-pointer"
              title="Chơi ván mới"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Ready State */}
      {status === 'ready' && (
        <div className="rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
            <Zap className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Sẵn sàng đánh thức não bộ?
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Bấm chọn 1 thẻ <span className="text-indigo-500 font-bold">Câu hỏi / Mốc năm</span> rồi bấm thẻ <span className="text-emerald-500 font-bold">Đáp án / Sự kiện</span> tương ứng để làm biến mất chúng thật nhanh!
          </p>
          <button
            onClick={initRound}
            className="px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-sm shadow-xl shadow-emerald-500/25 cursor-pointer transition"
          >
            BẮT ĐẦU ĐẾM GIỜ!
          </button>
        </div>
      )}

      {/* Playing Grid */}
      {status === 'playing' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {tiles.map((tile) => {
            const isMatched = matchedPairIds.includes(tile.pairId);
            const isSelected = selectedUid === tile.uid;
            const isWrong = wrongUids.includes(tile.uid);

            return (
              <button
                key={tile.uid}
                disabled={isMatched}
                onClick={() => handleTileClick(tile)}
                className={`min-h-[120px] p-3.5 rounded-2xl border text-xs sm:text-sm font-semibold leading-snug transition-all flex flex-col items-center justify-center text-center cursor-pointer ${
                  isMatched
                    ? 'opacity-0 scale-90 pointer-events-none'
                    : isWrong
                      ? 'bg-rose-500/20 border-rose-500 text-rose-600 dark:text-rose-200 animate-shake'
                      : isSelected
                        ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-500/30 -translate-y-0.5'
                        : tile.side === 'front'
                          ? 'bg-white dark:bg-[#11192e] border-slate-200 dark:border-slate-700/80 hover:border-indigo-400 text-slate-800 dark:text-slate-100'
                          : 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/70 hover:border-sky-400 text-slate-900 dark:text-sky-100'
                }`}
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                    isSelected
                      ? 'text-indigo-200'
                      : tile.side === 'front'
                        ? 'text-indigo-500'
                        : 'text-emerald-500'
                  }`}
                >
                  {tile.side === 'front' ? 'Hỏi' : 'Đáp'}
                </span>
                <RichText text={tile.text} />
              </button>
            );
          })}
        </div>
      )}

      {/* Win Screen */}
      {status === 'won' && (
        <div className="rounded-3xl bg-white dark:bg-[#11192e] border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center mx-auto">
            <Trophy className="w-9 h-9" />
          </div>
          {isNewRecord && (
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/20 text-amber-500 text-xs font-extrabold">
              🏆 KỶ LỤC CÁ NHÂN MỚI!
            </span>
          )}
          <h2 className="text-3xl font-mono font-extrabold text-emerald-500">
            {totalSec.toFixed(1)} giây
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {penaltyMs > 0
              ? `(Đã bao gồm +${(penaltyMs / 1000).toFixed(1)}s phạt do ghép nhầm)`
              : 'Tuyệt đối không ghép nhầm lần nào! (+40 XP)'}
          </p>
          <button
            onClick={initRound}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-500/25 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Chơi ván mới phá kỷ lục
          </button>
        </div>
      )}
    </div>
  );
};
