'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

// ============================================================================
// CONFIG – edit timing here
// ============================================================================
const HERO_CONFIG = {
  slideMs: 4000,       // full slide cycle (textIn + hold + textOut = 4s)
  textInMs: 900,       // text enter animation duration
  textOutMs: 500,      // text exit animation duration
  imageFadeMs: 1000,   // image crossfade duration
  stagger: 120,        // stagger between text layers
};

// Hold duration = slideMs - textInMs - textOutMs
const HOLD_MS = HERO_CONFIG.slideMs - HERO_CONFIG.textInMs - HERO_CONFIG.textOutMs;

const SLIDE_MS = HERO_CONFIG.slideMs;

const SLIDES = [
  {
    image: '/hero-1.png',
    alt: 'Lantern shelf shaped like a boat with a cushioned bench',
    script: 'Welcome to Qissa',
    title: 'Every plate tells a <em>story</em>',
    sub: 'Authentic Arabic flavours, slow-cooked recipes and warm lantern-lit evenings.',
    caption: 'Lantern-lit corners',
  },
  {
    image: '/hero-2.png',
    alt: 'Wooden tables with colourful carved chairs and cushions',
    script: 'Gather Around',
    title: 'Rustic tables, <em>warm</em> seats',
    sub: 'Share a feast with the people you love, the Arabian way.',
    caption: 'Rustic tables, warm seats',
  },
  {
    image: '/hero-3.png',
    alt: 'Colourful face mural with a camel caravan',
    script: 'Colour & Culture',
    title: 'Where every wall tells a <em>story</em>',
    sub: 'From desert caravans to hand-painted murals, every corner has a tale.',
    caption: 'Where every wall tells a story',
  },
  {
    image: '/hero-4.png',
    alt: 'Hamsa-eye painting above a rustic cabinet',
    script: 'Crafted Details',
    title: 'Hand-carved, <em>heartfelt</em>',
    sub: 'Carved jali chairs, rustic cabinets and symbols of good fortune.',
    caption: 'Hand-carved details',
  },
  {
    image: '/hero-5.png',
    alt: 'Pink glass pendant lamp, jali screen and mural',
    script: 'Evenings Glow',
    title: 'Evenings of colour & <em>light</em>',
    sub: 'Lantern light, warm spices and an unforgettable night out.',
    caption: 'Evenings of colour & light',
  },
];

// Text layer stagger delays (in ms)
const DELAY_SCRIPT = 0;
const DELAY_TITLE = HERO_CONFIG.stagger;
const DELAY_SUB = HERO_CONFIG.stagger * 2;
const DELAY_BUTTONS = HERO_CONFIG.stagger * 3;

