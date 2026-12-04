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
  const [session, setSession] = useState(null); // { title, words }

  // Unlock iOS Safari speech synthesis on first user gesture
  useEffect(() => {
    return initSpeechUnlock();
  }, []);

  // Sync dark/light class & theme-color meta tag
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

  const handleStartDay = useCallback((dayNum) => {
    const dayMeta = DAYS.find((d) => d.day === dayNum);
    const words = getWordsForDay(dayNum);
    setState((prev) => {
      const filtered = prev.recentDays.filter((d) => d !== dayNum);
      return {
        ...prev,
        recentDays: [...filtered, dayNum].slice(-2),
      };
    });
    setSession({
      title: `Day ${dayNum} · ${dayMeta?.title || ''}`,
      words,
    });
  }, []);

  const handleStartReviewTwoDays = useCallback(() => {
    const targetDays =
      state.recentDays.length >= 2
        ? state.recentDays.slice(-2)
        : state.recentDays.length === 1
          ? [state.recentDays[0], state.recentDays[0] === 1 ? 2 : state.recentDays[0] - 1]
          : [1, 2];

    const uniqueDays = Array.from(new Set(targetDays)).sort((a, b) => a - b);
    const words = shuffleArray(uniqueDays.flatMap((d) => getWordsForDay(d)));
    setSession({
      title: `复习 Day ${uniqueDays.join(' & ')}`,
      words,
    });
  }, [state.recentDays]);

  const handleStartWrongBook = useCallback(() => {
    const words = state.wrongIds
      .map((id) => WORD_BY_ID[id])
      .filter(Boolean);
    if (words.length === 0) return;
    setSession({
      title: '错题本专项练',
      words: shuffleArray(words),
    });
  }, [state.wrongIds]);

  const handleResetProgress = useCallback(() => {
    setState((prev) => resetProgressState(prev));
  }, []);

  return (
    <div className="app-shell">
      {session ? (
        <StudyView
          title={session.title}
          initialWords={session.words}
          state={state}
          onBack={() => setSession(null)}
          onToggleTheme={handleToggleTheme}
          onToggleAccent={handleToggleAccent}
          onMarkMastered={handleMarkMastered}
          onMarkWrong={handleMarkWrong}
          onRecordCheckIn={handleRecordCheckIn}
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
