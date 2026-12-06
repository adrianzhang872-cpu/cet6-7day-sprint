import React, { useCallback, useEffect, useState } from 'react';
import HomeView from './components/HomeView';
import StudyView from './components/StudyView';
import { DAYS, WORD_BY_ID, getWordsForDay } from './data/vocab';
import {
  getTodayKey,
  loadState,
  resetProgressState,
  saveState,
} from './utils/storage';
import { initSpeechUnlock } from './utils/speech';

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [session, setSession] = useState(null);

  useEffect(() => {
    return initSpeechUnlock();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        state.theme === 'dark' ? '#0B0F1A' : '#F5F6FA'
      );
    }
    saveState(state);
  }, [state]);

  const handleToggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const handleToggleAccent = useCallback(() => {
    setState((prev) => ({
      ...prev,
      accent: prev.accent === 'US' ? 'UK' : 'US',
    }));
  }, []);

  const handleMarkMastered = useCallback((wordId) => {
    setState((prev) => {
      const masteredSet = new Set(prev.masteredIds);
      masteredSet.add(wordId);
      const wrongIds = prev.wrongIds.filter((id) => id !== wordId);
      return {
        ...prev,
        masteredIds: Array.from(masteredSet),
        wrongIds,
      };
    });
  }, []);

  const handleMarkWrong = useCallback((wordId) => {
    setState((prev) => {
      const wrongSet = new Set(prev.wrongIds);
      wrongSet.add(wordId);
      return {
        ...prev,
        wrongIds: Array.from(wrongSet),
      };
    });
  }, []);

  const handleRecordCheckIn = useCallback(() => {
    const today = getTodayKey();
    setState((prev) => {
      if (prev.checkIns.includes(today)) return prev;
      return {
        ...prev,
        checkIns: [...prev.checkIns, today],
      };
    });
  }, []);

  const handleSaveDraft = useCallback((sessionKey, draft) => {
    if (!sessionKey) return;
    setState((prev) => ({
      ...prev,
      drafts: {
        ...(prev.drafts || {}),
        [sessionKey]: draft,
      },
    }));
  }, []);

  const handleClearDraft = useCallback((sessionKey) => {
    if (!sessionKey) return;
    setState((prev) => {
      if (!prev.drafts || !(sessionKey in prev.drafts)) return prev;
      const nextDrafts = { ...prev.drafts };
      delete nextDrafts[sessionKey];
      return {
        ...prev,
        drafts: nextDrafts,
      };
    });
  }, []);

  const handleStartDay = useCallback(
    (dayNum) => {
      const dayMeta = DAYS.find((d) => d.day === dayNum);
      const sessionKey = `day-${dayNum}`;
      const baseTitle = `Day ${dayNum} · ${dayMeta?.title || ''}`;

      setState((prev) => {
        const filtered = prev.recentDays.filter((d) => d !== dayNum);
        return {
          ...prev,
          recentDays: [...filtered, dayNum].slice(-2),
        };
      });

      const draft = state.drafts?.[sessionKey];
      if (
        draft &&
        Array.isArray(draft.queueIds) &&
        draft.index < draft.queueIds.length
      ) {
        const draftWords = draft.queueIds
          .map((id) => WORD_BY_ID[id])
          .filter(Boolean);
        if (draftWords.length > 0 && draft.index < draftWords.length) {
          setSession({
            sessionKey,
            title: baseTitle,
            words: draftWords,
            initialIndex: draft.index,
            initialMode: draft.mode || 'flashcard',
            initialStats: draft.stats || { known: 0, wrong: 0 },
          });
          return;
        }
      }

      const allDayWords = getWordsForDay(dayNum);
      const masteredSet = new Set(state.masteredIds);
      const unmastered = allDayWords.filter((w) => !masteredSet.has(w.id));

      if (unmastered.length > 0) {
        setSession({
          sessionKey,
          title: baseTitle,
          words: unmastered,
          initialIndex: 0,
          initialMode: 'flashcard',
          initialStats: { known: 0, wrong: 0 },
        });
      } else {
        setSession({
          sessionKey,
          title: `${baseTitle}（复习）`,
          words: allDayWords,
          initialIndex: 0,
          initialMode: 'flashcard',
          initialStats: { known: 0, wrong: 0 },
        });
      }
    },
    [state.drafts, state.masteredIds]
  );

  const handleStartReviewTwoDays = useCallback(() => {
    const targetDays =
      state.recentDays.length >= 2
        ? state.recentDays.slice(-2)
        : state.recentDays.length === 1
          ? [state.recentDays[0], state.recentDays[0] === 1 ? 2 : state.recentDays[0] - 1]
          : [1, 2];

    const uniqueDays = Array.from(new Set(targetDays)).sort((a, b) => a - b);
    const sessionKey = `review-${uniqueDays.join('-')}`;
    const baseTitle = `复习 Day ${uniqueDays.join(' & ')}`;

    const draft = state.drafts?.[sessionKey];
    if (
      draft &&
      Array.isArray(draft.queueIds) &&
      draft.index < draft.queueIds.length
    ) {
      const draftWords = draft.queueIds
        .map((id) => WORD_BY_ID[id])
        .filter(Boolean);
      if (draftWords.length > 0 && draft.index < draftWords.length) {
        setSession({
          sessionKey,
          title: baseTitle,
          words: draftWords,
          initialIndex: draft.index,
          initialMode: draft.mode || 'flashcard',
          initialStats: draft.stats || { known: 0, wrong: 0 },
        });
        return;
      }
    }

    const words = shuffleArray(uniqueDays.flatMap((d) => getWordsForDay(d)));
    setSession({
      sessionKey,
      title: baseTitle,
      words,
      initialIndex: 0,
      initialMode: 'flashcard',
      initialStats: { known: 0, wrong: 0 },
    });
  }, [state.recentDays, state.drafts]);

  const handleStartWrongBook = useCallback(() => {
    const words = state.wrongIds
      .map((id) => WORD_BY_ID[id])
      .filter(Boolean);
    if (words.length === 0) return;
    setSession({
      sessionKey: 'wrong-book',
      title: '错题本专项练',
      words: shuffleArray(words),
      initialIndex: 0,
      initialMode: 'flashcard',
      initialStats: { known: 0, wrong: 0 },
    });
  }, [state.wrongIds]);

  const handleResetProgress = useCallback(() => {
    setState((prev) => resetProgressState(prev));
  }, []);

  return (
    <div className="app-shell">
      {session ? (
        <StudyView
          key={session.sessionKey}
          sessionKey={session.sessionKey}
          title={session.title}
          initialWords={session.words}
          initialIndex={session.initialIndex}
          initialMode={session.initialMode}
          initialStats={session.initialStats}
          state={state}
          onBack={() => setSession(null)}
          onToggleTheme={handleToggleTheme}
          onToggleAccent={handleToggleAccent}
          onMarkMastered={handleMarkMastered}
          onMarkWrong={handleMarkWrong}
          onRecordCheckIn={handleRecordCheckIn}
          onSaveDraft={handleSaveDraft}
          onClearDraft={handleClearDraft}
        />
      ) : (
        <HomeView
          state={state}
          onToggleTheme={handleToggleTheme}
          onToggleAccent={handleToggleAccent}
          onStartDay={handleStartDay}
          onStartReviewTwoDays={handleStartReviewTwoDays}
          onStartWrongBook={handleStartWrongBook}
          onResetProgress={handleResetProgress}
        />
      )}
    </div>
  );
}
