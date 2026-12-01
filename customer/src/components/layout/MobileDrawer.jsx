import React, { useCallback, useEffect, useRef } from 'react';
import { useMenu } from '../../context/MenuContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

const NAV = [
  { label: 'Home', id: 'top', type: 'scroll', to: '/' },
  { label: 'Menu', id: 'menu', type: 'route', to: '/menu' },
  { label: 'Our Story', id: 'story', type: 'scroll', to: '#story' },
  { label: 'Gallery', id: 'gallery', type: 'scroll', to: '#gallery' },
  { label: 'Contact', id: 'contact', type: 'scroll', to: '#contact' },
  { label: 'Wishlist', id: 'wishlist', type: 'route', to: '/wishlist' },
];

export const MobileDrawer = ({ isOpen, onClose }) => {
  const { currentTable } = useMenu();
  const location = useLocation();
  const navigate = useNavigate();
  const drawerRef = useRef(null);
  const previousFocusRef = useRef(null);
  const previousPathRef = useRef(location.pathname);
  const prefersReducedMotion = useReducedMotion();

  const closeDrawer = useCallback(() => onClose(), [onClose]);

  useEffect(() => {
    if (previousPathRef.current !== location.pathname) {
      previousPathRef.current = location.pathname;
      if (isOpen) closeDrawer();
    }
  }, [location.pathname, isOpen, closeDrawer]);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawerRef.current?.querySelector('[data-drawer-close]')?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    };
  }, [isOpen]);

  const handleKeyDown = useCallback((event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeDrawer();
      return;
    }

    if (event.key !== 'Tab' || !drawerRef.current) return;
    const focusable = Array.from(
      drawerRef.current.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
    );
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }, [closeDrawer]);

  const isActive = (link) => {
    if (link.type === 'route') {
      return link.to === '/menu'
        ? location.pathname.startsWith('/menu')
        : location.pathname === link.to;
    }
    return location.pathname === '/' &&
      (location.hash === `#${link.id}` || (!location.hash && link.id === 'top'));
  };

  const handleNavClick = (event, link) => {
    event.preventDefault();
    closeDrawer();

    if (link.type === 'route') {
      navigate(link.to);
      return;
    }

    if (location.pathname === '/') {
      if (link.id === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById(link.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.history.replaceState(window.history.state, '', `#${link.id}`);
    } else {
      navigate('/', { state: { scrollTo: link.id } });
    }
  };

  const handleReserve = () => {
    closeDrawer();
    if (location.pathname === '/') {
      document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/', { state: { scrollTo: 'contact' } });
    }
    window.history.replaceState(window.history.state, '', '#contact');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
            className="fixed inset-0 z-[1050] bg-black/60 backdrop-blur-sm"
            onClick={closeDrawer}
            aria-hidden="true"
          />

          <motion.aside
            ref={drawerRef}
            id="mobile-nav-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={prefersReducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 30 }}
            onKeyDown={handleKeyDown}
            className="fixed inset-y-0 right-0 z-[1060] flex h-[100dvh] w-[min(88vw,360px)] max-w-full flex-col overscroll-contain border-l border-[#3d3629] bg-[#171311] text-[#f1ede4] shadow-[0_0_40px_rgba(0,0,0,.6)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div className="flex items-center justify-between border-b border-[#3d3629] px-5 py-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#d99d26]">
                  <span lang="ar" className="font-serif text-2xl font-bold leading-none text-white">ق</span>
                </div>
                <div className="flex min-w-0 flex-col items-start gap-[2px]">
                  <div className="flex items-baseline gap-2">
                    <span className="font-serif text-2xl font-bold leading-none text-white">Qissa</span>
                    <span dir="rtl" lang="ar" className="font-serif text-lg font-bold leading-none text-[#d99d26]">قصة</span>
                  </div>
                  <span className="font-sans text-[.6rem] font-semibold uppercase leading-tight tracking-[.2em] text-white">ARABIC RESTAURANT</span>
                </div>
              </div>
              <button
                type="button"
                data-drawer-close
                onClick={closeDrawer}
                aria-label="Close menu"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#3d3629] bg-[#1d1815] text-white transition-colors hover:text-[#d99d26]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-2 overflow-y-auto px-5 py-5" aria-label="Main navigation">
              {NAV.map((link) => (
                <a
                  key={link.id}
                  href={link.to}
                  onClick={(event) => handleNavClick(event, link)}
                  aria-current={isActive(link) ? 'page' : undefined}
                  className={`flex min-h-12 w-full items-center rounded-xl px-4 py-3 text-left text-lg font-medium transition-colors ${
                    isActive(link)
                      ? 'bg-[#d99d26] font-bold text-[#171311]'
                      : 'text-[#f1ede4] hover:bg-[#1d1815] hover:text-[#d99d26]'
                  }`}
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="mt-auto space-y-4 border-t border-[#3d3629] px-5 pt-4">
              {currentTable && (
                <div>
                  <span className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#d99d26]/30 bg-[#d99d26]/10 px-4 text-sm font-bold text-[#d99d26]">
                    Table {currentTable.label}
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={handleReserve}
                className="mb-4 flex min-h-12 w-full items-center justify-center rounded-xl px-4 py-3 font-sans text-sm font-bold uppercase text-[#171311] transition-all hover:brightness-110"
                style={{
                  background: 'linear-gradient(90deg,#ac8028,#d89d26 50%,#af8228)',
                  boxShadow: '0 4px 16px rgba(217, 157, 38, 0.3)',
                }}
              >
                Reserve a Table
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};

export default MobileDrawer;
