import { Server, Shield, Clock, Database, CheckCircle2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import { ScrollReveal } from '@/components/motion/ScrollReveal';

export function AboutPage() {
  const { locale } = useI18n();
  const isAr = locale === 'ar';

  const specs = [
    {
      icon: Server,
      title: isAr ? 'استضافة Kualo وبيئة PHP 8.2+ / Laravel' : 'Kualo Hosting & PHP 8.2+ / Laravel LTS',
      desc: isAr
        ? 'بنية إنتاجية متوافقة تماماً مع حساب استضافة Kualo الخاص بمؤسسة ريفورم دون أي تغييرات غير معتمدة في البنية التحتية.'
        : 'Production codebase tailored strictly to REFORM’s Kualo hosting account with zero unauthorized infrastructure changes.',
    },
    {
      icon: Database,
      title: isAr ? 'ترحيل صفري الخسارة لقواعد MySQL' : 'Zero-Loss MySQL Content & Date Migration',
      desc: isAr
        ? 'نسخ احتياطي كامل قبل التنفيذ مع سكريبتات ترحيل تحفظ كافة المنشورات وتواريخ النشر الأصلية والملفات والفيديوهات والروابط.'
        : 'Snapshot backup + automated ETL mapping preserving every historical post, original publication date, PDF, video, and redirect.',
    },
    {
      icon: Shield,
      title: isAr ? 'أمان التطبيق والأداء السريع' : 'Security Hardening & Video Speed Optimization',
      desc: isAr
        ? 'حماية CSRF/XSS/SQLi، صلاحيات أدوار RBAC، ضغط الصور WebP، وتحميل كسول للفيديوهات والملفات الكبيرة.'
        : 'CSRF/XSS/SQLi protection, role-based access control, WebP assets, OPcache, and lazy-loaded media streaming.',
    },
    {
      icon: Clock,
      title: isAr ? 'دعم فني وصيانة لمدة 12 شهراً' : '12-Month Post-Launch Technical Support SLA',
      desc: isAr
        ? 'استجابة خلال ساعتين للأعطال الحرجة (P1) وتغطية كاملة لإصلاح الأخطاء والتحديثات الأمنية والتدريب العملي.'
        : '2-hour initial response for P1 incidents, full bug fixes, security patches, and staff CMS orientation.',
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-10">
      <ScrollReveal>
        <div className="rounded-3xl border border-border-subtle bg-surface p-8 shadow-card">
          <div className="inline-block rounded-lg bg-amber-brand-soft px-3 py-1 text-xs font-extrabold text-amber-brand-deep">
            {isAr ? 'المؤسسة الفلسطينية للتمكين والتنمية المحلية — REFORM' : 'About REFORM Association'}
          </div>
          <h1 className="mt-3 text-3xl font-black text-navy-brand">
            {isAr
              ? 'التمكين والعدالة الاجتماعية وبناء قدرات الشباب والنساء'
              : 'Empowering Marginalized Groups & Advancing Structural Reform'}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-ink-secondary leading-relaxed">
            {isAr
              ? 'المؤسسة الفلسطينية للتمكين والتنمية المحلية (REFORM) مؤسسة أهلية فلسطينية مستقلة تأسست في رام الله، وتعمل على تعزيز الشمول والتضامن الاجتماعي من خلال تمكين الشباب والنساء والفئات المهمشة، وتوسيع وصولهم العادل للخدمات العامة، وبناء قاعدة بيانات موثوقة لصناع القرار.'
              : 'REFORM is an independent Palestinian NGO working in empowerment, local development, and social transformation. We strengthen social and political participation of marginalized groups, youth, and women while providing reliable research databases for Palestinian decision-makers.'}
          </p>
        </div>
      </ScrollReveal>

      <section>
        <h2 className="text-xl font-black text-navy-brand mb-4">
          {isAr
            ? 'المعمارية الإنتاجية المقترحة لعطاء R/(S)/0026/2026'
            : 'Proposed Production Architecture for RFQ R/(S)/0026/2026'}
        </h2>
        <div className="grid gap-5 md:grid-cols-2">
          {specs.map((item, i) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={i} delay={i * 0.06}>
                <div className="h-full rounded-2xl border border-border-subtle bg-surface p-6 shadow-soft">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-amber-brand-soft p-2.5 text-amber-brand-deep">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-extrabold text-navy-brand">{item.title}</h3>
                  </div>
                  <p className="mt-3 text-xs sm:text-sm text-ink-secondary leading-relaxed">{item.desc}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      <div className="rounded-2xl border border-olive-brand/25 bg-olive-brand-soft/60 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-6 w-6 text-olive-brand shrink-0" />
          <div className="text-sm font-bold text-navy-brand">
            {isAr
              ? 'ملكية كاملة للكود المصدري وقواعد البيانات والتوثيق لصالح مؤسسة REFORM عند التسليم.'
              : '100% source code, database, deployment guide, and IP ownership transferred to REFORM upon handover.'}
          </div>
        </div>
      </div>
    </div>
  );
}
