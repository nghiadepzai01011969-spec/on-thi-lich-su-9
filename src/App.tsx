import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Brain,
  ClipboardCheck,
  FileText,
  Gamepad2,
  Layers,
  LayoutDashboard,
} from 'lucide-react';
import { CheatSheetView } from './components/CheatSheetView';
import { DashboardView } from './components/DashboardView';
import { EssayTrainerView } from './components/EssayTrainerView';
import { FlashcardView } from './components/FlashcardView';
import { ImportDeckModal } from './components/ImportDeckModal';
import { LearnModeView } from './components/LearnModeView';
import { MatchGameView } from './components/MatchGameView';
import { MistakesView } from './components/MistakesView';
import { MockExamView } from './components/MockExamView';
import { PomodoroDrawer } from './components/PomodoroDrawer';
import { TopBar } from './components/TopBar';
import { useStudyStore } from './hooks/useStudyStore';
import type { AppTab } from './types/study';
import { playTone, setAmbientNoise } from './utils/sound';

const POMODORO_DURATIONS: Record<'sprint' | 'classic' | 'break', number> = {
  sprint: 15 * 60,
  classic: 25 * 60,
  break: 5 * 60,
};

export function App() {
  const store = useStudyStore();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [learnInitialFilter, setLearnInitialFilter] = useState<'all' | 'unmastered' | 'mistakes'>('all');
  const [importOpen, setImportOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Pomodoro & Ambient Focus Sound state
  const [pomodoroOpen, setPomodoroOpen] = useState(false);
  const [pomoMode, setPomoMode] = useState<'sprint' | 'classic' | 'break'>('sprint');
  const [pomoSec, setPomoSec] = useState<number>(POMODORO_DURATIONS.sprint);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [ambientOn, setAmbientOn] = useState(false);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = window.setInterval(() => {
      setPomoSec((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          playTone('alarm', store.state.soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [pomoRunning, store.state.soundEnabled]);

  useEffect(() => {
    return () => {
      setAmbientNoise(false);
    };
  }, []);

  const handleToggleAmbient = () => {
    setAmbientOn((prev) => {
      const next = !prev;
      setAmbientNoise(next);
      return next;
    });
  };

  const handleSelectPomoMode = (mode: 'sprint' | 'classic' | 'break') => {
    setPomoMode(mode);
    setPomoSec(POMODORO_DURATIONS[mode]);
    setPomoRunning(false);
  };

  const pomoFormatted = `${String(Math.floor(pomoSec / 60)).padStart(2, '0')}:${String(
    pomoSec % 60,
  ).padStart(2, '0')}`;

  const navigateTo = (tab: AppTab, opts?: { learnFilter?: 'all' | 'unmastered' | 'mistakes' }) => {
    if (opts?.learnFilter) {
      setLearnInitialFilter(opts.learnFilter);
    } else if (tab === 'learn') {
      setLearnInitialFilter('all');
    }
    setActiveTab(tab);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: {
    id: AppTab;
    label: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeTone?: 'rose' | 'indigo' | 'emerald';
  }[] = [
    {
      id: 'dashboard',
      label: 'Lộ Trình Cấp Tốc',
      sub: 'SOS 90 phút',
      icon: LayoutDashboard,
    },
    {
      id: 'cheatsheet',
      label: 'Phao Cứu Sinh',
      sub:
        store.activeDeck.subject === 'technology'
          ? 'Từ khóa & Đáp án OLM'
          : store.activeDeck.subject === 'geography'
            ? 'Số liệu & Địa danh'
            : 'Timeline 1940–1991',
      icon: FileText,
      badge: `${store.analytics.knownCheat}/${store.analytics.totalCheat}`,
      badgeTone: 'indigo',
    },
    {
      id: 'flashcards',
      label: 'Flashcard SRS',
      sub: 'Lật 3D • Anki',
      icon: Layers,
    },
    {
      id: 'learn',
      label: 'Học Thích Ứng',
      sub: 'Ép nhớ • Combo',
      icon: Brain,
      badge: `${store.analytics.masteredMCQs}/${store.analytics.totalMCQs}`,
      badgeTone: 'emerald',
    },
    {
      id: 'match',
      label: 'Ghép Thẻ Tốc Độ',
      sub: 'Game chống ngủ',
      icon: Gamepad2,
    },
    {
      id: 'essay',
      label: 'Tủ Tự Luận',
      sub: 'Biểu điểm Rubric',
      icon: BookMarked,
      badge: store.activeDeck.essays.length > 0 ? store.activeDeck.essays.length : undefined,
      badgeTone: 'indigo',
    },
    {
      id: 'exam',
      label: 'Phòng Thi Thử',
      sub: 'Bấm giờ Azota',
      icon: ClipboardCheck,
    },
    {
      id: 'mistakes',
      label: 'Sổ Tay Lỗi Sai',
      sub: 'Diệt câu hay nhầm',
      icon: AlertTriangle,
      badge: store.analytics.mistakeIds.length > 0 ? store.analytics.mistakeIds.length : undefined,
      badgeTone: 'rose',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#090d1a] text-slate-900 dark:text-slate-100">
      <TopBar
        decks={store.allDecks}
        activeDeck={store.activeDeck}
        onSelectDeck={(id) => {
          store.setActiveDeckId(id);
          setActiveTab('dashboard');
        }}
        onOpenImport={() => setImportOpen(true)}
        examTargetISO={store.state.examTargetISO}
        onChangeExamTarget={store.setExamTargetISO}
        xp={store.state.xp}
        level={store.analytics.level}
        streak={store.state.currentStreak}
        soundEnabled={store.state.soundEnabled}
        onToggleSound={store.toggleSound}
        theme={store.state.theme}
        onToggleTheme={store.toggleTheme}
        pomodoroOpen={pomodoroOpen}
        pomodoroRunning={pomoRunning}
        pomodoroTimeText={pomoFormatted}
        onTogglePomodoro={() => setPomodoroOpen((v) => !v)}
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((v) => !v)}
      />

      <PomodoroDrawer
        open={pomodoroOpen}
        onClose={() => setPomodoroOpen(false)}
        mode={pomoMode}
        secondsLeft={pomoSec}
        running={pomoRunning}
        ambientOn={ambientOn}
        onSelectMode={handleSelectPomoMode}
        onToggleRun={() => setPomoRunning((r) => !r)}
        onReset={() => {
          setPomoRunning(false);
          setPomoSec(POMODORO_DURATIONS[pomoMode]);
        }}
        onToggleAmbient={handleToggleAmbient}
      />

      <div className="flex-1 flex max-w-[1440px] w-full mx-auto">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:flex flex-col w-64 shrink-0 border-r border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-[#0c1222]/60 p-3.5 gap-1.5">
          <div className="px-3 pt-1 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Chế độ ôn thi
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-white' : 'text-slate-400 group-hover:text-indigo-500'
                    }`}
                  />
                  <div className="min-w-0 leading-tight">
                    <div className="text-xs font-bold truncate">{item.label}</div>
                    <div
                      className={`text-[10px] truncate ${
                        active ? 'text-indigo-100' : 'text-slate-400'
                      }`}
                    >
                      {item.sub}
                    </div>
                  </div>
                </div>

                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                      active
                        ? 'bg-white/20 text-white'
                        : item.badgeTone === 'rose'
                          ? 'bg-rose-500/15 text-rose-500'
                          : item.badgeTone === 'emerald'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-indigo-500/10 text-indigo-500 dark:text-indigo-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* XP Level Card at sidebar bottom */}
          <div className="mt-auto pt-4">
            <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700 dark:text-slate-200">
                  Cấp độ {store.analytics.level}
                </span>
                <span className="font-mono text-indigo-500">{store.analytics.xpInLevel}/150 XP</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-500"
                  style={{ width: `${Math.round((store.analytics.xpInLevel / 150) * 100)}%` }}
                />
              </div>
              <div className="text-[10px] text-slate-500">
                Kỷ lục chuỗi đúng: <strong className="text-orange-500">{store.state.bestStreak}</strong> câu liên tiếp
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="no-print fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setMobileNavOpen(false)}
            />
            <div className="relative w-72 max-w-[85vw] bg-white dark:bg-[#0c1222] border-r border-slate-200 dark:border-slate-800 p-4 space-y-1.5 overflow-y-auto z-10">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 px-2 pb-2">
                Chế độ ôn thi
              </div>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 text-xs font-bold">
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/15">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Workspace Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          {activeTab === 'dashboard' && (
            <DashboardView
              deck={store.activeDeck}
              allDecks={store.allDecks}
              progress={store.deckProgress}
              analytics={store.analytics}
              onNavigate={(tab) => navigateTo(tab)}
              onSelectDeck={(id) => store.setActiveDeckId(id)}
              onResetProgress={() => store.resetDeckProgress(store.activeDeck.id)}
            />
          )}

          {activeTab === 'cheatsheet' && (
            <CheatSheetView
              deck={store.activeDeck}
              knownIds={store.deckProgress.cheatKnownIds}
              flaggedIds={store.deckProgress.cheatFlaggedIds}
              onToggleKnown={store.toggleCheatKnown}
              onToggleFlagged={store.toggleCheatFlagged}
            />
          )}

          {activeTab === 'flashcards' && (
            <FlashcardView
              deck={store.activeDeck}
              getQProgress={store.getQProgress}
              soundEnabled={store.state.soundEnabled}
              onRate={store.rateFlashcard}
              onToggleBookmark={store.toggleBookmark}
            />
          )}

          {activeTab === 'learn' && (
            <LearnModeView
              deck={store.activeDeck}
              getQProgress={store.getQProgress}
              mistakeIds={store.analytics.mistakeIds}
              soundEnabled={store.state.soundEnabled}
              initialFilter={learnInitialFilter}
              onAnswer={store.recordMCQAnswer}
              onToggleBookmark={store.toggleBookmark}
            />
          )}

          {activeTab === 'match' && (
            <MatchGameView
              deck={store.activeDeck}
              bestTimeSec={store.deckProgress.bestMatchTimeSec}
              soundEnabled={store.state.soundEnabled}
              onRecordTime={store.recordMatchTime}
            />
          )}

          {activeTab === 'essay' && (
            <EssayTrainerView
              deck={store.activeDeck}
              essayProgressMap={store.deckProgress.essays}
              onUpdateEssay={store.updateEssayProgress}
            />
          )}

          {activeTab === 'exam' && (
            <MockExamView
              deck={store.activeDeck}
              mistakeIds={store.analytics.mistakeIds}
              soundEnabled={store.state.soundEnabled}
              onCompleteExam={store.recordExamAttempt}
              onReviewMistakesInLearn={() => navigateTo('learn', { learnFilter: 'mistakes' })}
            />
          )}

          {activeTab === 'mistakes' && (
            <MistakesView
              deck={store.activeDeck}
              mistakeIds={store.analytics.mistakeIds}
              bookmarkedIds={store.analytics.bookmarkedIds}
              getQProgress={store.getQProgress}
              onMarkResolved={store.markMistakeResolved}
              onToggleBookmark={store.toggleBookmark}
              onSaveNote={store.setQuestionNote}
              onPracticeMistakes={() => navigateTo('learn', { learnFilter: 'mistakes' })}
            />
          )}
        </main>
      </div>

      <ImportDeckModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        activeDeck={store.activeDeck}
        customDecks={store.state.customDecks}
        onAddDeck={(deck) => {
          store.addCustomDeck(deck);
          setActiveTab('dashboard');
        }}
        onDeleteCustomDeck={store.deleteCustomDeck}
      />
    </div>
  );
}

export default App;
