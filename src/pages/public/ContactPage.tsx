import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { usePlatform } from '@/context/PlatformContext';
import { useI18n } from '@/i18n';

export function ContactPage() {
  const { locale } = useI18n();
  const { submitInquiry } = usePlatform();
  const isAr = locale === 'ar';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    submitInquiry({ name, email, subject, message });
    setSent(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="text-3xl font-black text-navy-brand">
            {isAr ? 'تواصل مع مؤسسة ريفورم' : 'Contact REFORM'}
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed">
            {isAr
              ? 'ترسل هذه الرسالة مباشرة إلى صندوق الوارد داخل بوابة التحكم لتتمكن لجنة التقييم من مراجعتها فوراً.'
              : 'Messages submitted here appear directly in the Control Portal inbox for committee review.'}
          </p>

          <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-5 shadow-soft text-xs sm:text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="h-4 w-4 text-amber-brand-deep mt-0.5 shrink-0" />
              <span>P.O.Box 4455, Tirawi Building, 2nd Floor, Al-Masyoun, Ramallah, Palestine</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-amber-brand-deep shrink-0" />
              <span>info@reform.ps | procurement.reform.1@gmail.com</span>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-amber-brand-deep shrink-0" />
              <span>+970 2 2966645</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="rounded-3xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-card space-y-4">
            {sent && (
              <div className="flex items-center gap-2 rounded-xl bg-olive-brand-soft p-3 text-xs font-bold text-olive-brand">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {isAr
                    ? 'تم حفظ رسالتك في صندوق الوارد داخل بوابة التحكم بنجاح!'
                    : 'Your message has been logged in the Control Portal inbox!'}
                </span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
                className="h-11 rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isAr ? 'البريد الإلكتروني' : 'Email Address'}
                className="h-11 rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
              />
            </div>

            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isAr ? 'الموضوع' : 'Subject'}
              className="h-11 w-full rounded-xl border border-border-subtle px-3.5 text-sm outline-none focus:border-amber-brand"
            />

            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={isAr ? 'نص الرسالة...' : 'Your message...'}
              className="w-full rounded-xl border border-border-subtle p-3.5 text-sm outline-none focus:border-amber-brand"
            />

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-2xl bg-navy-brand px-6 py-3 text-sm font-bold text-white hover:bg-navy-brand-mid cursor-pointer"
            >
              <Send className="h-4 w-4 text-amber-300" />
              <span>{isAr ? 'إرسال الرسالة' : 'Send Message'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
