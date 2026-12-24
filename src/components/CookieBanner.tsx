import React, { useEffect, useState } from 'react';
import type { Lang } from '../types';
import { getCopy } from '../i18n/translations';

const STORAGE_KEY = 'altum_park_cookie_accepted_v1';

interface CookieBannerProps {
  lang: Lang;
  onOpenPrivacy: () => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ lang, onOpenPrivacy }) => {
  const copy = getCopy(lang);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === '1') {
        return;
      }
    } catch {
      // ignore storage errors
    }

    const onScroll = () => {
      if (window.scrollY > 180) {
        setVisible(true);
        // Detach immediately once shown
        window.removeEventListener('scroll', onScroll);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleAccept = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="region"
      aria-label={lang === 'ru' ? 'Уведомление о cookie' : 'Cookie notice'}
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-[680px] rounded-2xl border border-white/15 bg-[#14171A]/95 p-4 text-[#F4F1EC] shadow-2xl backdrop-blur-md sm:flex sm:items-center sm:justify-between sm:gap-5 sm:px-5"
    >
      <p className="text-xs leading-relaxed text-[#D0CDC7]">
        {copy.cookie.text}{' '}
        <button
          type="button"
          onClick={onOpenPrivacy}
          className="font-medium text-[#DFC394] underline underline-offset-4 hover:text-[#F4F1EC]"
        >
          {copy.cookie.policy}
        </button>
      </p>
      <button
        type="button"
        onClick={handleAccept}
        className="mt-3 inline-flex min-h-[40px] w-full shrink-0 items-center justify-center rounded-full border border-[#C9A46A] bg-[#C9A46A]/20 px-5 text-xs font-semibold text-[#F4F1EC] transition-colors hover:bg-[#C9A46A]/35 sm:mt-0 sm:w-auto"
      >
        {copy.cookie.accept}
      </button>
    </aside>
  );
};
