import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Lang } from '../types';
import { getCopy } from '../i18n/translations';

interface PrivacyModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ open, lang, onClose }) => {
  const copy = getCopy(lang);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1112]/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[88svh] w-full max-w-[680px] overflow-y-auto rounded-2xl border border-[#DDD7CD] bg-[#FAF8F4] p-6 text-[#16181A] shadow-2xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2DBD0] pb-4">
          <h2 id="privacy-modal-title" className="font-display text-[28px] leading-tight font-normal">
            {copy.privacy.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.privacy.close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D4CDC2] bg-white text-[#16181A] hover:border-[#16181A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed text-[#3E434A]">
          {copy.privacy.sections.map((sec) => (
            <div key={sec.heading}>
              <h3 className="font-semibold text-[#16181A]">{sec.heading}</h3>
              <p className="mt-1.5">{sec.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
