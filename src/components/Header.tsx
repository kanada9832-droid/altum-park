import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { Lang } from '../types';
import { getCopy } from '../i18n/translations';

interface HeaderProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  onNavigate: (id: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ lang, onToggleLang, onNavigate }) => {
  const copy = getCopy(lang);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const navItems = [
    { id: 'hero', label: copy.nav.facade },
    { id: 'dollhouse', label: copy.nav.dollhouse },
    { id: 'catalog', label: copy.nav.catalog },
    { id: 'anatomy', label: copy.nav.anatomy },
    { id: 'viewing', label: copy.nav.viewing },
  ];

  const handleLink = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-[#C9A46A] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[#0F1112]"
      >
        {copy.skipToContent}
      </a>

      <header
        className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
          scrolled
            ? 'border-b border-white/10 bg-[#0F1112]/90 backdrop-blur-md'
            : 'border-b border-transparent bg-gradient-to-b from-[#0F1112]/80 to-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between px-4 sm:px-6 lg:px-10">
          <a
            href="#hero"
            onClick={(e) => handleLink(e, 'hero')}
            className="flex items-baseline gap-2.5 text-[#F4F1EC] focus-visible:outline-none"
          >
            <span className="font-display text-[22px] font-medium tracking-[0.22em] uppercase">
              ALTUM PARK
            </span>
          </a>

          <nav aria-label={lang === 'ru' ? 'Основная навигация' : 'Primary navigation'} className="hidden items-center gap-7 lg:flex">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleLink(e, item.id)}
                className="text-[13px] font-medium tracking-[0.04em] text-[#D7D4CE] transition-colors duration-200 hover:text-[#C9A46A]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label={lang === 'ru' ? 'Выбор языка' : 'Language selector'}
              className="flex items-center rounded-full border border-white/15 bg-white/[0.04] p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => onToggleLang('ru')}
                aria-pressed={lang === 'ru'}
                className={`min-h-[30px] min-w-[34px] rounded-full px-2.5 font-mono-num text-[11px] font-medium transition-colors duration-200 ${
                  lang === 'ru'
                    ? 'bg-[#F4F1EC] text-[#0F1112]'
                    : 'text-[#B8B5AE] hover:text-[#F4F1EC]'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => onToggleLang('en')}
                aria-pressed={lang === 'en'}
                className={`min-h-[30px] min-w-[34px] rounded-full px-2.5 font-mono-num text-[11px] font-medium transition-colors duration-200 ${
                  lang === 'en'
                    ? 'bg-[#F4F1EC] text-[#0F1112]'
                    : 'text-[#B8B5AE] hover:text-[#F4F1EC]'
                }`}
              >
                EN
              </button>
            </div>

            <a
              href="#viewing"
              onClick={(e) => handleLink(e, 'viewing')}
              className="hidden items-center rounded-full border border-[#C9A46A]/60 bg-[#C9A46A]/10 px-4 py-2 text-[13px] font-medium text-[#F4F1EC] transition-colors duration-200 hover:border-[#C9A46A] hover:bg-[#C9A46A]/20 lg:inline-flex"
            >
              {copy.nav.cta}
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={copy.nav.openMenu}
              aria-expanded={menuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/[0.05] text-[#F4F1EC] lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Fullscreen darkened mobile navigation overlay */}
      {menuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'ru' ? 'Мобильное меню' : 'Mobile menu'}
          className="fixed inset-0 z-50 flex flex-col bg-[#0F1112]/96 backdrop-blur-lg lg:hidden"
        >
          <div className="flex h-16 items-center justify-between border-b border-white/10 px-4 sm:px-6">
            <span className="font-display text-[20px] font-medium tracking-[0.22em] text-[#F4F1EC] uppercase">
              ALTUM PARK
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label={copy.nav.closeMenu}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-[#F4F1EC]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav className="flex flex-1 flex-col justify-center gap-3 px-6 py-8">
            {navItems.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleLink(e, item.id)}
                className="flex min-h-[52px] items-center justify-between border-b border-white/10 py-3 font-display text-3xl text-[#F4F1EC] transition-colors hover:text-[#C9A46A]"
              >
                <span>{item.label}</span>
              </a>
            ))}

            <div className="mt-8">
              <a
                href="#viewing"
                onClick={(e) => handleLink(e, 'viewing')}
                className="flex min-h-[52px] w-full items-center justify-center rounded-full border border-[#C9A46A] bg-[#C9A46A]/15 px-6 text-[15px] font-medium text-[#F4F1EC]"
              >
                {copy.nav.cta}
              </a>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};
