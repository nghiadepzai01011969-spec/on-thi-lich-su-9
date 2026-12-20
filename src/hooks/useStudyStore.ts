import { useEffect, useMemo, useState } from 'react';
import { GEOGRAPHY_DECK } from '../data/geographyDeck';
import { HISTORY_DECK } from '../data/historyDeck';
import { TECHNOLOGY_DECK } from '../data/technologyDeck';
import type {
  Deck,
  DeckProgressStore,
  EssayProgress,
  ExamAttempt,
  GlobalStudyState,
  QuestionProgress,
} from '../types/study';

const STORAGE_KEY = 'captoc_edu_sudi9_v3';

function getDefaultTomorrowExamISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(7, 30, 0, 0);
  // Format local datetime-local friendly string YYYY-MM-DDTHH:mm
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function createEmptyDeckProgress(): DeckProgressStore {
  return {
    questions: {},
    essays: {},
    cheatKnownIds: [],
    cheatFlaggedIds: [],
    examHistory: [],
  };
}

function getDefaultState(): GlobalStudyState {
  return {
    activeDeckId: TECHNOLOGY_DECK.id,
    customDecks: [],
    progressByDeck: {},
    xp: 0,
    bestStreak: 0,
    currentStreak: 0,
    soundEnabled: true,
    theme: 'dark',
    examTargetISO: getDefaultTomorrowExamISO(),
  };
}

function loadState(): GlobalStudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw) as Partial<GlobalStudyState>;
    return {
      ...getDefaultState(),
      ...parsed,
      customDecks: Array.isArray(parsed.customDecks) ? parsed.customDecks : [],
      progressByDeck: parsed.progressByDeck ?? {},
    };
  } catch {
    return getDefaultState();
  }
}

