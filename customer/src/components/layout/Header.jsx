import React, { useState, useEffect, useCallback } from 'react';
import { useMenu } from '../../context/MenuContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { MobileDrawer } from './MobileDrawer';
import { Menu, X } from 'lucide-react';

export const Header = ({ onSearchClick, solid }) => {
  const { currentLanguage, setCurrentLanguage } = useMenu();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeLink, setActiveLink] = useState('top');
  const location = useLocation();
  const navigate = useNavigate();

  const isArabic = currentLanguage === 'ar';
  const toggleLanguage = () => setCurrentLanguage(currentLanguage === 'en' ? 'ar' : 'en');

  // Derive solid from route unless explicitly overridden by prop
  const isSolid = solid !== undefined ? solid : location.pathname !== '/';

  const NAV = [
    { label: 'Home', type: 'scroll', id: 'top' },
    { label: 'Menu', type: 'route', id: 'menu', to: '/menu' },
    { label: 'Our Story', type: 'scroll', id: 'story' },
    { label: 'Gallery', type: 'scroll', id: 'gallery' },
    { label: 'Contact', type: 'scroll', id: 'contact' },
    { label: 'Wishlist', type: 'route', id: 'wishlist', to: '/wishlist' },
  ];

  const handleNavClick = useCallback((e, link) => {
    e.preventDefault();
    setMobileOpen(false);
    setActiveLink(link.id);

    if (link.type === 'route') {
      navigate(link.to);
      return;
    }

    // type === 'scroll'
    if (location.pathname === '/') {
      if (link.id === 'top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const el = document.getElementById(link.id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      window.history.replaceState(window.history.state, '', `#${link.id}`);
    } else {
      navigate('/', { state: { scrollTo: link.id } });
    }
  }, [location.pathname, navigate]);

  // Cross-page scroll-to from location state
  useEffect(() => {
    if (location.pathname === '/' && location.state?.scrollTo) {
      const id = location.state.scrollTo;
      const tryScroll = (attempts) => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          navigate(location.pathname, { replace: true, state: null });
        } else if (attempts > 0) {
          requestAnimationFrame(() => tryScroll(attempts - 1));
        }
      };
      tryScroll(100);
    }
  }, [location, navigate]);

  // Initial hash scroll on page load
  useEffect(() => {
    if (location.pathname === '/' && location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Active link based on pathname (for wishlist page and hash navigation)
  useEffect(() => {
    if (location.pathname.startsWith('/menu')) {
      setActiveLink('menu');
    } else if (location.pathname === '/wishlist') {
      setActiveLink('wishlist');
    } else if (location.pathname === '/') {
      if (location.hash) {
        const id = location.hash.replace('#', '');
        setActiveLink(id === 'top' ? 'top' : id);
      } else {
        setActiveLink('top');
      }
    }
  }, [location.pathname, location.hash]);

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <header
        className={`qs-header-fixed fixed top-0 left-0 right-0 z-[1000] flex items-center justify-between px-[5vw] transition-all duration-350 ease-out select-none
          ${isSolid || scrolled
            ? 'bg-[var(--bg)] shadow-[0_6px_20px_rgba(0,0,0,.25)] py-[14px]'
            : 'bg-transparent py-[18px]'
          }`}
        style={{
          paddingTop: `calc(${isSolid || scrolled ? 14 : 18}px + env(safe-area-inset-top))`,
          ...((isSolid || scrolled) && { paddingTop: 'calc(14px + env(safe-area-inset-top))' })
        }}
        role="banner"
      >
        <div className="flex items-center gap-4 min-w-0">
<a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              setActiveLink('top');
              if (location.pathname === '/') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              } else {
                navigate('/', { state: { scrollTo: 'top' } });
              }
              window.history.replaceState(window.history.state, '', '#top');
            }}
            className="flex items-center gap-3 w-auto flex-none text-decoration-none" aria-label="Qissa Arabic Restaurant" style={{ width: 'auto', flex: 'none' }}
          >
            <div className="w-[52px] h-[52px] max-[479px]:w-[44px] max-[479px]:h-[44px] rounded-full bg-[#d99d26] flex items-center justify-center shrink-0">
              <span style={{ fontFamily: '"Amiri", "Noto Naskh Arabic", serif', fontWeight: 700, fontSize: '1.9rem', lineHeight: 1, color: '#ffffff' }}>ق</span>
            </div>
            <div className="flex flex-col items-start gap-[2px]">
              <div className="flex items-baseline gap-[10px]">
                <span style={{ fontFamily: '"Playfair Display", serif', fontWeight: 700, fontSize: '2rem', lineHeight: 1, letterSpacing: 'normal', color: '#ffffff', textTransform: 'none', ...( !(isSolid || scrolled) && { textShadow: '0 1px 8px rgba(0,0,0,.45)' }) }} className="max-[479px]:text-[1.65rem]">Qissa</span>
                <span dir="rtl" lang="ar" style={{ fontFamily: '"Amiri", "Noto Naskh Arabic", serif', fontWeight: 700, fontSize: '1.4rem', lineHeight: 1, color: '#d99d26', ...( !(isSolid || scrolled) && { textShadow: '0 1px 8px rgba(0,0,0,.45)' }) }} className="max-[479px]:text-[1.2rem]">قصة</span>
              </div>
              <span style={{ fontFamily: '"Raleway", sans-serif', fontWeight: 600, fontSize: '.7rem', lineHeight: 1.2, letterSpacing: '.2em', textTransform: 'uppercase', color: '#ffffff', whiteSpace: 'nowrap', ...( !(isSolid || scrolled) && { textShadow: '0 1px 8px rgba(0,0,0,.45)' }) }} className="max-[479px]:text-[.6rem]">ARABIC RESTAURANT</span>
            </div>
          </a>
        </div>

        <div className="flex items-center justify-center gap-[2.5rem] flex-1 min-w-0">
          <nav className="hidden lg:flex items-center gap-[1.25rem] xl:gap-[2.5rem]" aria-label="Main navigation" role="navigation">
            {NAV.map((link) => (
              <a
                key={link.id}
                href={link.type === 'scroll' ? `#${link.id}` : link.to}
                onClick={(e) => handleNavClick(e, link)}
                className={`font-[Raleway] font-medium text-[1rem] leading-none text-[var(--text-heading)] transition-colors duration-300 relative after:content-[''] after:absolute after:bottom-[-6px] after:left-0 after:h-[1px] after:bg-[var(--gold)] after:origin-left after:transition-transform after:duration-300 ${
                  activeLink === link.id || (activeLink === link.type && link.type === 'route')
                    ? 'text-[var(--gold)] after:scale-x-100'
                    : 'after:scale-x-0 hover:after:scale-x-100 hover:text-[var(--gold)]'
                }`}
                aria-current={activeLink === link.id ? 'page' : undefined}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              setActiveLink('contact');
              if (location.pathname === '/') {
                const el = document.getElementById('contact');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              } else {
                navigate('/', { state: { scrollTo: 'contact' } });
              }
              window.history.replaceState(window.history.state, '', '#contact');
            }}
            className="font-[Raleway] font-semibold text-[0.9rem] leading-none uppercase px-[1.4rem] py-[0.75rem] rounded-[6px] text-[var(--on-gold)] transition-all duration-300 hover:brightness-110 hover:-translate-y-[1px] whitespace-nowrap hidden lg:inline-flex"
            style={{
              background: 'var(--gold-grad)',
              boxShadow: '0 4px 16px rgba(217, 157, 38, 0.3)',
            }}
          >
            Reserve a Table
          </a>
        </div>

        <button
          type="button"
          className="lg:hidden flex items-center justify-center w-11 h-11 shrink-0 rounded-full text-[var(--text-heading)] hover:text-[var(--gold)] transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-panel"
        >
          {mobileOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
        </button>
      </header>

      <MobileDrawer isOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
};
