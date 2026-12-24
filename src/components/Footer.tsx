import React from 'react';
import { MessageCircle, Send } from 'lucide-react';
import type { Lang, SiteConfig } from '../types';
import { getCopy } from '../i18n/translations';

interface FooterProps {
  lang: Lang;
  config: SiteConfig | null;
  onOpenPrivacy: () => void;
}

export const Footer: React.FC<FooterProps> = ({ lang, config, onOpenPrivacy }) => {
  const copy = getCopy(lang);

  return (
    <footer className="border-t border-white/10 bg-[#0F1112] py-12 text-[#B8B5AE]">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-8 border-b border-white/10 pb-8 md:grid-cols-3">
          <div>
            <div className="font-display text-2xl tracking-[0.22em] text-[#F4F1EC] uppercase">
              ALTUM PARK
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-[#9A9892]">
              {config
                ? lang === 'ru'
                  ? config.brand.locationRu
                  : config.brand.locationEn
                : ''}
            </p>
          </div>

          {config && (
            <div className="text-xs leading-relaxed">
              <div className="font-semibold text-[#F4F1EC]">{copy.footer.requisitesTitle}</div>
              <p className="mt-2 text-[#A8A6A0]">
                {lang === 'ru' ? config.legal.companyNameRu : config.legal.companyNameEn}
              </p>
              <p className="mt-1 font-mono-num text-[#9A9892]">
                {copy.footer.innLabel}: {config.legal.inn} · {copy.footer.ogrnLabel}: {config.legal.ogrn}
              </p>
              <p className="mt-1 text-[#9A9892]">
                {lang === 'ru' ? config.legal.addressRu : config.legal.addressEn}
              </p>
            </div>
          )}

          {config && (
            <div className="flex flex-col items-start gap-2.5 text-xs md:items-end">
              <a
                href={config.contacts.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#F4F1EC] hover:text-[#C9A46A]"
              >
                <Send className="h-3.5 w-3.5 text-[#C9A46A]" aria-hidden="true" />
                <span>Telegram: {config.contacts.telegramHandle}</span>
              </a>
              <a
                href={config.contacts.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[#F4F1EC] hover:text-[#C9A46A]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#C9A46A]" aria-hidden="true" />
                <span>WhatsApp: {config.contacts.phoneDisplay}</span>
              </a>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="mt-1 text-left text-[#DFC394] underline decoration-[#C9A46A]/60 underline-offset-4 hover:text-[#F4F1EC]"
              >
                {copy.footer.privacyLink}
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col justify-between gap-3 text-[11px] leading-relaxed text-[#8E8C86] sm:flex-row sm:items-center">
          <p>
            {config
              ? lang === 'ru'
                ? config.brand.disclaimerRu
                : config.brand.disclaimerEn
              : ''}
          </p>
          <span className="shrink-0 font-mono-num">© 2026 ALTUM PARK</span>
        </div>
      </div>
    </footer>
  );
};
