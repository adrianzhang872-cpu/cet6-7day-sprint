import React, { useState } from 'react';
import {
  BookOpen,
  Flame,
  RotateCcw,
  Sparkles,
  Sun,
  Moon,
  AlertCircle,
  History,
  ChevronRight,
  CheckCircle2,
  Volume2,
} from 'lucide-react';
import { DAYS } from '../data/vocab';
import { getTodayKey } from '../utils/storage';

export default function HomeView({
  state,
  onToggleTheme,
  onToggleAccent,
  onStartDay,
  onStartReviewTwoDays,
  onStartWrongBook,
  onResetProgress,
}) {
  const [showResetModal, setShowResetModal] = useState(false);

  const masteredSet = new Set(state.masteredIds);
  const totalMastered = masteredSet.size;
  const totalWords = 350;
  const overallPct = Math.round((totalMastered / totalWords) * 100);
  const todayKey = getTodayKey();
  const checkedInToday = state.checkIns.includes(todayKey);
  const wrongCount = state.wrongIds.length;

  return (
    <div className="mx-auto w-full max-w-md px-4 pb-10 pt-4">
      {/* Top Bar */}
      <header className="mb-5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-sm font-bold"
              style={{
                background: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              6
            </span>
            <h1 className="truncate text-lg font-bold tracking-tight">
              六级 7 天冲刺
            </h1>
          </div>
          <p
            className="mt-0.5 truncate text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            CET-6 真题高频 350 词 · 离线 PWA
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleAccent}
            aria-label="切换美音或英音"
            className="glass-card flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95"
            style={{ color: 'var(--text-primary)' }}
          >
            <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-gold)' }} />
            <span>{state.accent === 'US' ? '美音' : '英音'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="切换深浅色主题"
            className="glass-card flex h-8 w-8 items-center justify-center rounded-full transition active:scale-95"
            style={{ color: 'var(--text-primary)' }}
          >
            {state.theme === 'dark' ? (
              <Sun className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
            ) : (
              <Moon className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
            )}
          </button>
        </div>
      </header>

      {/* Hero Progress Card */}
      <section className="glass-card-elevated mb-5 rounded-3xl p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span
              className="text-xs font-medium tracking-wide uppercase"
              style={{ color: 'var(--text-secondary)' }}
            >
              冲刺总进度
            </span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold tracking-tight">
                {totalMastered}
              </span>
              <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                / {totalWords} 词
              </span>
            </div>
          </div>

          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{
              background: checkedInToday
                ? 'var(--accent-mint-soft)'
                : 'var(--accent-gold-soft)',
              color: checkedInToday
                ? 'var(--accent-mint)'
                : 'var(--accent-gold)',
            }}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>
              {checkedInToday
                ? `今日已打卡 · 累计 ${state.checkIns.length} 天`
                : `已打卡 ${state.checkIns.length} 天`}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4">
          <div
            className="h-2.5 w-full overflow-hidden rounded-full"
            style={{ background: 'rgba(148, 163, 184, 0.16)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${overallPct}%`,
                background:
                  'linear-gradient(90deg, var(--accent-gold), var(--accent-mint))',
              }}
            />
          </div>
          <div
            className="mt-2 flex items-center justify-between text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>已掌握 {overallPct}%</span>
            <span>错题本 {wrongCount} 词</span>
          </div>
        </div>
      </section>

      {/* Quick Action Cards */}
      <section className="mb-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onStartReviewTwoDays}
          className="glass-card flex flex-col justify-between rounded-2xl p-4 text-left transition active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{
                background: 'var(--accent-gold-soft)',
                color: 'var(--accent-gold)',
              }}
            >
              <History className="h-4.5 w-4.5" />
            </span>
            <ChevronRight
              className="h-4 w-4"
              style={{ color: 'var(--text-muted)' }}
            />
          </div>
          <div className="mt-3">
            <div className="text-sm font-bold">复习前两天词</div>
            <div
              className="mt-0.5 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              巩固近期高频词
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onStartWrongBook}
          disabled={wrongCount === 0}
          className="glass-card flex flex-col justify-between rounded-2xl p-4 text-left transition active:scale-[0.98] disabled:opacity-55"
        >
          <div className="flex items-center justify-between">
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
              style={{
                background:
                  wrongCount > 0
                    ? 'var(--accent-rose-soft)'
                    : 'var(--accent-mint-soft)',
                color:
                  wrongCount > 0 ? 'var(--accent-rose)' : 'var(--accent-mint)',
              }}
            >
              <AlertCircle className="h-4.5 w-4.5" />
            </span>
            <span
              className="rounded-full px-2 py-0.5 text-xs font-bold"
              style={{
                background:
                  wrongCount > 0
                    ? 'var(--accent-rose-soft)'
                    : 'var(--accent-mint-soft)',
                color:
                  wrongCount > 0 ? 'var(--accent-rose)' : 'var(--accent-mint)',
              }}
            >
              {wrongCount} 词
            </span>
          </div>
          <div className="mt-3">
            <div className="text-sm font-bold">错题本专项练</div>
            <div
              className="mt-0.5 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              {wrongCount > 0 ? '攻克模糊与生词' : '暂无错题，继续保持'}
            </div>
          </div>
        </button>
      </section>

      {/* 7-Day Levels */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-gold)' }} />
            <span>7 天主题关卡</span>
          </h2>
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            每天 50 词 · 循序突破
          </span>
        </div>

        <div className="space-y-3">
          {DAYS.map((dayItem) => {
            const masteredInDay = dayItem.words.filter((w) =>
              masteredSet.has(w.id)
            ).length;
            const remaining = dayItem.words.length - masteredInDay;
            const pct = Math.round((masteredInDay / dayItem.words.length) * 100);
            const isCompleted = remaining === 0;
            const draft = state.drafts?.[`day-${dayItem.day}`];
            const hasDraft =
              draft &&
              Array.isArray(draft.queueIds) &&
              draft.index > 0 &&
              draft.index < draft.queueIds.length;

            return (
              <button
                key={dayItem.day}
                type="button"
                onClick={() => onStartDay(dayItem.day)}
                className="glass-card w-full rounded-2xl p-4 text-left transition active:scale-[0.985]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl text-xs font-extrabold"
                      style={{
                        background: isCompleted
                          ? 'var(--accent-mint-soft)'
                          : 'var(--accent-gold-soft)',
                        color: isCompleted
                          ? 'var(--accent-mint)'
                          : 'var(--accent-gold)',
                      }}
                    >
                      <span>D{dayItem.day}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold">
                        Day {dayItem.day} · {dayItem.title}
                      </div>
                      <div
                        className="mt-0.5 truncate text-xs"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {dayItem.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    {isCompleted ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{
                          background: 'var(--accent-mint-soft)',
                          color: 'var(--accent-mint)',
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        已掌握
                      </span>
                    ) : hasDraft ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                        style={{
                          background: 'var(--accent-gold-soft)',
                          color: 'var(--accent-gold)',
                        }}
                      >
                        继续 · 剩 {remaining} 词
                      </span>
                    ) : (
                      <span
                        className="text-xs font-semibold"
                        style={{ color: 'var(--accent-gold)' }}
                      >
                        剩 {remaining} 词
                      </span>
                    )}
                  </div>
                </div>

                {/* Day Progress Bar */}
                <div className="mt-3 flex items-center gap-2.5">
                  <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full"
                    style={{ background: 'rgba(148, 163, 184, 0.16)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: isCompleted
                          ? 'var(--accent-mint)'
                          : 'var(--accent-gold)',
                      }}
                    />
                  </div>
                  <span
                    className="w-12 text-right text-[11px] font-medium tabular-nums"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {masteredInDay}/50
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Footer Reset */}
      <footer className="mt-8 flex items-center justify-between px-1">
        <div
          className="flex items-center gap-1.5 text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>数据仅保存在本地浏览器</span>
        </div>

        <button
          type="button"
          onClick={() => setShowResetModal(true)}
          className="flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium transition active:scale-95"
          style={{
            color: 'var(--accent-rose)',
            background: 'var(--accent-rose-soft)',
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>重置进度</span>
        </button>
      </footer>

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass-card-elevated w-full max-w-sm rounded-3xl p-6 animate-fade-up">
            <h3 className="text-base font-bold">确认重置全部学习进度？</h3>
            <p
              className="mt-2 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              此操作将清空已掌握单词、错题本和打卡记录，且无法恢复。
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="glass-card rounded-2xl py-2.5 text-sm font-semibold transition active:scale-95"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setShowResetModal(false);
                }}
                className="rounded-2xl py-2.5 text-sm font-semibold text-white transition active:scale-95"
                style={{ background: '#E11D48' }}
              >
                确认重置
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
