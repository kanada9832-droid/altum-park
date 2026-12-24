import React, { useState } from 'react';
import { CheckCircle2, Mail, MessageCircle, Phone, Send } from 'lucide-react';
import type { Lang, ResidenceLot, SiteConfig } from '../types';
import { getCopy } from '../i18n/translations';

interface ViewingSectionProps {
  lang: Lang;
  config: SiteConfig | null;
  lots: ResidenceLot[];
  selectedLot: ResidenceLot | null;
  onSelectLot: (lot: ResidenceLot) => void;
  onOpenPrivacy: () => void;
}

type ContactChannel = 'telegram' | 'phone' | 'email';

export const ViewingSection: React.FC<ViewingSectionProps> = ({
  lang,
  config,
  lots,
  selectedLot,
  onSelectLot,
  onOpenPrivacy,
}) => {
  const copy = getCopy(lang);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState<ContactChannel>('telegram');
  const [contact, setContact] = useState('');
  const [comment, setComment] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMode, setSubmittedMode] = useState<'demo' | 'live' | null>(null);

  const formatLotSummary = (lot: ResidenceLot) => {
    const areaStr = lang === 'ru' ? lot.area.toFixed(1).replace('.', ',') : lot.area.toFixed(1);
    return lang === 'ru'
      ? `Лот ${lot.lot} · ${lot.towerRu} · ${lot.floor} этаж · ${areaStr} м²`
      : `Lot ${lot.lot} · ${lot.towerEn} · Floor ${lot.floor} · ${areaStr} m²`;
  };

  const validateContact = (val: string, ch: ContactChannel) => {
    const trimmed = val.trim();
    if (ch === 'email') {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
    }
    if (ch === 'phone') {
      return trimmed.replace(/\D/g, '').length >= 10;
    }
    return trimmed.length >= 3;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Honeypot anti-spam trap: silently succeed for bots
    if (honeypot.trim().length > 0) {
      setSubmittedMode('demo');
      return;
    }

    if (name.trim().length < 2) {
      setError(copy.viewing.errors.name);
      return;
    }
    if (!validateContact(contact, channel)) {
      setError(copy.viewing.errors.contact);
      return;
    }
    if (!consent) {
      setError(copy.viewing.errors.consent);
      return;
    }

    setSubmitting(true);
    const payload = {
      name: name.trim(),
      channel,
      contact: contact.trim(),
      comment: comment.trim(),
      lot: selectedLot ? formatLotSummary(selectedLot) : '',
      lotId: selectedLot?.id || '',
      lang,
      timestamp: new Date().toISOString(),
    };

    try {
      const endpoint =
        config?.integrations.webhookUrl || config?.integrations.telegramProxyUrl || '';
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Request failed');
        setSubmittedMode('live');
      } else {
        await new Promise((r) => setTimeout(r, 380));
        setSubmittedMode('demo');
      }
    } catch {
      // Safe demo fallback if webhook unreachable
      setSubmittedMode('demo');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="viewing"
      className="w-full bg-[#F4F1EC] py-16 text-[#16181A] sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
          {/* Left Column: Direct Gallery Desk & Full Clickable Messengers */}
          <div className="flex flex-col justify-between gap-8">
            <div>
              <h2 className="font-display text-[36px] leading-[1.06] font-normal tracking-[-0.02em] sm:text-[46px]">
                {copy.viewing.title}
              </h2>
              <p className="mt-3 max-w-[460px] text-[15px] leading-relaxed text-[#52575E]">
                {copy.viewing.subtitle}
              </p>

              {/* Direct Contacts Card */}
              {config && (
                <div className="mt-8 space-y-4 rounded-2xl border border-[#DDD7CD] bg-[#FAF8F4] p-6">
                  <h3 className="text-xs font-semibold tracking-[0.08em] text-[#52575E] uppercase">
                    {copy.viewing.directContactsTitle}
                  </h3>

                  <div className="space-y-2.5 text-sm">
                    <a
                      href={config.contacts.phoneHref}
                      className="flex items-center gap-3 font-mono-num text-[16px] font-medium text-[#16181A] hover:text-[#8C6D3B]"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-[#C9A46A]" aria-hidden="true" />
                      <span>{config.contacts.phoneDisplay}</span>
                    </a>
                    <a
                      href={`mailto:${config.contacts.email}`}
                      className="flex items-center gap-3 text-[15px] text-[#3E434A] hover:text-[#8C6D3B]"
                    >
                      <Mail className="h-4 w-4 shrink-0 text-[#C9A46A]" aria-hidden="true" />
                      <span>{config.contacts.email}</span>
                    </a>
                  </div>

                  {/* Full clickable Telegram & WhatsApp buttons — ZERO ellipsis truncation */}
                  <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:flex-wrap">
                    <a
                      href={config.contacts.telegramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#16181A] bg-[#16181A] px-5 text-sm font-medium text-[#F4F1EC] transition-colors hover:bg-[#2A2D32]"
                    >
                      <Send className="h-4 w-4 shrink-0 text-[#C9A46A]" aria-hidden="true" />
                      <span>
                        {copy.viewing.telegramCta} ({config.contacts.telegramHandle})
                      </span>
                    </a>
                    <a
                      href={config.contacts.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#16181A]/30 bg-white px-5 text-sm font-medium text-[#16181A] transition-colors hover:border-[#16181A]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0 text-[#8C6D3B]" aria-hidden="true" />
                      <span>{copy.viewing.whatsappCta}</span>
                    </a>
                  </div>

                  <p className="pt-2 text-xs leading-relaxed text-[#52575E]">
                    {lang === 'ru' ? config.contacts.salesGalleryRu : config.contacts.salesGalleryEn}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Private Viewing Form with Auto-Populated Residence & 152-FZ Consent */}
          <div className="rounded-2xl border border-[#DDD7CD] bg-white p-6 shadow-sm sm:p-8">
            {submittedMode ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
                <CheckCircle2 className="h-12 w-12 text-[#8C6D3B]" aria-hidden="true" />
                <h3 className="mt-4 font-display text-[32px] font-normal text-[#16181A]">
                  {copy.viewing.successTitle}
                </h3>
                {selectedLot && (
                  <p className="mt-2 rounded-full bg-[#F4F1EC] px-4 py-1.5 font-mono-num text-xs text-[#16181A]">
                    {formatLotSummary(selectedLot)}
                  </p>
                )}
                <p className="mt-4 max-w-[420px] text-sm leading-relaxed text-[#52575E]">
                  {submittedMode === 'live' ? copy.viewing.successLive : copy.viewing.successDemo}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedMode(null);
                    setName('');
                    setContact('');
                    setComment('');
                    setConsent(false);
                  }}
                  className="mt-6 inline-flex min-h-[44px] items-center rounded-full border border-[#16181A] px-6 text-sm font-medium text-[#16181A] hover:bg-[#16181A] hover:text-[#F4F1EC]"
                >
                  {copy.viewing.sendAnother}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Hidden Honeypot field */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website-hp">Website</label>
                  <input
                    id="website-hp"
                    name="website"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </div>

                {/* Auto-populated Selected Lot Selector */}
                <div>
                  <label
                    htmlFor="viewing-lot"
                    className="mb-1.5 block text-xs font-semibold tracking-[0.04em] text-[#52575E] uppercase"
                  >
                    {copy.viewing.selectedLotLabel}
                  </label>
                  <select
                    id="viewing-lot"
                    value={selectedLot?.id || ''}
                    onChange={(e) => {
                      const found = lots.find((l) => l.id === e.target.value);
                      if (found) onSelectLot(found);
                    }}
                    className="min-h-[48px] w-full rounded-xl border border-[#D4CDC2] bg-[#FAF8F4] px-3.5 text-base font-medium text-[#16181A] focus:border-[#C9A46A] focus:outline-none"
                  >
                    {lots.map((l) => (
                      <option key={l.id} value={l.id}>
                        {formatLotSummary(l)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Visitor Name */}
                <div>
                  <label htmlFor="viewing-name" className="mb-1.5 block text-xs font-medium text-[#3E434A]">
                    {copy.viewing.nameLabel}
                  </label>
                  <input
                    id="viewing-name"
                    name="name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={copy.viewing.namePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-[#D4CDC2] bg-[#FAF8F4] px-4 text-base text-[#16181A] placeholder:text-[#8E8B85] focus:border-[#C9A46A] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Preferred Channel Tabs */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#3E434A]">
                    {copy.viewing.channelLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={copy.viewing.channelLabel}>
                    {(['telegram', 'phone', 'email'] as const).map((ch) => {
                      const active = channel === ch;
                      return (
                        <button
                          key={ch}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setChannel(ch);
                            setError(null);
                          }}
                          className={`min-h-[42px] rounded-xl border text-sm font-medium transition-colors ${
                            active
                              ? 'border-[#16181A] bg-[#16181A] text-[#F4F1EC]'
                              : 'border-[#D4CDC2] bg-[#FAF8F4] text-[#3E434A] hover:border-[#C9A46A]'
                          }`}
                        >
                          {copy.viewing.channels[ch]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dynamic Contact Input (strictly >= 16px text-base) */}
                <div>
                  <label htmlFor="viewing-contact" className="mb-1.5 block text-xs font-medium text-[#3E434A]">
                    {copy.viewing.contactLabel[channel]}
                  </label>
                  <input
                    id="viewing-contact"
                    name="contact"
                    type={channel === 'email' ? 'email' : channel === 'phone' ? 'tel' : 'text'}
                    required
                    placeholder={copy.viewing.contactPlaceholder[channel]}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-[#D4CDC2] bg-[#FAF8F4] px-4 text-base text-[#16181A] placeholder:text-[#8E8B85] focus:border-[#C9A46A] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Optional Comment */}
                <div>
                  <label htmlFor="viewing-comment" className="mb-1.5 block text-xs font-medium text-[#3E434A]">
                    {copy.viewing.commentLabel}
                  </label>
                  <textarea
                    id="viewing-comment"
                    name="comment"
                    rows={3}
                    placeholder={copy.viewing.commentPlaceholder}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full rounded-xl border border-[#D4CDC2] bg-[#FAF8F4] px-4 py-3 text-base text-[#16181A] placeholder:text-[#8E8B85] focus:border-[#C9A46A] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Mandatory 152-FZ Consent Checkbox + Clickable Policy Modal Link */}
                <div className="flex items-start gap-3">
                  <input
                    id="viewing-consent"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-1 h-5 w-5 shrink-0 cursor-pointer rounded border-[#BEB7AC] accent-[#16181A]"
                  />
                  <label htmlFor="viewing-consent" className="text-xs leading-relaxed text-[#52575E]">
                    {copy.viewing.consentPrefix}
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="font-medium text-[#16181A] underline decoration-[#C9A46A] underline-offset-4 hover:text-[#8C6D3B]"
                    >
                      {copy.viewing.consentLink}
                    </button>
                  </label>
                </div>

                {error && (
                  <p role="alert" className="rounded-xl border border-[#B54738]/30 bg-[#FDF3F2] px-4 py-2.5 text-sm text-[#8F2E22]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#16181A] px-6 text-[15px] font-semibold text-[#F4F1EC] transition-colors duration-200 hover:bg-[#2A2D32] disabled:opacity-60"
                >
                  {submitting ? copy.viewing.submitting : copy.viewing.submit}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
