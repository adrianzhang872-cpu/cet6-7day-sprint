import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Volume2,
  Eye,
  EyeOff,
  Sun,
  Moon,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  Send,
} from 'lucide-react';
import { ALL_WORDS } from '../data/vocab';
import { speakWord, stopSpeech } from '../utils/speech';
import { matchChineseMeaning } from '../utils/matching';

const MODES = [
  { id: 'flashcard', label: '闪卡流' },
  { id: 'quiz', label: '四选一' },
  { id: 'recall', label: '默写自测' },
];

function buildQuizOptions(currentWord) {
  const pool = ALL_WORDS.filter((w) => w.id !== currentWord.id);
  const distractors = [];
  const usedMeanings = new Set([currentWord.meaning]);

  while (distractors.length < 3 && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    const candidate = pool.splice(idx, 1)[0];
    if (!usedMeanings.has(candidate.meaning)) {
      usedMeanings.add(candidate.meaning);
      distractors.push(candidate);
    }
  }

  const options = [
    { id: currentWord.id, meaning: currentWord.meaning, isCorrect: true },
    ...distractors.map((d) => ({
      id: d.id,
      meaning: d.meaning,
      isCorrect: false,
    })),
  ];

  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

export default function StudyView({
  sessionKey,
  title,
  initialWords,
  initialIndex = 0,
  initialMode = 'flashcard',
  initialStats = { known: 0, wrong: 0 },
  state,
  onBack,
  onToggleTheme,
  onToggleAccent,
  onMarkMastered,
  onMarkWrong,
  onRecordCheckIn,
  onSaveDraft,
  onClearDraft,
}) {
  const [mode, setMode] = useState(initialMode);
  const [queue, setQueue] = useState(() => [...initialWords]);
  const [index, setIndex] = useState(initialIndex);
  const [sessionStats, setSessionStats] = useState(initialStats);

  // Flashcard state
  const [showExample, setShowExample] = useState(true);
  const [flashExpanded, setFlashExpanded] = useState(false);

  // Quiz state
  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [quizLocked, setQuizLocked] = useState(false);

  // Recall state
  const [recallInput, setRecallInput] = useState('');
  const [recallResult, setRecallResult] = useState(null); // null | 'correct' | 'wrong' | 'self'

  const currentWord = queue[index] || null;
  const isFinished = index >= queue.length;

  const quizOptions = useMemo(() => {
    if (!currentWord || mode !== 'quiz') return [];
    return buildQuizOptions(currentWord);
  }, [currentWord, mode, index]);

  // Reset card-level UI whenever index or mode changes
  useEffect(() => {
    setFlashExpanded(false);
    setSelectedOptionId(null);
    setQuizLocked(false);
    setRecallInput('');
    setRecallResult(null);
  }, [index, mode]);

  // Auto-speak in quiz mode when a new word appears
  useEffect(() => {
    if (mode === 'quiz' && currentWord && !isFinished) {
      const timer = setTimeout(() => {
        speakWord(currentWord.word, state.accent);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [mode, currentWord, isFinished, state.accent]);

  // Stop speech when leaving study view
  useEffect(() => {
    return () => stopSpeech();
  }, []);

  // Persist session draft so user can resume mid-round anytime
  useEffect(() => {
    if (!sessionKey) return;
    if (isFinished) {
      onClearDraft?.(sessionKey);
    } else if (queue.length > 0) {
      onSaveDraft?.(sessionKey, {
        queueIds: queue.map((w) => w.id),
        index,
        mode,
        stats: sessionStats,
      });
    }
  }, [sessionKey, queue, index, mode, sessionStats, isFinished, onSaveDraft, onClearDraft]);

  // Record check-in when session finishes
  useEffect(() => {
    if (isFinished && queue.length > 0) {
      onRecordCheckIn();
    }
  }, [isFinished, queue.length, onRecordCheckIn]);

  const advanceNext = () => {
    stopSpeech();
    setIndex((prev) => prev + 1);
  };

  const insertWordLater = (word, offsetMin = 3, offsetMax = 5) => {
    setQueue((prev) => {
      const next = [...prev];
      const offset =
        offsetMin + Math.floor(Math.random() * (offsetMax - offsetMin + 1));
      const insertAt = Math.min(index + 1 + offset, next.length);
      next.splice(insertAt, 0, word);
      return next;
    });
  };

  const appendWordToEnd = (word) => {
    setQueue((prev) => [...prev, word]);
  };

  // --- Mode 1: Flashcard Handlers ---
  const handleFlashKnown = () => {
    if (!currentWord) return;
    onMarkMastered(currentWord.id);
    setSessionStats((s) => ({ ...s, known: s.known + 1 }));
    advanceNext();
  };

  const handleFlashFuzzyOrUnknown = () => {
    if (!currentWord) return;
    onMarkWrong(currentWord.id);
    setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
    insertWordLater(currentWord, 3, 5);
    setFlashExpanded(true);
    speakWord(currentWord.word, state.accent);
  };

  // --- Mode 2: Quiz Handlers ---
  const handleSelectQuizOption = (opt) => {
    if (quizLocked || !currentWord) return;
    setSelectedOptionId(opt.id);
    setQuizLocked(true);

    if (opt.isCorrect) {
      onMarkMastered(currentWord.id);
      setSessionStats((s) => ({ ...s, known: s.known + 1 }));
      setTimeout(() => {
        advanceNext();
      }, 550);
    } else {
      onMarkWrong(currentWord.id);
      setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
      appendWordToEnd(currentWord);
    }
  };

  // --- Mode 3: Recall Handlers ---
  const handleRecallSubmit = (e) => {
    e.preventDefault();
    if (!currentWord || recallResult) return;
    const isCorrect = matchChineseMeaning(recallInput, currentWord.meaning);
    if (isCorrect) {
      onMarkMastered(currentWord.id);
      setSessionStats((s) => ({ ...s, known: s.known + 1 }));
      setRecallResult('correct');
    } else {
      onMarkWrong(currentWord.id);
      setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
      insertWordLater(currentWord, 3, 5);
      setRecallResult('wrong');
    }
  };

  const handleSelfReveal = () => {
    if (!currentWord) return;
    setRecallResult('self');
    speakWord(currentWord.word, state.accent);
  };

  const handleSelfGrade = (remembered) => {
    if (!currentWord) return;
    if (remembered) {
      onMarkMastered(currentWord.id);
      setSessionStats((s) => ({ ...s, known: s.known + 1 }));
    } else {
      onMarkWrong(currentWord.id);
      setSessionStats((s) => ({ ...s, wrong: s.wrong + 1 }));
      insertWordLater(currentWord, 3, 5);
    }
    advanceNext();
  };

  const handleRestartSession = () => {
    setQueue([...initialWords]);
    setIndex(0);
    setSessionStats({ known: 0, wrong: 0 });
  };

  const progressPct =
    queue.length > 0 ? Math.min(100, Math.round((index / queue.length) * 100)) : 100;

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-4 pb-6 pt-3">
      {/* Top Navigation */}
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            stopSpeech();
            onBack();
          }}
          className="glass-card flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>首页</span>
        </button>

        <div className="min-w-0 text-center">
          <div className="truncate text-xs font-bold">{title}</div>
          <div
            className="text-[11px] tabular-nums"
            style={{ color: 'var(--text-secondary)' }}
          >
            {Math.min(index + 1, queue.length)} / {queue.length}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleAccent}
            className="glass-card rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition active:scale-95"
          >
            {state.accent === 'US' ? '美' : '英'}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="切换主题"
            className="glass-card flex h-7 w-7 items-center justify-center rounded-full transition active:scale-95"
          >
            {state.theme === 'dark' ? (
              <Sun className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
            ) : (
              <Moon className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
            )}
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div
        className="mt-3 h-1.5 w-full overflow-hidden rounded-full"
        style={{ background: 'rgba(148, 163, 184, 0.16)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${progressPct}%`,
            background:
              'linear-gradient(90deg, var(--accent-gold), var(--accent-mint))',
          }}
        />
      </div>

      {/* Mode Switcher */}
      {!isFinished && (
        <div className="glass-card mt-3 grid grid-cols-3 gap-1 rounded-2xl p-1">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className="rounded-xl py-1.5 text-xs font-semibold transition"
                style={
                  active
                    ? {
                        background: 'var(--accent-gold-soft)',
                        color: 'var(--accent-gold)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
              >
                {m.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Area */}
      <main className="mt-4 flex flex-1 flex-col justify-between">
        {isFinished ? (
          <div className="glass-card-elevated my-auto rounded-3xl p-6 text-center animate-fade-up">
            <div
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
              style={{
                background: 'var(--accent-mint-soft)',
                color: 'var(--accent-mint)',
              }}
            >
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-extrabold">本轮冲刺完成！</h2>
            <p
              className="mt-1.5 text-sm"
              style={{ color: 'var(--text-secondary)' }}
            >
              今日打卡已自动记录，继续保持冲刺节奏
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="glass-card rounded-2xl p-3">
                <div
                  className="text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  本轮掌握
                </div>
                <div
                  className="mt-1 text-2xl font-bold"
                  style={{ color: 'var(--accent-mint)' }}
                >
                  {sessionStats.known}
                </div>
              </div>
              <div className="glass-card rounded-2xl p-3">
                <div
                  className="text-xs"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  需巩固次数
                </div>
                <div
                  className="mt-1 text-2xl font-bold"
                  style={{ color: 'var(--accent-gold)' }}
                >
                  {sessionStats.wrong}
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleRestartSession}
                className="glass-card flex items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-semibold transition active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span>再刷一遍</span>
              </button>
              <button
                type="button"
                onClick={onBack}
                className="rounded-2xl py-3 text-sm font-bold text-slate-950 transition active:scale-95"
                style={{ background: 'var(--accent-mint)' }}
              >
                返回首页
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* MODE 1: FLASHCARD */}
            {mode === 'flashcard' && currentWord && (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="glass-card-elevated flex flex-1 flex-col justify-center rounded-3xl p-6 animate-fade-up">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        background: 'var(--accent-gold-soft)',
                        color: 'var(--accent-gold)',
                      }}
                    >
                      {currentWord.pos}
                    </span>

                    <button
                      type="button"
                      onClick={() => setShowExample((v) => !v)}
                      className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition active:scale-95"
                      style={{
                        color: 'var(--text-secondary)',
                        background: 'rgba(148, 163, 184, 0.12)',
                      }}
                    >
                      {showExample ? (
                        <>
                          <EyeOff className="h-3 w-3" />
                          <span>隐藏例句</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" />
                          <span>显示例句</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="my-5 text-center">
                    <h2 className="break-words text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {currentWord.word}
                    </h2>

                    <button
                      type="button"
                      onClick={() => speakWord(currentWord.word, state.accent)}
                      className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition active:scale-95"
                      style={{
                        background: 'rgba(148, 163, 184, 0.14)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Volume2
                        className="h-4 w-4"
                        style={{ color: 'var(--accent-gold)' }}
                      />
                      <span>{currentWord.phonetic}</span>
                    </button>
                  </div>

                  {showExample && (
                    <div
                      className="rounded-2xl p-3.5 text-sm leading-relaxed"
                      style={{
                        background: 'rgba(148, 163, 184, 0.08)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <p>{currentWord.example}</p>
                    </div>
                  )}

                  {flashExpanded && (
                    <div className="mt-4 border-t border-white/10 pt-4 animate-fade-up">
                      <div className="flex items-baseline gap-2">
                        <span
                          className="text-xs font-bold"
                          style={{ color: 'var(--accent-gold)' }}
                        >
                          {currentWord.pos}
                        </span>
                        <span className="text-lg font-bold">
                          {currentWord.meaning}
                        </span>
                      </div>
                      {!showExample && (
                        <p
                          className="mt-2 text-xs leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {currentWord.example}
                        </p>
                      )}
                      <p
                        className="mt-1.5 text-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {currentWord.exampleCn}
                      </p>
                    </div>
                  )}
                </div>

                {/* One-Handed Bottom Action Bar */}
                {!flashExpanded ? (
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={handleFlashFuzzyOrUnknown}
                      className="rounded-2xl py-4 text-sm font-bold transition active:scale-95"
                      style={{
                        background: 'var(--accent-rose-soft)',
                        color: 'var(--accent-rose)',
                      }}
                    >
                      不认识
                    </button>
                    <button
                      type="button"
                      onClick={handleFlashFuzzyOrUnknown}
                      className="rounded-2xl py-4 text-sm font-bold transition active:scale-95"
                      style={{
                        background: 'var(--accent-gold-soft)',
                        color: 'var(--accent-gold)',
                      }}
                    >
                      模糊
                    </button>
                    <button
                      type="button"
                      onClick={handleFlashKnown}
                      className="rounded-2xl py-4 text-sm font-bold transition active:scale-95"
                      style={{
                        background: 'var(--accent-mint-soft)',
                        color: 'var(--accent-mint)',
                      }}
                    >
                      认识
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={advanceNext}
                    className="w-full rounded-2xl py-4 text-sm font-bold text-slate-950 transition active:scale-95"
                    style={{ background: 'var(--accent-gold)' }}
                  >
                    已加入错题本（稍后复现）· 下一个
                  </button>
                )}
              </div>
            )}

            {/* MODE 2: 4-CHOICE QUIZ */}
            {mode === 'quiz' && currentWord && (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="glass-card-elevated rounded-3xl p-6 text-center animate-fade-up">
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{
                      background: 'var(--accent-gold-soft)',
                      color: 'var(--accent-gold)',
                    }}
                  >
                    {currentWord.pos} · 听音选义
                  </span>

                  <h2 className="mt-4 break-words text-3xl font-extrabold tracking-tight">
                    {currentWord.word}
                  </h2>

                  <button
                    type="button"
                    onClick={() => speakWord(currentWord.word, state.accent)}
                    className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition active:scale-95"
                    style={{
                      background: 'rgba(148, 163, 184, 0.14)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Volume2
                      className="h-4 w-4"
                      style={{ color: 'var(--accent-gold)' }}
                    />
                    <span>{currentWord.phonetic}</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {quizOptions.map((opt, idx) => {
                    const isSelected = selectedOptionId === opt.id;
                    let cardStyle = {};
                    if (quizLocked) {
                      if (opt.isCorrect) {
                        cardStyle = {
                          background: 'var(--accent-mint-soft)',
                          borderColor: 'var(--accent-mint)',
                          color: 'var(--accent-mint)',
                        };
                      } else if (isSelected && !opt.isCorrect) {
                        cardStyle = {
                          background: 'var(--accent-rose-soft)',
                          borderColor: 'var(--accent-rose)',
                          color: 'var(--accent-rose)',
                        };
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={quizLocked}
                        onClick={() => handleSelectQuizOption(opt)}
                        className="glass-card flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left text-sm font-semibold transition active:scale-[0.985]"
                        style={cardStyle}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                            style={{ background: 'rgba(148, 163, 184, 0.16)' }}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="line-clamp-2">{opt.meaning}</span>
                        </div>
                        {quizLocked && opt.isCorrect && (
                          <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
                        )}
                        {quizLocked && isSelected && !opt.isCorrect && (
                          <XCircle className="h-4.5 w-4.5 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {quizLocked &&
                  selectedOptionId &&
                  !quizOptions.find((o) => o.id === selectedOptionId)?.isCorrect && (
                    <button
                      type="button"
                      onClick={advanceNext}
                      className="w-full rounded-2xl py-3.5 text-sm font-bold text-slate-950 transition active:scale-95 animate-fade-up"
                      style={{ background: 'var(--accent-gold)' }}
                    >
                      已移至本轮末尾重测 · 下一题
                    </button>
                  )}
              </div>
            )}

            {/* MODE 3: RECALL SELF-TEST */}
            {mode === 'recall' && currentWord && (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <div className="glass-card-elevated rounded-3xl p-6 animate-fade-up">
                  <div className="text-center">
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        background: 'var(--accent-gold-soft)',
                        color: 'var(--accent-gold)',
                      }}
                    >
                      {currentWord.pos} · 看词默写自测
                    </span>

                    <h2 className="mt-4 break-words text-3xl font-extrabold tracking-tight">
                      {currentWord.word}
                    </h2>

                    <button
                      type="button"
                      onClick={() => speakWord(currentWord.word, state.accent)}
                      className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition active:scale-95"
                      style={{
                        background: 'rgba(148, 163, 184, 0.14)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Volume2
                        className="h-4 w-4"
                        style={{ color: 'var(--accent-gold)' }}
                      />
                      <span>{currentWord.phonetic}</span>
                    </button>
                  </div>

                  {!recallResult ? (
                    <form onSubmit={handleRecallSubmit} className="mt-6 space-y-3">
                      <input
                        type="text"
                        value={recallInput}
                        onChange={(e) => setRecallInput(e.target.value)}
                        placeholder="输入中文释义关键词（支持模糊匹配）"
                        className="w-full rounded-2xl border px-4 py-3.5 text-base outline-none transition"
                        style={{
                          background: 'rgba(148, 163, 184, 0.1)',
                          borderColor: 'var(--glass-border)',
                          color: 'var(--text-primary)',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={!recallInput.trim()}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-slate-950 transition active:scale-95 disabled:opacity-50"
                        style={{ background: 'var(--accent-gold)' }}
                      >
                        <Send className="h-4 w-4" />
                        <span>提交核对</span>
                      </button>
                    </form>
                  ) : (
                    <div className="mt-5 border-t border-white/10 pt-4 animate-fade-up">
                      {recallResult === 'correct' && (
                        <div
                          className="mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold"
                          style={{
                            background: 'var(--accent-mint-soft)',
                            color: 'var(--accent-mint)',
                          }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>回答正确！关键词匹配成功</span>
                        </div>
                      )}
                      {recallResult === 'wrong' && (
                        <div
                          className="mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold"
                          style={{
                            background: 'var(--accent-rose-soft)',
                            color: 'var(--accent-rose)',
                          }}
                        >
                          <XCircle className="h-4 w-4" />
                          <span>未匹配，已加入错题本并安排复现</span>
                        </div>
                      )}

                      <div className="text-lg font-bold">
                        {currentWord.pos} {currentWord.meaning}
                      </div>
                      <p
                        className="mt-2 text-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {currentWord.example}
                      </p>
                      <p
                        className="mt-1 text-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {currentWord.exampleCn}
                      </p>
                    </div>
                  )}
                </div>

                {!recallResult ? (
                  <button
                    type="button"
                    onClick={handleSelfReveal}
                    className="glass-card w-full rounded-2xl py-3.5 text-sm font-semibold transition active:scale-95"
                    style={{ color: 'var(--accent-gold)' }}
                  >
                    懒得打字 · 翻面自评
                  </button>
                ) : recallResult === 'self' ? (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleSelfGrade(false)}
                      className="rounded-2xl py-4 text-sm font-bold transition active:scale-95"
                      style={{
                        background: 'var(--accent-rose-soft)',
                        color: 'var(--accent-rose)',
                      }}
                    >
                      没记住 (入错题)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelfGrade(true)}
                      className="rounded-2xl py-4 text-sm font-bold transition active:scale-95"
                      style={{
                        background: 'var(--accent-mint-soft)',
                        color: 'var(--accent-mint)',
                      }}
                    >
                      记住了
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={advanceNext}
                    className="w-full rounded-2xl py-4 text-sm font-bold text-slate-950 transition active:scale-95"
                    style={{ background: 'var(--accent-mint)' }}
                  >
                    下一题
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
