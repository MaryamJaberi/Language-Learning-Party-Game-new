import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, RefreshCw, AlertTriangle, MessageSquare, Smartphone } from 'lucide-react';
import {
  fetchAdminTelemetryInsights,
  type ProductFeedbackRecord,
  type TelemetryEventRecord,
} from '../src/services/telemetryService';
import { tx, uiDigits } from '../i18n/runtime';

interface Props {
  isRTL: boolean;
}

export default function AdminInsightsPanel({ isRTL }: Props) {
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'cloud' | 'local'>('local');
  const [events, setEvents] = useState<TelemetryEventRecord[]>([]);
  const [feedback, setFeedback] = useState<ProductFeedbackRecord[]>([]);

  const load = async () => {
    setLoading(true);
    const res = await fetchAdminTelemetryInsights();
    setEvents(res.events);
    setFeedback(res.feedback);
    setSource(res.source);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const byScreen: Record<string, number> = {};
    const byStore: Record<string, number> = {};
    const errors: TelemetryEventRecord[] = [];
    let storyCompletions = 0;
    let sessions = new Set<string>();

    for (const e of events) {
      if (e.sessionId) sessions.add(e.sessionId);
      if (e.event === 'screen_view') {
        byScreen[e.screen] = (byScreen[e.screen] || 0) + 1;
      }
      if (e.event === 'story_complete') storyCompletions++;
      if (e.event === 'js_error') errors.push(e);
      const ch = e.storeChannel || 'web';
      byStore[ch] = (byStore[ch] || 0) + 1;
    }

    const topScreens = Object.entries(byScreen)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const avgRating =
      feedback.length > 0
        ? (feedback.reduce((acc, f) => acc + (f.rating || 0), 0) / feedback.length).toFixed(1)
        : '—';

    return {
      sessionCount: sessions.size,
      totalEvents: events.length,
      storyCompletions,
      errorCount: errors.length,
      recentErrors: errors.slice(0, 4),
      topScreens,
      byStore,
      avgRating,
    };
  }, [events, feedback]);

  return (
    <div
      data-testid="admin-insights-panel"
      className="rounded-2xl border border-[var(--lapis)]/30 bg-[var(--panel)] p-4 space-y-3 text-start"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 size={16} className="text-[var(--lapis)]" />
          <div>
            <div className="text-xs font-black text-[var(--ink)]">
              {tx(isRTL, 'آمار رفتار کاربران و بازخوردها (ادمین)', 'User Behavior & Feedback Insights (Admin)')}
            </div>
            <div className="text-[10px] font-bold text-[var(--mute)]">
              {source === 'cloud'
                ? tx(isRTL, 'متصل به Firestore (دادهٔ واقعی کاربران)', 'Connected to Firestore (Live user data)')
                : tx(isRTL, 'نمای دادهٔ محلی این دستگاه', 'Local device telemetry snapshot')}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="min-h-[30px] px-2.5 rounded-lg border border-[var(--line)] bg-[var(--bg)] text-[11px] font-black flex items-center gap-1 cursor-pointer"
        >
          <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
          <span>{tx(isRTL, 'به‌روزرسانی', 'Refresh')}</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div className="rounded-xl bg-[var(--bg)] border border-[var(--line)] p-2.5">
          <div className="text-[10px] font-bold text-[var(--mute)]">{tx(isRTL, 'نشست‌ها', 'Sessions')}</div>
          <div className="text-base font-black text-[var(--ink)]">{uiDigits(isRTL, stats.sessionCount)}</div>
        </div>
        <div className="rounded-xl bg-[var(--bg)] border border-[var(--line)] p-2.5">
          <div className="text-[10px] font-bold text-[var(--mute)]">{tx(isRTL, 'رویدادها', 'Events')}</div>
          <div className="text-base font-black text-[var(--ink)]">{uiDigits(isRTL, stats.totalEvents)}</div>
        </div>
        <div className="rounded-xl bg-[var(--bg)] border border-[var(--line)] p-2.5">
          <div className="text-[10px] font-bold text-[var(--mute)]">{tx(isRTL, 'میانگین رضایت', 'Avg Rating')}</div>
          <div className="text-base font-black text-emerald-600">{stats.avgRating} / 5</div>
        </div>
        <div className="rounded-xl bg-[var(--bg)] border border-[var(--line)] p-2.5">
          <div className="text-[10px] font-bold text-[var(--mute)]">{tx(isRTL, 'خطاهای فنی', 'JS Errors')}</div>
          <div className={`text-base font-black ${stats.errorCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
            {uiDigits(isRTL, stats.errorCount)}
          </div>
        </div>
      </div>

      {stats.topScreens.length > 0 && (
        <div className="space-y-1">
          <div className="text-[11px] font-black text-[var(--mute)] flex items-center gap-1">
            <Smartphone size={12} />
            <span>{tx(isRTL, 'پربازدیدترین بخش‌ها و کانال‌ها:', 'Top Screens & Channels:')}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {stats.topScreens.map(([scr, count]) => (
              <span key={scr} className="px-2 py-0.5 rounded-lg bg-[var(--lapis-soft)] text-[var(--lapis)] text-[10px] font-black" dir="ltr">
                {scr}: {count}
              </span>
            ))}
            {Object.entries(stats.byStore).map(([ch, count]) => (
              <span key={ch} className="px-2 py-0.5 rounded-lg bg-[var(--turq-soft)] text-[var(--turq)] text-[10px] font-black" dir="ltr">
                #{ch}: {count}
              </span>
            ))}
          </div>
        </div>
      )}

      {stats.recentErrors.length > 0 && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-2.5 space-y-1">
          <div className="text-[11px] font-black text-rose-600 flex items-center gap-1">
            <AlertTriangle size={12} />
            <span>{tx(isRTL, 'آخرین خطاهای ثبت‌شده:', 'Recent Runtime Errors:')}</span>
          </div>
          {stats.recentErrors.map((err, i) => (
            <div key={i} className="text-[10px] font-mono text-rose-700 dark:text-rose-300 truncate" dir="ltr">
              [{err.screen}] {String(err.meta?.message || 'Error')}
            </div>
          ))}
        </div>
      )}

      {feedback.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-black text-[var(--mute)] flex items-center gap-1">
            <MessageSquare size={12} />
            <span>{tx(isRTL, 'آخرین بازخوردهای کاربران:', 'Latest User Feedback:')}</span>
          </div>
          <div className="space-y-1 max-h-36 overflow-y-auto">
            {feedback.slice(0, 5).map((f, i) => (
              <div key={i} className="rounded-lg bg-[var(--bg)] border border-[var(--line)] px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2">
                <span className="font-bold text-[var(--ink)] truncate">
                  ⭐ {f.rating}/5 · [{f.context}] {f.comment || tx(isRTL, '(بدون متن)', '(no note)')}
                </span>
                <span className="text-[10px] text-[var(--mute)] shrink-0" dir="ltr">{f.storeChannel}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
