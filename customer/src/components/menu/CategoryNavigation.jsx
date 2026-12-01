import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useMenu } from '../../context/MenuContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const getShortCategoryName = (name = '') => {
  if (name.includes('Shurba') || name.includes('Soup')) return 'Shurba';
  if (name.includes('Sulta') || name.includes('Salad')) return 'Salads';
  if (name.includes('Hummus')) return 'Hummus';
  if (name.includes('Cold Mezze')) return 'Cold Mezze';
  if (name.includes('Hot Mezze')) return 'Hot Mezze';
  if (name.includes('Clay Oven')) return 'Clay Oven';
  if (name.includes('Grill')) return 'Grills';
  if (name.includes('Shawarma')) return 'Shawarma';
  if (name.includes('Rice')) return 'Rice Pot';
  if (name.includes('Gravy') || name.includes('Stew')) return 'Gravy';
  if (name.includes('Rolls') || name.includes('Pockets')) return 'Rolls';
  if (name.includes('Dessert')) return 'Desserts';
  if (name.includes('Drinks')) return 'Drinks';
  if (name.includes('Beverage')) return 'Beverages';
  return name.split('/')[0].trim();
};

export const CategoryNavigation = () => {
  const {
    categories,
    activeCategory,
    setActiveCategory,
    scrollToCategory,
    isNavigatingRef,
    dishCountsByCategory,
  } = useMenu();

  const [isSticky, setIsSticky] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pointerMoved, setPointerMoved] = useState(false);

  const initialSectionRef = useRef(null);
  const stickyScrollContainerRef = useRef(null);
  const activeStickyPillRef = useRef(null);
  const trackRef = useRef(null);
  const x = useRef(0);
  const setWidthRef = useRef(0);
  const resumeTimerRef = useRef(null);
  const selectionPauseRef = useRef(null);
  const animationRef = useRef(null);

  const isInView = true; // section is always in view when rendered

  // Helper: Smoothly scroll an element into horizontal view inside its parent container
  const scrollContainerToChild = (container, child) => {
    if (!container || !child) return;
    const cRect = container.getBoundingClientRect();
    const childRect = child.getBoundingClientRect();

    if (childRect.left < cRect.left || childRect.right > cRect.right) {
      const targetLeft =
        child.offsetLeft -
        container.offsetLeft -
        (container.clientWidth / 2 - child.clientWidth / 2);

      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
    }
  };

  // Detect scroll position to show/hide sticky navigation bar
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (initialSectionRef.current) {
            const rect = initialSectionRef.current.getBoundingClientRect();
            setIsSticky((prev) => {
              if (!prev && rect.bottom <= 65) return true;
              if (prev && rect.bottom > 80) return false;
              return prev;
            });
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ScrollSpy tracking active category section
  useEffect(() => {
    const getSections = () => {
      return Array.from(document.querySelectorAll('section[data-category-id]'));
    };

    const sections = getSections();
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isNavigatingRef?.current) return;

        if (window.scrollY < 200) {
          setActiveCategory('all');
          return;
        }

        let bestId = null;
        let minDistance = Infinity;

        const allCurrentSections = getSections();
        allCurrentSections.forEach((sec) => {
          const rect = sec.getBoundingClientRect();
          if (rect.bottom > 140 && rect.top < window.innerHeight * 0.7) {
            const dist = Math.abs(rect.top - 145);
            if (dist < minDistance) {
              minDistance = dist;
              bestId = sec.getAttribute('data-category-id');
            }
          }
        });

        if (bestId) {
          setActiveCategory(bestId);
        }
      },
      {
        rootMargin: '-140px 0px -55% 0px',
        threshold: [0, 0.1, 0.25],
      }
    );

    sections.forEach((sec) => observer.observe(sec));

    const headerEl = document.getElementById('explore-categories') || document.getElementById('menu-header');
    if (headerEl) {
      observer.observe(headerEl);
    }

    return () => observer.disconnect();
  }, [categories, setActiveCategory, isNavigatingRef]);

  // Scroll active pill into view
  useEffect(() => {
    if (isSticky && stickyScrollContainerRef.current && activeStickyPillRef.current) {
      scrollContainerToChild(stickyScrollContainerRef.current, activeStickyPillRef.current);
    }
  }, [activeCategory, isSticky]);

  const handleCategoryClick = useCallback(
    (categoryId) => {
      scrollToCategory(categoryId);
      setIsPaused(true);
      if (selectionPauseRef.current) clearTimeout(selectionPauseRef.current);
      selectionPauseRef.current = setTimeout(() => setIsPaused(false), 3000);
    },
    [scrollToCategory]
  );

  // Set setWidth on mount / resize / category change
  useEffect(() => {
    if (trackRef.current) {
      setWidthRef.current = trackRef.current.offsetWidth / 2;
    }
  }, [categories]);

  // Tab visibility pause
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Manual drag handlers
  const dragStartXRef = useRef(0);
  const isDraggingRef = useRef(false);

  const handleDragStart = () => {
    dragStartXRef.current = x.current;
    setIsDragging(true);
    setIsPaused(true);
    setPointerMoved(false);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const handleDrag = (offsetX) => {
    setPointerMoved(true);
    x.current = dragStartXRef.current + offsetX;
  };

  const handleDragEnd = () => {
    isDraggingRef.current = false;
    setIsDragging(false);
    setPointerMoved(false);

    // Wrap x after drag ends
    const wrapped = wrap(-setWidthRef.current, 0, x.current);
    x.current = wrapped;

    resumeTimerRef.current = setTimeout(() => setIsPaused(false), 2000);
  };

  const handleClick = (e) => {
    if (pointerMoved) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  // Simple wrap function
  const wrap = (min, max, value) => {
    const range = max - min;
    if (range === 0) return min;
    const mod = ((value - min) % range + range) % range;
    return min + mod;
  };

  // Continuous slow auto-scroll using requestAnimationFrame
  useEffect(() => {
    let lastTime = 0;
    let animationId = null;
    const SPEED = 30; // pixels per second

    const animate = (time) => {
      if (lastTime) {
        const delta = time - lastTime;
        if (!isPaused && !isDragging && setWidthRef.current) {
          x.current = wrap(-setWidthRef.current, 0, x.current - (SPEED * delta) / 1000);
        }
      }
      lastTime = time;
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [isPaused, isDragging]);

  // Move track by one card (arrow buttons)
  const moveTrack = useCallback(
    (direction) => {
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
      setIsPaused(true);

      const CARD_STEP = 140 + 16;
      const step = direction === 'left' ? CARD_STEP : -CARD_STEP;

      x.current = wrap(-setWidthRef.current, 0, x.current - step);

      resumeTimerRef.current = setTimeout(() => setIsPaused(false), 2000);
    },
    [x]
  );

  const isAllCategoriesActive = activeCategory === 'all';

  if (!categories || categories.length === 0) return null;

  // Determine repeat count for wide screens
  const repeatCount = categories.length < 6 ? 4 : 2;

  const handleScrollLeft = () => {
    moveTrack('left');
  };

  const handleScrollRight = () => {
    moveTrack('right');
  };

  return (
    <>
      {/* ========================================================
          A: INITIAL SPACER SECTION (In Normal Document Flow)
          Keeps space for sticky bar to slide in below header.
          ======================================================== */}
      <section
        ref={initialSectionRef}
        id="explore-categories"
        className="w-full bg-section h-1"
        aria-hidden="true"
      />
    </>
  );
};