export const HeroCarousel = () => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [phase, setPhase] = useState('in');
  const [dotKey, setDotKey] = useState(0);
  const isTabVisibleRef = useRef(true);
  const [touchStartX, setTouchStartX] = useState(null);
  const prefersReducedMotion = useRef(false);
  const isFirstMount = useRef(true);

  // ---------------------------------------------------------------
  // Setup
  // ---------------------------------------------------------------
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    prefersReducedMotion.current = mediaQuery.matches;
    const handler = (e) => { prefersReducedMotion.current = e.matches; };
    mediaQuery.addEventListener?.('change', handler);
    return () => mediaQuery.removeEventListener?.('change', handler);
  }, []);

  useEffect(() => {
    SLIDES.forEach((slide) => {
      const img = new Image();
      img.src = slide.image;
    });
  }, []);

  const location = useLocation();
  const navigate = useNavigate();

  const scrollToSection = useCallback((id) => {
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', `#${id}`);
    }
  }, []);

  const handleBookTable = useCallback((e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById('contact');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', '#contact');
    } else {
      navigate('/', { state: { scrollTo: 'contact' } });
      window.history.replaceState(null, '', '#contact');
    }
  }, [location, navigate]);

  const handleViewMenu = useCallback((e) => {
    e.preventDefault();
    navigate('/menu');
  }, [navigate]);

  // ---------------------------------------------------------------
  // Timer – setInterval autoplay, 4s slide cycle
  // ---------------------------------------------------------------
  const slideTimerRef = useRef(null);
  const phaseTimerRef = useRef(null);

  const clearSlideTimer = useCallback(() => {
    if (slideTimerRef.current) {
      clearInterval(slideTimerRef.current);
      slideTimerRef.current = null;
    }
  }, []);

  const clearPhaseTimer = useCallback(() => {
    if (phaseTimerRef.current) {
      clearTimeout(phaseTimerRef.current);
      phaseTimerRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    clearSlideTimer();
    clearPhaseTimer();
  }, [clearSlideTimer, clearPhaseTimer]);

  const startPhaseTimers = useCallback(() => {
    setPhase('in');
    phaseTimerRef.current = setTimeout(() => setPhase('hold'), HERO_CONFIG.textInMs);
    phaseTimerRef.current = setTimeout(() => setPhase('out'), HERO_CONFIG.slideMs - HERO_CONFIG.textOutMs);
  }, []);

  const startAutoplay = useCallback(() => {
    clearSlideTimer();
    startPhaseTimers();
    slideTimerRef.current = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SLIDES.length);
      setDotKey((k) => k + 1);
    }, HERO_CONFIG.slideMs);
  }, [startPhaseTimers]);

  const stopAutoplay = useCallback(() => {
    clearAllTimers();
  }, [clearAllTimers]);

  const restartAutoplay = useCallback(() => {
    stopAutoplay();
    startAutoplay();
  }, [stopAutoplay, startAutoplay]);

  const nextSlide = useCallback(() => {
    stopAutoplay();
    setActiveSlide((prev) => (prev + 1) % SLIDES.length);
    setDotKey((k) => k + 1);
    startAutoplay();
  }, [startAutoplay, stopAutoplay]);

  const prevSlide = useCallback(() => {
    stopAutoplay();
    setActiveSlide((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
    setDotKey((k) => k + 1);
    startAutoplay();
  }, [startAutoplay, stopAutoplay]);

  const handleIndicatorClick = useCallback(
    (index) => {
      stopAutoplay();
      setActiveSlide(index);
      setDotKey((k) => k + 1);
      startAutoplay();
    },
    [startAutoplay, stopAutoplay]
  );

  const handleTouchStart = (e) => setTouchStartX(e.touches[0].clientX);
  const handleTouchEnd = useCallback(
    (e) => {
      if (touchStartX === null) return;
      const diff = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(diff) > 50) {
        if (diff > 0) nextSlide(); else prevSlide();
      }
      setTouchStartX(null);
    },
    [touchStartX, nextSlide, prevSlide]
  );

  const handleKey = useCallback(
    (e) => {
      if (e.key === 'ArrowLeft') {
        prevSlide();
      } else if (e.key === 'ArrowRight') {
        nextSlide();
      }
    },
    [prevSlide, nextSlide]
  );

  // ---------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------
  useEffect(() => {
    const handleVisibility = () => {
      isTabVisibleRef.current = !document.hidden;
      if (!isTabVisibleRef.current) {
        stopAutoplay();
      } else {
        startAutoplay();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [startAutoplay, stopAutoplay]);

  useEffect(() => {
    startAutoplay();
    return () => stopAutoplay();
  }, [startAutoplay, stopAutoplay]);

  useEffect(() => {
    startPhaseTimers();
    return () => clearPhaseTimer();
  }, [activeSlide, startPhaseTimers, clearPhaseTimer]);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  // ---------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------
  const slide = SLIDES[activeSlide];
  const isMobile = window.innerWidth < 820;
  const reduced = prefersReducedMotion.current;

  // Text animation classes based on phase
  const isEnter = phase === 'in';
  const isExit = phase === 'out';

  return (
    <section
      id="hero"
      className="qs-hero relative w-full h-[100svh] min-h-[560px] overflow-hidden"
      style={{ background: 'var(--bg)', '--hero-interval': `${SLIDE_MS}ms` }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      touch-action="pan-y"
      tabIndex={0}
      aria-label="Hero carousel"
      role="region"
      aria-roledescription="carousel"
    >
      {/* Slides (crossfade images) */}
      <div className="qs-hero-slides absolute inset-0 overflow-hidden">
        {SLIDES.map((img, idx) => {
          const isActive = activeSlide === idx;
          return (
            <div
              key={`hero-slide-${idx}`}
              className="absolute inset-0"
              style={{
                backgroundImage: `url(${img.image})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
                opacity: isActive ? 1 : 0,
                transition: `opacity ${HERO_CONFIG.imageFadeMs}ms ease`,
                zIndex: isActive ? 1 : 0,
                transform: reduced || !isActive ? 'none' : 'scale(1.02)',
                animationName: reduced || !isActive ? 'none' : 'qs-ken-burns',
                animationDuration: reduced || !isActive ? '0ms' : `${SLIDE_MS}ms`,
                animationTimingFunction: 'ease-out',
                animationFillMode: 'forwards',
              }}
              aria-hidden="true"
            />
          );
        })}

        {/* Dark overlay gradient */}
        <div
          className="qs-hero-overlay absolute inset-0 z-10"
          style={{
            background: `
              linear-gradient(180deg, rgba(23,19,17,.75) 0%, rgba(23,19,17,.35) 45%, rgba(23,19,17,.9) 100%)
            `,
          }}
          aria-hidden="true"
        />
      </div>

      {/* Text content */}
      <div className="qs-hero-content absolute inset-0 z-20 flex flex-col justify-center items-center text-center px-[6vw]">
        {/* Eyebrow - static, does not animate per slide */}
        <span className="qs-eyebrow font-[Raleway] font-medium text-[0.85rem] leading-none tracking-[0.35em] uppercase text-[var(--gold)] mb-[1.2rem]">
          QISSA · BANGALORE
        </span>

        {/* Script line */}
        <div className="qs-layer qs-script">
          <span
            className={`qs-text-inner qs-script-inner ${isEnter ? 'qs-text-enter' : ''} ${isExit ? 'qs-text-exit' : ''}`}
            style={{
              animationDelay: `${DELAY_SCRIPT}ms`,
              fontFamily: '"Great Vibes", cursive',
              color: 'var(--gold)',
              fontSize: 'clamp(1.6rem, 3vw, 2.4rem)',
              letterSpacing: '1px',
            }}
          >
            {slide.script}
          </span>
        </div>

        {/* Title */}
        <div className="qs-layer qs-title">
          <h1
            className={`qs-text-inner qs-title-inner ${isEnter ? 'qs-text-enter' : ''} ${isExit ? 'qs-text-exit' : ''}`}
            style={{
              animationDelay: `${DELAY_TITLE}ms`,
              fontFamily: '"Playfair Display", serif',
              fontWeight: '700',
              color: 'var(--text-heading)',
              fontSize: 'clamp(2.6rem, 7vw, 5.8rem)',
              lineHeight: '1.05',
              maxWidth: '14ch',
            }}
            dangerouslySetInnerHTML={{ __html: slide.title }}
          />
        </div>

        {/* Subline */}
        <div className="qs-layer qs-sub">
          <p
            className={`qs-text-inner qs-sub-inner ${isEnter ? 'qs-text-enter' : ''} ${isExit ? 'qs-text-exit' : ''}`}
            style={{
              animationDelay: `${DELAY_SUB}ms`,
              fontFamily: 'Raleway, sans-serif',
              fontWeight: '400',
              color: 'var(--text-body-bright)',
              fontSize: 'clamp(1rem, 1.6vw, 1.2rem)',
              maxWidth: '520px',
            }}
          >
            {slide.sub}
          </p>
        </div>

        {/* Buttons - fixed, animate once on first load */}
        <div className="qs-layer qs-actions">
          <div
            className={`qs-text-inner qs-actions-inner ${isFirstMount.current ? 'qs-text-enter' : ''}`}
            style={{
              animationDelay: `${DELAY_BUTTONS}ms`,
              animationPlayState: reduced ? 'paused' : 'running',
            }}
          >
            <div className="qs-hero-actions flex flex-col sm:flex-row items-center justify-center gap-[1rem] flex-wrap">
              <button
                type="button"
                onClick={handleBookTable}
                className="qs-btn qs-btn-primary font-[Raleway] font-semibold text-[0.9rem] leading-none uppercase px-[1.4rem] py-[0.75rem] rounded-[6px] text-[var(--on-gold)] transition-all duration-300 hover:brightness-110 hover:-translate-y-[1px] whitespace-nowrap"
                style={{
                  background: 'var(--gold-grad)',
                  boxShadow: '0 4px 16px rgba(217, 157, 38, 0.3)',
                }}
              >
                Book a Table
              </button>
              <button
                type="button"
                onClick={handleViewMenu}
                className="qs-btn qs-btn-secondary font-[Raleway] font-semibold text-[0.9rem] leading-none uppercase px-[1.4rem] py-[0.75rem] rounded-[6px] text-[var(--text-heading)] border border-[var(--border-light)] bg-transparent transition-all duration-300 hover:border-[var(--gold)] hover:text-[var(--gold)] whitespace-nowrap"
              >
                View Menu
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Caption (mobile hidden) */}
      {!isMobile && (
        <div
          className="qs-caption absolute bottom-[34px] left-[5vw] z-20 hidden md:block"
          style={{ fontSize: '0.78rem', letterSpacing: '0.2em', textTransform: 'uppercase', opacity: 0.8, color: 'var(--text-heading)' }}
        >
          {slide.caption}
        </div>
      )}

      {/* Controls (arrows hidden on mobile) */}
      {!isMobile && (
        <div className="qs-controls absolute bottom-[28px] right-[5vw] z-20 flex items-center gap-[0.7rem] hidden md:flex">
          <button
            onClick={() => { prevSlide(); }}
            className="qs-arrow qs-arrow-prev w-[40px] h-[40px] rounded-full border border-[var(--border-light)] text-[var(--text-heading)] flex items-center justify-center transition-all duration-300 hover:border-[var(--gold)] hover:text-[var(--gold)] focus:outline-none focus:ring-2 focus:ring-[var(--gold)] focus:ring-offset-2 focus:ring-offset-[var(--bg)]"
            aria-label="Previous slide"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="qs-dots flex items-center gap-2.5" role="tablist" aria-label="Slide indicators">
            {SLIDES.map((_, idx) => (
              <button
                key={idx}
                onClick={() => handleIndicatorClick(idx)}
                role="tab"
                aria-selected={activeSlide === idx}
                aria-label={`Go to slide ${idx + 1}`}
                className="qs-dot relative w-[36px] h-[3px] transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[var(--gold)] focus:ring-offset-2 focus:ring-offset-[var(--bg)]"
              >
                <span
                  key={dotKey}
                  className="qs-dot-fill absolute inset-0 h-full bg-[var(--gold)] origin-left qs-dot-fill-animate"
                  style={{
                    transformOrigin: 'left center',
                  }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>

          <button
            onClick={() => { nextSlide(); }}
            className="qs-arrow qs-arrow-next w-[40px] h-[40px] rounded-full border border-[var(--border-light)] text-[var(--text-heading)] flex items-center justify-center transition-all duration-300 hover:border-[var(--gold)] hover:text-[var(--gold)] focus:outline-none focus:ring-2 focus:ring-[var(--gold)] focus:ring-offset-2 focus:ring-offset-[var(--bg)]"
            aria-label="Next slide"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Mobile dots */}
      {isMobile && (
        <div className="qs-dots-mobile absolute bottom-[24px] left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 md:hidden" role="tablist" aria-label="Slide indicators">
          {SLIDES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => handleIndicatorClick(idx)}
              role="tab"
              aria-selected={activeSlide === idx}
              aria-label={`Go to slide ${idx + 1}`}
                className="qs-dot relative w-[24px] h-[3px] transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[var(--gold)] focus:ring-offset-2 focus:ring-offset-[var(--bg)]"
            >
              <span
                className="absolute inset-0 h-full bg-[var(--gold)] origin-left"
                style={{
                  transform: `scaleX(${activeSlide === idx ? 'var(--qs-dot-progress, 0)' : '0'})`,
                  transformOrigin: 'left center',
                  transition: activeSlide === idx ? `transform ${SLIDE_MS}ms linear` : 'none',
                }}
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