export function useStudyStore() {
  const [state, setState] = useState<GlobalStudyState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota issues
    }
  }, [state]);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const allDecks: Deck[] = useMemo(
    () => [TECHNOLOGY_DECK, GEOGRAPHY_DECK, HISTORY_DECK, ...state.customDecks],
    [state.customDecks],
  );

  const activeDeck: Deck = useMemo(
    () => allDecks.find((d) => d.id === state.activeDeckId) ?? TECHNOLOGY_DECK,
    [allDecks, state.activeDeckId],
  );

  const deckProgress: DeckProgressStore = useMemo(
    () => state.progressByDeck[activeDeck.id] ?? createEmptyDeckProgress(),
    [state.progressByDeck, activeDeck.id],
  );

  const updateActiveDeckProgress = (updater: (prev: DeckProgressStore) => DeckProgressStore, xpGain = 0, streakUpdate?: 'hit' | 'miss') => {
    setState((prev) => {
      const current = prev.progressByDeck[activeDeck.id] ?? createEmptyDeckProgress();
      const nextDeckProg = updater(current);
      const nextStreak =
        streakUpdate === 'hit'
          ? prev.currentStreak + 1
          : streakUpdate === 'miss'
            ? 0
            : prev.currentStreak;
      return {
        ...prev,
        xp: prev.xp + xpGain,
        currentStreak: nextStreak,
        bestStreak: Math.max(prev.bestStreak, nextStreak),
        progressByDeck: {
          ...prev.progressByDeck,
          [activeDeck.id]: nextDeckProg,
        },
      };
    });
  };

  const getQProgress = (qId: string): QuestionProgress => {
    return (
      deckProgress.questions[qId] ?? {
        status: 'new',
        correctCount: 0,
        wrongCount: 0,
        streak: 0,
        srsLevel: 0,
      }
    );
  };

  const recordMCQAnswer = (qId: string, isCorrect: boolean) => {
    updateActiveDeckProgress(
      (prev) => {
        const cur: QuestionProgress = prev.questions[qId] ?? {
          status: 'new',
          correctCount: 0,
          wrongCount: 0,
          streak: 0,
          srsLevel: 0,
        };
        const nextStreak = isCorrect ? cur.streak + 1 : 0;
        const nextStatus =
          isCorrect && nextStreak >= 2 ? 'mastered' : 'learning';
        const nextSrs = isCorrect ? Math.min(4, cur.srsLevel + 1) : 1;
        return {
          ...prev,
          questions: {
            ...prev.questions,
            [qId]: {
              ...cur,
              status: nextStatus,
              correctCount: cur.correctCount + (isCorrect ? 1 : 0),
              wrongCount: cur.wrongCount + (isCorrect ? 0 : 1),
              streak: nextStreak,
              srsLevel: nextSrs,
              lastReviewedAt: Date.now(),
            },
          },
        };
      },
      isCorrect ? 15 : 2,
      isCorrect ? 'hit' : 'miss',
    );
  };

  const rateFlashcard = (qId: string, rating: 'again' | 'hard' | 'good' | 'easy') => {
    const isPositive = rating === 'good' || rating === 'easy';
    updateActiveDeckProgress(
      (prev) => {
        const cur: QuestionProgress = prev.questions[qId] ?? {
          status: 'new',
          correctCount: 0,
          wrongCount: 0,
          streak: 0,
          srsLevel: 0,
        };
        const nextStatus =
          rating === 'easy'
            ? 'mastered'
            : rating === 'good' && cur.streak >= 1
              ? 'mastered'
              : 'learning';
        const nextSrs =
          rating === 'again' ? 1 : rating === 'hard' ? 2 : rating === 'good' ? 3 : 4;
        return {
          ...prev,
          questions: {
            ...prev.questions,
            [qId]: {
              ...cur,
              status: nextStatus,
              correctCount: cur.correctCount + (isPositive ? 1 : 0),
              wrongCount: cur.wrongCount + (rating === 'again' ? 1 : 0),
              streak: isPositive ? cur.streak + 1 : 0,
              srsLevel: nextSrs,
              lastReviewedAt: Date.now(),
            },
          },
        };
      },
      rating === 'easy' ? 15 : rating === 'good' ? 10 : 4,
      rating === 'again' ? 'miss' : 'hit',
    );
  };

  const toggleBookmark = (qId: string) => {
    updateActiveDeckProgress((prev) => {
      const cur: QuestionProgress = prev.questions[qId] ?? {
        status: 'new',
        correctCount: 0,
        wrongCount: 0,
        streak: 0,
        srsLevel: 0,
      };
      return {
        ...prev,
        questions: {
          ...prev.questions,
          [qId]: {
            ...cur,
            bookmarked: !cur.bookmarked,
          },
        },
      };
    });
  };

  const setQuestionNote = (qId: string, note: string) => {
    updateActiveDeckProgress((prev) => {
      const cur: QuestionProgress = prev.questions[qId] ?? {
        status: 'new',
        correctCount: 0,
        wrongCount: 0,
        streak: 0,
        srsLevel: 0,
      };
      return {
        ...prev,
        questions: {
          ...prev.questions,
          [qId]: {
            ...cur,
            note,
          },
        },
      };
    });
  };

  const markMistakeResolved = (qId: string) => {
    updateActiveDeckProgress(
      (prev) => {
        const cur: QuestionProgress = prev.questions[qId] ?? {
          status: 'learning',
          correctCount: 1,
          wrongCount: 0,
          streak: 2,
          srsLevel: 4,
        };
        return {
          ...prev,
          questions: {
            ...prev.questions,
            [qId]: {
              ...cur,
              status: 'mastered',
              wrongCount: 0,
              streak: Math.max(2, cur.streak),
              srsLevel: 4,
            },
          },
        };
      },
      10,
    );
  };

  const toggleCheatKnown = (itemId: string) => {
    updateActiveDeckProgress((prev) => {
      const exists = prev.cheatKnownIds.includes(itemId);
      const cheatKnownIds = exists
        ? prev.cheatKnownIds.filter((id) => id !== itemId)
        : [...prev.cheatKnownIds, itemId];
      // If marked known, unflag it automatically
      const cheatFlaggedIds = exists
        ? prev.cheatFlaggedIds
        : prev.cheatFlaggedIds.filter((id) => id !== itemId);
      return { ...prev, cheatKnownIds, cheatFlaggedIds };
    }, 5);
  };

  const toggleCheatFlagged = (itemId: string) => {
    updateActiveDeckProgress((prev) => {
      const exists = prev.cheatFlaggedIds.includes(itemId);
      const cheatFlaggedIds = exists
        ? prev.cheatFlaggedIds.filter((id) => id !== itemId)
        : [...prev.cheatFlaggedIds, itemId];
      const cheatKnownIds = exists
        ? prev.cheatKnownIds
        : prev.cheatKnownIds.filter((id) => id !== itemId);
      return { ...prev, cheatFlaggedIds, cheatKnownIds };
    });
  };

  const updateEssayProgress = (essayId: string, patch: Partial<EssayProgress>) => {
    updateActiveDeckProgress((prev) => {
      const cur: EssayProgress = prev.essays[essayId] ?? {
        checkedRubricIds: [],
        draftText: '',
        mastered: false,
      };
      return {
        ...prev,
        essays: {
          ...prev.essays,
          [essayId]: {
            ...cur,
            ...patch,
          },
        },
      };
    }, 3);
  };

  const recordMatchTime = (seconds: number) => {
    updateActiveDeckProgress(
      (prev) => ({
        ...prev,
        bestMatchTimeSec:
          prev.bestMatchTimeSec === undefined
            ? seconds
            : Math.min(prev.bestMatchTimeSec, seconds),
      }),
      40,
    );
  };

  const recordExamAttempt = (attempt: ExamAttempt) => {
    updateActiveDeckProgress(
      (prev) => {
        const nextQuestions = { ...prev.questions };
        for (const qId of attempt.wrongQuestionIds) {
          const cur: QuestionProgress = nextQuestions[qId] ?? {
            status: 'learning',
            correctCount: 0,
            wrongCount: 0,
            streak: 0,
            srsLevel: 1,
          };
          nextQuestions[qId] = {
            ...cur,
            status: 'learning',
            wrongCount: cur.wrongCount + 1,
            streak: 0,
            srsLevel: 1,
            lastReviewedAt: Date.now(),
          };
        }
        return {
          ...prev,
          questions: nextQuestions,
          examHistory: [attempt, ...prev.examHistory].slice(0, 20),
        };
      },
      Math.round(attempt.score10 * 10),
    );
  };

  const setActiveDeckId = (deckId: string) => {
    setState((prev) => ({ ...prev, activeDeckId: deckId }));
  };

  const addCustomDeck = (deck: Deck) => {
    setState((prev) => ({
      ...prev,
      customDecks: [deck, ...prev.customDecks],
      activeDeckId: deck.id,
    }));
  };

  const deleteCustomDeck = (deckId: string) => {
    setState((prev) => {
      const remaining = prev.customDecks.filter((d) => d.id !== deckId);
      const nextActive = prev.activeDeckId === deckId ? TECHNOLOGY_DECK.id : prev.activeDeckId;
      return {
        ...prev,
        customDecks: remaining,
        activeDeckId: nextActive,
      };
    });
  };

  const resetDeckProgress = (deckId: string) => {
    setState((prev) => ({
      ...prev,
      progressByDeck: {
        ...prev.progressByDeck,
        [deckId]: createEmptyDeckProgress(),
      },
    }));
  };

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const toggleSound = () => {
    setState((prev) => ({
      ...prev,
      soundEnabled: !prev.soundEnabled,
    }));
  };

  const setExamTargetISO = (iso: string) => {
    setState((prev) => ({ ...prev, examTargetISO: iso }));
  };

  // Derived analytics for activeDeck
  const analytics = useMemo(() => {
    const totalMCQs = activeDeck.mcqs.length;
    let masteredMCQs = 0;
    let learningMCQs = 0;
    const mistakeIds: string[] = [];
    const bookmarkedIds: string[] = [];

    const topicStats: Record<string, { total: number; mastered: number; mistakes: number }> = {};
    for (const t of activeDeck.topics) {
      topicStats[t] = { total: 0, mastered: 0, mistakes: 0 };
    }

    for (const q of activeDeck.mcqs) {
      if (!topicStats[q.topic]) topicStats[q.topic] = { total: 0, mastered: 0, mistakes: 0 };
      topicStats[q.topic].total += 1;

      const p = deckProgress.questions[q.id];
      if (p) {
        if (p.status === 'mastered') {
          masteredMCQs += 1;
          topicStats[q.topic].mastered += 1;
        } else if (p.status === 'learning') {
          learningMCQs += 1;
        }
        if (p.wrongCount > 0 && p.status !== 'mastered') {
          mistakeIds.push(q.id);
          topicStats[q.topic].mistakes += 1;
        }
        if (p.bookmarked) {
          bookmarkedIds.push(q.id);
        }
      }
    }

    const totalCheat = activeDeck.cheatSheet.length;
    const knownCheat = deckProgress.cheatKnownIds.filter((id) =>
      activeDeck.cheatSheet.some((c) => c.id === id),
    ).length;

    const totalEssays = activeDeck.essays.length;
    let essayRubricChecked = 0;
    let essayRubricTotal = 0;
    for (const e of activeDeck.essays) {
      essayRubricTotal += e.rubric.length;
      const ep = deckProgress.essays[e.id];
      if (ep) {
        essayRubricChecked += ep.checkedRubricIds.length;
      }
    }

    const latestExam = deckProgress.examHistory[0];
    const bestExam = deckProgress.examHistory.reduce<ExamAttempt | undefined>(
      (best, cur) => (!best || cur.score10 > best.score10 ? cur : best),
      undefined,
    );

    // Predicted exam score (out of 10) combining mastery + cheat + essays + latest exam
    const mcqRatio = totalMCQs > 0 ? (masteredMCQs + learningMCQs * 0.45) / totalMCQs : 0;
    const cheatRatio = totalCheat > 0 ? knownCheat / totalCheat : 0.5;
    const essayRatio = essayRubricTotal > 0 ? essayRubricChecked / essayRubricTotal : mcqRatio;
    const basePrediction = (mcqRatio * 0.55 + essayRatio * 0.25 + cheatRatio * 0.2) * 10;
    const predictedScore = latestExam
      ? Math.min(10, Math.round((basePrediction * 0.5 + latestExam.score10 * 0.5) * 10) / 10)
      : Math.min(10, Math.round(Math.max(2.0, basePrediction) * 10) / 10);

    const level = Math.floor(state.xp / 150) + 1;
    const xpInLevel = state.xp % 150;

    return {
      totalMCQs,
      masteredMCQs,
      learningMCQs,
      newMCQs: totalMCQs - masteredMCQs - learningMCQs,
      mistakeIds,
      bookmarkedIds,
      topicStats,
      totalCheat,
      knownCheat,
      totalEssays,
      essayRubricChecked,
      essayRubricTotal,
      latestExam,
      bestExam,
      predictedScore,
      level,
      xpInLevel,
    };
  }, [activeDeck, deckProgress, state.xp]);

  return {
    state,
    allDecks,
    activeDeck,
    deckProgress,
    analytics,
    getQProgress,
    recordMCQAnswer,
    rateFlashcard,
    toggleBookmark,
    setQuestionNote,
    markMistakeResolved,
    toggleCheatKnown,
    toggleCheatFlagged,
    updateEssayProgress,
    recordMatchTime,
    recordExamAttempt,
    setActiveDeckId,
    addCustomDeck,
    deleteCustomDeck,
    resetDeckProgress,
    toggleTheme,
    toggleSound,
    setExamTargetISO,
  };
}
