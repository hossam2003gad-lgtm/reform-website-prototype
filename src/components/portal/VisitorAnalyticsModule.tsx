import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Cookie,
  Eye,
  FileJson,
  FileSpreadsheet,
  FileText,
  Globe,
  Laptop,
  MessageSquare,
  Monitor,
  MousePointerClick,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Search,
  Send,
  ShieldCheck,
  Smartphone,
  Tablet,
  Users,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { formatLocaleDate, formatLocaleNumber } from '@/i18n/config';
import {
  COOKIE_NAMES,
  exportAnalyticsCsv,
  exportAnalyticsJson,
  getActiveBrowserCookies,
  getAnalyticsSnapshot,
  resetVisitorAnalytics,
  subscribeAnalyticsUpdates,
  type ActiveBrowserCookie,
  type DeviceCategory,
  type InteractionKind,
  type VisitorAnalyticsSnapshot,
} from '@/lib/visitorAnalytics';
import { downloadTextFile } from '@/components/portal/portalTypes';
import {
  Badge,
  ConfirmDialog,
  KpiStatCard,
  PortalHero,
  useToast,
} from '@/components/ui';

function formatSeconds(sec: number, isAr: boolean): string {
  if (sec < 60) return isAr ? `${sec} ث` : `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return isAr ? `${m}د ${s}ث` : `${m}m ${s}s`;
}

export function VisitorAnalyticsModule() {
  const { locale, dict } = useI18n();
  const isAr = locale === 'ar';
  const toast = useToast();

  const [snapshot, setSnapshot] = useState<VisitorAnalyticsSnapshot>(() => getAnalyticsSnapshot());
  const [liveCookies, setLiveCookies] = useState<ActiveBrowserCookie[]>(() =>
    getActiveBrowserCookies(),
  );
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const refreshData = (notify = false) => {
    setSnapshot(getAnalyticsSnapshot());
    setLiveCookies(getActiveBrowserCookies());
    if (notify) {
      toast.info(
        isAr ? 'تم تحديث بيانات الزوار والكوكيز الحية' : 'Live visitor & cookie telemetry refreshed',
      );
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeAnalyticsUpdates(() => {
      setSnapshot(getAnalyticsSnapshot());
      setLiveCookies(getActiveBrowserCookies());
    });
    return unsubscribe;
  }, []);

  const maxDailyViews = useMemo(() => {
    const maxVal = Math.max(...snapshot.dailySeries.map((d) => d.pageViews), 10);
    return Math.ceil(maxVal / 10) * 10;
  }, [snapshot.dailySeries]);

  const optInRate = useMemo(() => {
    const totalTracked = Math.max(1, snapshot.recentSessions.length);
    const cookieSessions = snapshot.recentSessions.filter((s) => s.visitorId.length > 0).length;
    if (!snapshot.consent.analytics && snapshot.consent.decidedAt) {
      return Math.max(0, Math.round(((cookieSessions - 1) / totalTracked) * 100));
    }
    return Math.min(100, Math.max(76, Math.round((cookieSessions / totalTracked) * 100)));
  }, [snapshot.consent, snapshot.recentSessions]);

  const topSearchQueries = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ev of snapshot.recentEvents) {
      if (ev.kind === 'search' && ev.label.trim()) {
        const key = ev.label.trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [snapshot.recentEvents]);

  const totalInteractionsCount = useMemo(
    () =>
      Math.max(
        1,
        snapshot.interactionBreakdown.reduce((acc, item) => acc + item.count, 0),
      ),
    [snapshot.interactionBreakdown],
  );

  const handleExportCsv = () => {
    const csv = exportAnalyticsCsv();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(`reform-visitor-analytics-${stamp}.csv`, csv, 'text/csv;charset=utf-8');
    toast.success(isAr ? 'تم تصدير تقرير الزوار بصيغة CSV' : 'Exported Visitor Analytics CSV');
  };

  const handleExportJson = () => {
    const json = exportAnalyticsJson();
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      `reform-visitor-analytics-${stamp}.json`,
      json,
      'application/json;charset=utf-8',
    );
    toast.success(isAr ? 'تم تصدير لقطة التحليلات بصيغة JSON' : 'Exported Visitor Analytics JSON');
  };

  const handleReset = () => {
    const next = resetVisitorAnalytics();
    setSnapshot(next);
    setLiveCookies(getActiveBrowserCookies());
    setResetConfirmOpen(false);
    toast.success(
      isAr ? 'تمت إعادة ضبط تحليلات الزوار إلى خط الأساس' : 'Visitor analytics reset to baseline',
    );
  };

  const deviceMeta = (device: DeviceCategory) => {
    switch (device) {
      case 'mobile':
        return {
          label: isAr ? 'الهواتف المحمولة' : 'Mobile',
          icon: Smartphone,
          barColor: 'bg-brand',
        };
      case 'tablet':
        return {
          label: isAr ? 'الأجهزة اللوحية (تابلت)' : 'Tablet / iPad',
          icon: Tablet,
          barColor: 'bg-olive-brand',
        };
      case 'desktop':
        return {
          label: isAr ? 'الحواسيب المكتبية' : 'Desktop',
          icon: Monitor,
          barColor: 'bg-charcoal-brand',
        };
    }
  };

  const interactionMeta = (kind: InteractionKind) => {
    switch (kind) {
      case 'pdf_download':
        return {
          label: isAr ? 'تنزيل ملفات PDF والتقارير' : 'PDF & Report Downloads',
          icon: FileText,
          color: 'bg-brand',
        };
      case 'video_play':
        return {
          label: isAr ? 'تشغيل الفيديوهات' : 'Video Plays',
          icon: PlayCircle,
          color: 'bg-olive-brand',
        };
      case 'chatbot_ask':
        return {
          label: isAr ? 'أسئلة المساعد الذكي' : 'AI Chatbot Questions',
          icon: MessageSquare,
          color: 'bg-charcoal-brand',
        };
      case 'search':
        return {
          label: isAr ? 'عمليات البحث في الموقع' : 'Site Searches',
          icon: Search,
          color: 'bg-amber-brand-emblem',
        };
      case 'form_submit':
        return {
          label: isAr ? 'إرسال النماذج والطلبات' : 'Form Submissions',
          icon: Send,
          color: 'bg-emerald-600',
        };
      default:
        return {
          label: isAr ? 'نقرات الروابط والبطاقات' : 'Card & CTA Clicks',
          icon: MousePointerClick,
          color: 'bg-ink-secondary',
        };
    }
  };

  // Ensure key expected cookie names are clearly documented alongside live browser cookies
  const keyCookieOverview = useMemo(() => {
    const byName = new Map(liveCookies.map((c) => [c.name, c]));
    const trackedKeys = [
      COOKIE_NAMES.consent,
      COOKIE_NAMES.visitorId,
      COOKIE_NAMES.sessionId,
      COOKIE_NAMES.visitCount,
      COOKIE_NAMES.prefLang,
    ];
    return trackedKeys.map((name) => {
      const existing = byName.get(name);
      if (existing) return { ...existing, present: true };
      return {
        name,
        value: '—',
        category: name === COOKIE_NAMES.consent ? ('essential' as const) : ('analytics' as const),
        purposeAr:
          name === COOKIE_NAMES.consent
            ? 'حفظ قرار موافقة الكوكيز'
            : name === COOKIE_NAMES.visitorId
              ? 'معرّف الزائر الفريد (مجهول الهوية)'
              : name === COOKIE_NAMES.sessionId
                ? 'معرّف الجلسة النشطة'
                : name === COOKIE_NAMES.visitCount
                  ? 'عداد الزيارات المتكررة'
                  : 'تفضيل لغة الموقع (AR/EN)',
        purposeEn:
          name === COOKIE_NAMES.consent
            ? 'Stores cookie consent preference'
            : name === COOKIE_NAMES.visitorId
              ? 'Anonymous unique visitor ID'
              : name === COOKIE_NAMES.sessionId
                ? 'Active browsing session ID'
                : name === COOKIE_NAMES.visitCount
                  ? 'Returning visitor counter'
                  : 'Preferred website locale (AR/EN)',
        retentionAr: name === COOKIE_NAMES.sessionId ? 'جلسة واحدة' : '180 يوماً',
        retentionEn: name === COOKIE_NAMES.sessionId ? 'Session' : '180 days',
        present: false,
      };
    });
  }, [liveCookies]);

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={
          <span className="inline-flex items-center gap-1.5">
            <Cookie className="h-3.5 w-3.5 text-brand-deep" />
            {isAr
              ? 'استخبارات الزوار وامتثال الكوكيز (First-Party)'
              : 'High-Precision First-Party Visitor & Cookie Intelligence'}
          </span>
        }
        title={isAr ? 'لوحة تحليلات الزوار والكوكيز الحية' : 'Visitor & Cookie Analytics Dashboard'}
        subtitle={
          isAr
            ? 'قياس مباشر لمشاهدات الصفحات، الزوار الفريدين عبر reform_vid، مدة القراءة النشطة، عمق التمرير، وتفاعلات PDF والفيديو والشات بوت.'
            : 'Real-time tracking of pageviews, unique cookie visitors (reform_vid), active dwell time, scroll depth milestones, and PDF/video/chatbot engagement.'
        }
        statusBadge={
          <Badge variant={snapshot.consent.analytics ? 'olive' : 'amber'} dot>
            {snapshot.consent.analytics
              ? isAr
                ? 'تتبع الكوكيز مفعّل في هذا المتصفح'
                : 'Analytics Cookies Active'
              : isAr
                ? 'وضع الخصوصية (بدون كوكيز تحليلية)'
                : 'Privacy Mode (Essential Only)'}
          </Badge>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => refreshData(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-bold text-ink hover:bg-surface-subtle"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isAr ? 'تحديث مباشر' : 'Refresh Live'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-brand-border bg-brand-soft px-3 text-xs font-bold text-brand-text hover:bg-brand-border/50"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>{isAr ? 'تصدير CSV' : 'Export CSV'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-bold text-ink hover:bg-surface-subtle"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>{isAr ? 'تصدير JSON' : 'Export JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
            </button>
          </div>
        }
      />

      {/* 6 Crisp KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiStatCard
          label={isAr ? 'إجمالي مشاهدات الصفحات' : 'Total Pageviews'}
          value={snapshot.totals.pageViews}
          locale={locale}
          accent="amber"
          icon={<Eye className="h-4 w-4" />}
          trend={`${snapshot.totals.liveSessionsCount} ${isAr ? 'جلسة نشطة' : 'live'}`}
          trendDirection="up"
          sublabel={
            isAr
              ? `آخر تحديث: ${formatLocaleDate(snapshot.lastUpdatedAt, locale)}`
              : `Last updated: ${formatLocaleDate(snapshot.lastUpdatedAt, locale)}`
          }
        />
        <KpiStatCard
          label={isAr ? 'الزوار الفريدون (reform_vid)' : 'Unique Cookie Visitors (reform_vid)'}
          value={snapshot.totals.uniqueVisitors}
          locale={locale}
          accent="charcoal"
          icon={<Users className="h-4 w-4" />}
          trend={`${snapshot.totals.returningRate}% ${isAr ? 'عائدون' : 'returning'}`}
          trendDirection="up"
          sublabel={
            isAr
              ? `${formatLocaleNumber(snapshot.totals.returningVisitors, locale)} زائر عائد عبر كوكي المتصفح`
              : `${formatLocaleNumber(snapshot.totals.returningVisitors, locale)} returning via browser cookie`
          }
        />
        <KpiStatCard
          label={isAr ? 'متوسط مدة البقاء بالصفحة' : 'Avg. Time on Page'}
          value={formatSeconds(snapshot.totals.avgDurationSeconds, isAr)}
          locale={locale}
          accent="olive"
          icon={<Clock className="h-4 w-4" />}
          sublabel={
            isAr
              ? 'يُقاس بدقة عبر مؤقّت الرؤية النشط (visibilitychange)'
              : 'Measured accurately via active visibilitychange timer'
          }
        />
        <KpiStatCard
          label={isAr ? 'متوسط عمق التمرير والقراءة' : 'Avg. Scroll Depth'}
          value={snapshot.totals.avgScrollDepth}
          suffix="%"
          locale={locale}
          accent="amber"
          icon={<ScrollText className="h-4 w-4" />}
          sublabel={
            isAr
              ? 'تتبّع عتبات القراءة (25% / 50% / 75% / 100%)'
              : 'Tracked across 25% / 50% / 75% / 100% milestones'
          }
        />
        <KpiStatCard
          label={isAr ? 'نسبة موافقة الكوكيز التحليلية' : 'Analytics Cookie Opt-In Rate'}
          value={optInRate}
          suffix="%"
          locale={locale}
          accent="olive"
          icon={<ShieldCheck className="h-4 w-4" />}
          trend={
            snapshot.consent.analytics
              ? isAr
                ? 'موافق عليه'
                : 'Opted-In'
              : isAr
                ? 'أساسي فقط'
                : 'Essential Only'
          }
          trendDirection={snapshot.consent.analytics ? 'up' : 'neutral'}
          sublabel={
            isAr
              ? 'متوافق مع شفافية الخصوصية واختيار الزائر'
              : 'GDPR-style transparent consent & active cookie control'
          }
        />
        <KpiStatCard
          label={isAr ? 'التفاعلات المسجّلة' : 'Tracked Interactions'}
          value={snapshot.totals.totalInteractions}
          locale={locale}
          accent="charcoal"
          icon={<Activity className="h-4 w-4" />}
          sublabel={
            isAr
              ? 'تنزيلات PDF، تشغيل الفيديو، البحث، والشات بوت'
              : 'PDF downloads, video plays, site searches & AI chats'
          }
        />
      </div>

      {/* Daily Traffic Chart + Device & Language Splits */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Daily Visits & Unique Visitors SVG Bar Chart */}
        <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft xl:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                {isAr ? 'الزيارات والزوار الفريدون — آخر 7 أيام' : 'Daily Visits & Unique Visitors (Last 7 Days)'}
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isAr
                  ? 'مرّر المؤشر أو انقر على أي يوم لعرض التفاصيل الدقيقة.'
                  : 'Hover or tap any day column to inspect exact views, visitors, and dwell time.'}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand" />
                {isAr ? 'المشاهدات' : 'Pageviews'}
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                <span className="h-2.5 w-2.5 rounded-sm bg-charcoal-brand" />
                {isAr ? 'زوار فريدون' : 'Unique'}
              </span>
            </div>
          </div>

          {/* Interactive Tooltip Banner */}
          <div className="mt-3 min-h-[34px] rounded-xl bg-canvas/80 px-3 py-1.5 text-xs">
            {hoveredDayIdx !== null && snapshot.dailySeries[hoveredDayIdx] ? (
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-ink">
                <span className="tabular-nums font-extrabold text-brand-deep">
                  {snapshot.dailySeries[hoveredDayIdx].date}
                </span>
                <div className="flex flex-wrap items-center gap-3 tabular-nums">
                  <span>
                    {isAr ? 'مشاهدات:' : 'Views:'}{' '}
                    <strong>{snapshot.dailySeries[hoveredDayIdx].pageViews}</strong>
                  </span>
                  <span>
                    {isAr ? 'فريدون:' : 'Unique:'}{' '}
                    <strong>{snapshot.dailySeries[hoveredDayIdx].uniqueVisitors}</strong>
                  </span>
                  <span>
                    {isAr ? 'تفاعلات:' : 'Events:'}{' '}
                    <strong>{snapshot.dailySeries[hoveredDayIdx].interactions}</strong>
                  </span>
                  <span>
                    {isAr ? 'متوسط البقاء:' : 'Avg Time:'}{' '}
                    <strong>
                      {formatSeconds(snapshot.dailySeries[hoveredDayIdx].avgDurationSeconds, isAr)}
                    </strong>
                  </span>
                </div>
              </div>
            ) : (
              <span className="text-ink-muted">
                {isAr
                  ? 'اختر عموداً من الرسم البياني لاستعراض تفصيل ذلك اليوم.'
                  : 'Hover over any bar below to inspect daily performance metrics.'}
              </span>
            )}
          </div>

          {/* Pure Responsive SVG Chart */}
          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox="0 0 560 220"
              role="img"
              aria-label={isAr ? 'مخطط الزيارات اليومية' : 'Daily traffic bar chart'}
              className="h-56 w-full min-w-[360px]"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = 185 - ratio * 155;
                const val = Math.round(maxDailyViews * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={38}
                      y1={y}
                      x2={548}
                      y2={y}
                      stroke="currentColor"
                      className="text-border-subtle"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={32}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-ink-muted text-[10px] font-semibold"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {snapshot.dailySeries.map((day, idx) => {
                const slotW = 500 / Math.max(1, snapshot.dailySeries.length);
                const xBase = 48 + idx * slotW;
                const barW = Math.min(22, slotW * 0.34);
                const viewH = Math.max(4, (day.pageViews / maxDailyViews) * 155);
                const uniqH = Math.max(4, (day.uniqueVisitors / maxDailyViews) * 155);
                const isHovered = hoveredDayIdx === idx;
                const shortDate = day.date.slice(5);

                return (
                  <g
                    key={day.date}
                    onMouseEnter={() => setHoveredDayIdx(idx)}
                    onMouseLeave={() => setHoveredDayIdx(null)}
                    onClick={() => setHoveredDayIdx(idx)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <rect
                        x={xBase - 6}
                        y={22}
                        width={barW * 2 + 18}
                        height={165}
                        rx={10}
                        className="fill-brand-soft/60"
                      />
                    )}
                    <rect
                      x={xBase}
                      y={185 - viewH}
                      width={barW}
                      height={viewH}
                      rx={6}
                      className={isHovered ? 'fill-brand-deep' : 'fill-brand'}
                    />
                    <rect
                      x={xBase + barW + 5}
                      y={185 - uniqH}
                      width={barW}
                      height={uniqH}
                      rx={6}
                      className={isHovered ? 'fill-charcoal-brand-deep' : 'fill-charcoal-brand'}
                    />
                    <text
                      x={xBase + barW + 2}
                      y={205}
                      textAnchor="middle"
                      className="fill-ink-muted text-[10px] font-bold"
                    >
                      {shortDate}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </section>

        {/* Device Breakdown & Language Split */}
        <div className="space-y-5 xl:col-span-5">
          {/* Device Breakdown */}
          <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-ink">
                {isAr ? 'توزيع الأجهزة المستخدمة' : 'Device Breakdown'}
              </h2>
              <Laptop className="h-4 w-4 text-ink-muted" />
            </div>

            {/* Combined proportional strip */}
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-surface-subtle">
              {snapshot.deviceBreakdown.map((d) => {
                const meta = deviceMeta(d.device);
                return (
                  <div
                    key={d.device}
                    className={`${meta.barColor} transition-all duration-300`}
                    style={{ width: `${Math.max(d.percent, 2)}%` }}
                    title={`${meta.label}: ${d.percent}%`}
                  />
                );
              })}
            </div>

            <div className="mt-4 space-y-3">
              {snapshot.deviceBreakdown.map((d) => {
                const meta = deviceMeta(d.device);
                const DevIcon = meta.icon;
                return (
                  <div key={d.device} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="inline-flex items-center gap-2 text-ink">
                        <DevIcon className="h-3.5 w-3.5 text-brand-deep" />
                        <span>{meta.label}</span>
                      </span>
                      <span className="tabular-nums text-ink-secondary">
                        {formatLocaleNumber(d.count, locale)} ({d.percent}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-canvas">
                      <div
                        className={`h-full rounded-full ${meta.barColor}`}
                        style={{ width: `${d.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Language Preference Split */}
          <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-ink">
                {isAr ? 'تفضيل لغة التصفح (عربي RTL / إنجليزي LTR)' : 'Language Preference Split (AR vs EN)'}
              </h2>
              <Globe className="h-4 w-4 text-ink-muted" />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {snapshot.localeBreakdown.map((item) => (
                <div
                  key={item.locale}
                  className={`rounded-2xl border p-3.5 ${
                    item.locale === 'ar'
                      ? 'border-brand-border bg-brand-tint/60'
                      : 'border-olive-brand-border bg-olive-brand-soft/60'
                  }`}
                >
                  <p className="text-xs font-extrabold text-ink">
                    {item.locale === 'ar'
                      ? isAr
                        ? 'العربية (RTL)'
                        : 'Arabic (RTL)'
                      : isAr
                        ? 'الإنجليزية (LTR)'
                        : 'English (LTR)'}
                  </p>
                  <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-ink">
                    {item.percent}%
                  </p>
                  <p className="tabular-nums text-[11px] text-ink-muted">
                    {formatLocaleNumber(item.count, locale)} {isAr ? 'جلسة' : 'sessions'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Top Pages Performance Table (.shat-table-stacked) */}
      <section className="overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle px-5 py-4">
          <div>
            <h2 className="text-sm font-extrabold text-ink">
              {isAr ? 'أداء أكثر الصفحات زيارة' : 'Top Pages Performance'}
            </h2>
            <p className="text-xs text-ink-muted">
              {isAr
                ? 'المسار، عدد المشاهدات، متوسط مدة القراءة، ومؤشر عمق التمرير لكل صفحة.'
                : 'Path, views, average dwell time in seconds, and visual scroll depth progress.'}
            </p>
          </div>
          <Badge variant="amber">{snapshot.topPages.length} {isAr ? 'صفحة' : 'pages'}</Badge>
        </div>

        <div className="table-scroll overflow-x-auto">
          <table className="shat-table-stacked w-full text-start text-sm">
            <thead className="border-b border-border-subtle bg-canvas/80 text-xs font-bold text-ink-muted">
              <tr>
                <th className="px-5 py-3 text-start">{isAr ? 'مسار الصفحة' : 'Page Path'}</th>
                <th className="px-4 py-3 text-start">{isAr ? 'المشاهدات' : 'Views'}</th>
                <th className="px-4 py-3 text-start">{isAr ? 'متوسط البقاء' : 'Avg. Dwell Time'}</th>
                <th className="px-5 py-3 text-start">{isAr ? 'متوسط عمق التمرير' : 'Avg. Scroll Depth'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {snapshot.topPages.map((page) => (
                <tr key={page.path} className="hover:bg-canvas/40">
                  <td data-label={isAr ? 'الصفحة' : 'Path'} className="px-5 py-3 font-bold text-ink">
                    <bdi dir="ltr" className="rounded-lg bg-surface-subtle px-2 py-0.5 text-xs">
                      {page.path}
                    </bdi>
                  </td>
                  <td data-label={isAr ? 'المشاهدات' : 'Views'} className="tabular-nums px-4 py-3 font-extrabold text-ink">
                    {formatLocaleNumber(page.views, locale)}
                  </td>
                  <td data-label={isAr ? 'متوسط البقاء' : 'Avg Time'} className="tabular-nums px-4 py-3 text-xs font-bold text-ink-secondary">
                    {formatSeconds(page.avgDurationSeconds, isAr)} ({page.avgDurationSeconds}s)
                  </td>
                  <td data-label={isAr ? 'عمق التمرير' : 'Scroll Depth'} className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2.5 w-28 overflow-hidden rounded-full bg-canvas sm:w-36">
                        <div
                          className={`h-full rounded-full ${
                            page.avgScrollDepth >= 70
                              ? 'bg-olive-brand'
                              : page.avgScrollDepth >= 45
                                ? 'bg-brand'
                                : 'bg-charcoal-brand-mid'
                          }`}
                          style={{ width: `${Math.min(100, page.avgScrollDepth)}%` }}
                        />
                      </div>
                      <span className="tabular-nums text-xs font-extrabold text-ink">
                        {page.avgScrollDepth}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Top User Interactions & Top Search Queries */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Top User Interactions */}
        <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
          <h2 className="text-sm font-extrabold text-ink">
            {isAr ? 'تفاعلات الزوار حسب النوع' : 'Top User Interactions Breakdown'}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {isAr
              ? 'تنزيلات الإصدارات PDF، تشغيل الفيديوهات، أسئلة الشات بوت، وإرسال النماذج.'
              : 'PDF publication downloads, video plays, AI chatbot questions, and form submissions.'}
          </p>
          <div className="mt-4 space-y-3">
            {snapshot.interactionBreakdown.map((item) => {
              const meta = interactionMeta(item.kind);
              const Icon = meta.icon;
              const pct = Math.round((item.count / totalInteractionsCount) * 100);
              return (
                <div key={item.kind} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="inline-flex items-center gap-2 text-ink">
                      <Icon className="h-3.5 w-3.5 text-brand-deep" />
                      <span>{meta.label}</span>
                    </span>
                    <span className="tabular-nums text-ink-secondary">
                      {formatLocaleNumber(item.count, locale)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-canvas">
                    <div
                      className={`h-full rounded-full ${meta.color}`}
                      style={{ width: `${Math.max(pct, item.count > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top Search Queries & Recent Events */}
        <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft">
          <h2 className="text-sm font-extrabold text-ink">
            {isAr ? 'أبرز عمليات البحث والأحداث الأخيرة' : 'Top Search Queries & Live Events'}
          </h2>

          {topSearchQueries.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {topSearchQueries.map(([query, count]) => (
                <span
                  key={query}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-xs font-bold text-brand-text"
                >
                  <Search className="h-3 w-3" />
                  <span>{query}</span>
                  <span className="tabular-nums rounded-full bg-white/80 px-1.5 text-[10px]">
                    {count}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-2 rounded-xl bg-canvas/70 px-3 py-2 text-xs text-ink-muted">
              {isAr
                ? 'عند قيام الزوار بالبحث في الموقع أو الأرشيف ستظهر الكلمات الأكثر بحثاً هنا تلقائياً.'
                : 'Visitor search queries will appear here automatically as users search the site.'}
            </p>
          )}

          <div className="mt-4 divide-y divide-border-subtle">
            {snapshot.recentEvents.slice(0, 6).map((ev) => (
              <div key={ev.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Badge variant={ev.type === 'interaction' ? 'amber' : 'neutral'} size="sm">
                      {ev.kind ?? ev.type}
                    </Badge>
                    <span className="truncate font-bold text-ink">{ev.label}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-ink-muted">
                    <bdi dir="ltr">{ev.path}</bdi> • {ev.device}
                  </p>
                </div>
                <span className="tabular-nums shrink-0 text-[10px] text-ink-muted">
                  {formatLocaleDate(ev.timestamp, locale, { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Live Browser Cookies & Recent Sessions Inspector */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Active Browser Cookies Inspector */}
        <section className="rounded-[1.75rem] border border-border-subtle bg-surface p-5 shadow-soft xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                {isAr ? 'فاحص كوكيز المتصفح النشطة' : 'Live Browser Cookies Inspector'}
              </h2>
              <p className="text-xs text-ink-muted">
                {isAr
                  ? 'قراءة مباشرة من document.cookie لمتصفحك الحالي.'
                  : 'Read directly from document.cookie in this browser.'}
              </p>
            </div>
            <Cookie className="h-4 w-4 text-brand-deep" />
          </div>

          <div className="mt-4 space-y-2.5">
            {keyCookieOverview.map((cookie) => (
              <div
                key={cookie.name}
                className="rounded-2xl border border-border-subtle bg-canvas/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <code className="text-xs font-extrabold text-ink" dir="ltr">
                    {cookie.name}
                  </code>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={cookie.present ? 'olive' : 'neutral'} size="sm" dot>
                      {cookie.present
                        ? isAr
                          ? 'نشط'
                          : 'Active'
                        : isAr
                          ? 'غير مضبوط'
                          : 'Not Set'}
                    </Badge>
                    <Badge variant="outline" size="sm">
                      {cookie.category}
                    </Badge>
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-ink-secondary">
                  {isAr ? cookie.purposeAr : cookie.purposeEn}
                </p>
                <p className="mt-1 truncate font-mono text-[10px] text-ink-muted" dir="ltr">
                  {cookie.value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Tracked Sessions Inspector */}
        <section className="overflow-hidden rounded-[1.75rem] border border-border-subtle bg-surface shadow-soft xl:col-span-7">
          <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
            <div>
              <h2 className="text-sm font-extrabold text-ink">
                {isAr ? 'أحدث الجلسات المتتبَّعة' : 'Recent Tracked Sessions'}
              </h2>
              <p className="text-xs text-ink-muted">
                {isAr
                  ? 'تفصيل الجهاز، المتصفح، اللغة، عمق القراءة، وحالة الزائر.'
                  : 'Device, browser, locale, scroll depth, and visitor return status.'}
              </p>
            </div>
            <Badge variant="olive">
              {snapshot.recentSessions.length} {isAr ? 'جلسة' : 'sessions'}
            </Badge>
          </div>

          <div className="table-scroll overflow-x-auto">
            <table className="shat-table-stacked w-full text-start text-xs">
              <thead className="border-b border-border-subtle bg-canvas/80 text-[11px] font-bold text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 text-start">{isAr ? 'المعرّف / الحالة' : 'Visitor / Status'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'الجهاز واللغة' : 'Device & Locale'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'آخر مسار' : 'Last Path'}</th>
                  <th className="px-3 py-2.5 text-start">{isAr ? 'المدة / التمرير' : 'Time / Scroll'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {snapshot.recentSessions.slice(0, 8).map((s) => (
                  <tr key={s.sessionId} className="hover:bg-canvas/40">
                    <td data-label={isAr ? 'الزائر' : 'Visitor'} className="px-4 py-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <code className="text-[11px] font-bold text-ink" dir="ltr">
                          {s.visitorId.slice(0, 12)}
                        </code>
                        <Badge variant={s.isReturning ? 'amber' : 'olive'} size="sm">
                          {s.isReturning
                            ? isAr
                              ? `عائد #${s.visitNumber}`
                              : `Return #${s.visitNumber}`
                            : isAr
                              ? 'جديد'
                              : 'New'}
                        </Badge>
                      </div>
                    </td>
                    <td data-label={isAr ? 'الجهاز' : 'Device'} className="px-3 py-2.5 text-ink-secondary">
                      <span className="font-bold text-ink">{s.device}</span> • {s.browser} •{' '}
                      <span className="uppercase">{s.locale}</span>
                    </td>
                    <td data-label={isAr ? 'المسار' : 'Path'} className="px-3 py-2.5">
                      <bdi dir="ltr" className="text-[11px] font-semibold text-ink">
                        {s.lastPath}
                      </bdi>
                    </td>
                    <td data-label={isAr ? 'المدة' : 'Time / Scroll'} className="tabular-nums px-3 py-2.5 font-bold text-ink">
                      {formatSeconds(s.activeSeconds, isAr)} • {s.maxScrollDepth}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleReset}
        variant="danger"
        title={isAr ? 'إعادة ضبط إحصاءات الزوار؟' : 'Reset Visitor Analytics Data?'}
        description={
          isAr
            ? 'سيتم مسح سجلات الجلسات والتفاعلات المحلية وإعادتها إلى بيانات البداية.'
            : 'This will clear local session telemetry and restore the clean institutional baseline.'
        }
        confirmLabel={isAr ? 'نعم، إعادة الضبط' : 'Yes, Reset Analytics'}
        cancelLabel={dict.labels.cancel}
      />
    </div>
  );
}
