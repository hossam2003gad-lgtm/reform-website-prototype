import { useState } from 'react';
import {
  ArrowRightLeft,
  BookOpen,
  CheckCircle2,
  FileCheck2,
  LifeBuoy,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { useI18n } from '@/i18n';
import { KUALO_HANDOVER_DATA } from '@/data/seedData';
import { Badge, PortalHero, Tabs } from '@/components/ui';

type HandoverTab = 'stack' | 'redirects' | 'licenses' | 'orientation' | 'sla';

export function KualoHandoverModule() {
  const { locale } = useI18n();
  const isAr = locale === 'ar';
  const [tab, setTab] = useState<HandoverTab>('stack');
  const data = KUALO_HANDOVER_DATA;

  return (
    <div className="space-y-6">
      <PortalHero
        eyebrow={isAr ? 'المرجع التقني للإدارة والاستضافة' : 'Admin Technical Handover Reference'}
        statusBadge={
          <Badge variant="olive" dot>
            {isAr ? 'متوافق مع استضافة Kualo' : 'Kualo cPanel Verified'}
          </Badge>
        }
        title={isAr ? 'معمارية Kualo/Laravel وخطة التسليم والدعم (12 شهراً)' : 'Kualo/Laravel Architecture, Migration & 12-Month SLA Hub'}
        subtitle={
          isAr
            ? 'مرجع داخلي خاص بفريق الإدارة وتقنية المعلومات يوثّق متطلبات النشر على Kualo، خريطة تحويلات 301، التراخيص المفتوحة، دليل تدريب الفريق، واتفاقية الدعم.'
            : 'Internal Admin/IT reference documenting the PHP 8.2+/Laravel + MySQL stack on Kualo, zero-loss 301 redirect map, open-source licenses, staff training, and 12-month SLA.'
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          {
            id: 'stack',
            label: isAr ? 'استضافة Kualo وLaravel' : 'Kualo & Laravel Stack',
            icon: <Server className="h-3.5 w-3.5" />,
          },
          {
            id: 'redirects',
            label: isAr ? 'الترحيل وتحويلات 301' : 'Migration & 301 Map',
            icon: <ArrowRightLeft className="h-3.5 w-3.5" />,
            badge: data.redirectMap.length,
          },
          {
            id: 'licenses',
            label: isAr ? 'سجل التراخيص المفتوحة' : 'Open-Source Licenses',
            icon: <FileCheck2 className="h-3.5 w-3.5" />,
          },
          {
            id: 'orientation',
            label: isAr ? 'دليل تدريب الموظفين' : 'CMS Orientation Guide',
            icon: <BookOpen className="h-3.5 w-3.5" />,
          },
          {
            id: 'sla',
            label: isAr ? 'اتفاقية الدعم 12 شهراً (SLA)' : '12-Month Support SLA',
            icon: <LifeBuoy className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {/* Tab 1: Stack & Deployment Checklist */}
      {tab === 'stack' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[
              { labelAr: 'البيئة والتشغيل', labelEn: 'Runtime', val: data.stackOverview.runtime },
              { labelAr: 'إطار العمل', labelEn: 'Framework', val: data.stackOverview.framework },
              { labelAr: 'قاعدة البيانات', labelEn: 'Database', val: data.stackOverview.database },
              { labelAr: 'الاستضافة الحالية', labelEn: 'Hosting Target', val: data.stackOverview.hosting },
              { labelAr: 'إصدار PHP', labelEn: 'PHP Version', val: data.stackOverview.phpVersion },
            ].map((item) => (
              <div
                key={item.labelEn}
                className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft"
              >
                <p className="text-xs font-extrabold text-brand-text">
                  {isAr ? item.labelAr : item.labelEn}
                </p>
                <p className="mt-1.5 text-sm font-semibold text-ink">
                  <bdi dir="ltr">{item.val}</bdi>
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-ink">
              <ShieldCheck className="h-4 w-4 text-olive-brand" />
              <span>{isAr ? 'ضمانات الأمن السيبراني والتشفير' : 'Security & Compliance Hardening'}</span>
            </h3>
            <ul className="space-y-2 text-xs leading-relaxed text-ink-secondary">
              {data.stackOverview.sslAndSecurity.map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-olive-brand" />
                  <span>
                    <bdi dir="ltr">{line}</bdi>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {data.deploymentChecklist.map((chk) => (
              <div
                key={chk.id}
                className="rounded-2xl border border-border-subtle bg-surface p-4 shadow-soft"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-extrabold text-ink">
                    {isAr ? chk.titleAr : chk.titleEn}
                  </h4>
                  <Badge variant={chk.status === 'verified' ? 'olive' : 'amber'} dot>
                    {chk.status === 'verified'
                      ? isAr
                        ? 'مُتحقق منه'
                        : 'Verified'
                      : isAr
                        ? 'جاهز للتنفيذ'
                        : 'Ready'}
                  </Badge>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {isAr ? chk.detailAr : chk.detailEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: 301 Redirect Map */}
      {tab === 'redirects' && (
        <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-soft">
          <div className="table-scroll overflow-x-auto">
            <table className="shat-table-stacked w-full text-start text-xs">
              <thead className="border-b border-border-subtle bg-canvas/80 font-bold text-ink-muted">
                <tr>
                  <th className="px-4 py-3 text-start">{isAr ? 'المسار القديم' : 'Legacy Path'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'المسار الجديد (EN)' : 'New Path (EN)'}</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'المسار الجديد (AR)' : 'New Path (AR)'}</th>
                  <th className="px-4 py-3 text-start">HTTP</th>
                  <th className="px-4 py-3 text-start">{isAr ? 'الملاحظة' : 'Notes'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {data.redirectMap.map((row) => (
                  <tr key={row.legacyPath} className="hover:bg-canvas/40">
                    <td data-label="Legacy" className="px-4 py-3 font-bold text-ink">
                      <bdi dir="ltr">{row.legacyPath}</bdi>
                    </td>
                    <td data-label="New EN" className="px-4 py-3 font-semibold text-brand-text">
                      <bdi dir="ltr">{row.newPathEn}</bdi>
                    </td>
                    <td data-label="New AR" className="px-4 py-3 font-semibold text-olive-brand-deep">
                      <bdi dir="ltr">{row.newPathAr}</bdi>
                    </td>
                    <td data-label="HTTP" className="px-4 py-3">
                      <Badge variant="olive">{row.httpCode}</Badge>
                    </td>
                    <td data-label="Notes" className="px-4 py-3 text-ink-secondary">
                      {row.notes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Open-Source Licenses */}
      {tab === 'licenses' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.licenseInventory.map((lic) => (
            <div
              key={lic.package}
              className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-ink">
                  <bdi dir="ltr">{lic.package}</bdi>
                </h3>
                <Badge variant="olive">{lic.cost}</Badge>
              </div>
              <p className="mt-1 text-xs font-bold text-brand-text">
                <bdi dir="ltr">{lic.license}</bdi>
              </p>
              <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                {isAr ? lic.usageAr : lic.usageEn}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Bilingual CMS Orientation Guide */}
      {tab === 'orientation' && (
        <div className="space-y-4">
          {data.orientationModules.map((mod) => (
            <div
              key={mod.id}
              className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Badge variant="amber">{isAr ? mod.audienceAr : mod.audienceEn}</Badge>
                  <h3 className="mt-2 text-base font-extrabold text-ink">
                    {isAr ? mod.titleAr : mod.titleEn}
                  </h3>
                </div>
                <Badge variant="charcoal">
                  <span className="tabular-nums">
                    {mod.durationMinutes} {isAr ? 'دقيقة' : 'min'}
                  </span>
                </Badge>
              </div>
              <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-ink-secondary">
                {(isAr ? mod.topicsAr : mod.topicsEn).map((topic) => (
                  <li key={topic} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-deep" />
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Tab 5: 12-Month SLA Matrix */}
      {tab === 'sla' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {data.slaTiers.map((tier) => (
            <div
              key={tier.priority}
              className="flex flex-col justify-between rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft"
            >
              <div>
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      tier.priority === 'P1'
                        ? 'danger'
                        : tier.priority === 'P2'
                          ? 'amber'
                          : 'olive'
                    }
                    size="md"
                  >
                    {tier.priority}
                  </Badge>
                  <span className="text-xs font-bold text-ink-muted">
                    {isAr ? '12 شهراً بعد الإطلاق' : '12 Months Post-Launch'}
                  </span>
                </div>
                <h3 className="mt-3 text-base font-extrabold text-ink">
                  {isAr ? tier.labelAr : tier.labelEn}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                  {isAr ? tier.examplesAr : tier.examplesEn}
                </p>
              </div>
              <div className="mt-4 space-y-1.5 rounded-xl border border-border-subtle bg-canvas/70 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">{isAr ? 'زمن الاستجابة:' : 'Response:'}</span>
                  <strong className="text-ink">
                    {isAr ? tier.responseTimeAr : tier.responseTimeEn}
                  </strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-ink-muted">{isAr ? 'زمن المعالجة:' : 'Resolution:'}</span>
                  <strong className="text-olive-brand-deep">
                    {isAr ? tier.resolutionTargetAr : tier.resolutionTargetEn}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
