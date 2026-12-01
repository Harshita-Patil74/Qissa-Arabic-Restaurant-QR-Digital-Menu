import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useMenu } from '../../context/MenuContext';
import { Link } from 'react-router-dom';
import { motion, useMotionValue } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react';

const FALLBACK_CATEGORY_IMAGE = 'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?auto=format&fit=crop&w=400&q=80';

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

export const CategoryCarousel = () => {
  const { categories, selectCategory } = useMenu();
  const [isPaused, setIsPaused] = useState(false);

  const trackRef = useRef(null);
  const x = useMotionValue(0);
  const setWidthRef = useRef(0);
  const animationRef = useRef(null);
  const pointerMovedRef = useRef(false);
  const resumeTimerRef = useRef(null);
  const dragStartXRef = useRef(0);

  const isReducedMotion = typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  // Simple wrap function
  const wrap = (min, max, value) => {
    const range = max - min;
    if (range === 0) return min;
    const mod = ((value - min) % range + range) % range;
    return min + mod;
  };

  // Continuous slow auto-scroll using requestAnimationFrame
  useEffect(() => {
    if (isReducedMotion) return;
    let lastTime = 0;
    let animationId = null;
    const SPEED = 30; // pixels per second

    const animate = (time) => {
      if (lastTime) {
        const delta = time - lastTime;
        if (!isPaused && setWidthRef.current) {
          x.set(wrap(-setWidthRef.current, 0, x.get() - (SPEED * delta) / 1000));
        }
      }
      lastTime = time;
      animationId = requestAnimationFrame(animate);
    };

    animationId = requestAnimationFrame(animate);
    return () => {
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [isPaused, isReducedMotion]);

  const handleClick = (e) => {
    if (pointerMovedRef.current) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const handleCategoryCardClick = (slug) => {
    selectCategory(slug);
  };

  const handleDragStart = () => {
    dragStartXRef.current = x.get();
    pointerMovedRef.current = false;
    setIsPaused(true);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const handleDrag = (offsetX) => {
    pointerMovedRef.current = true;
    x.set(dragStartXRef.current + offsetX);
  };

  const handleDragEnd = () => {
    pointerMovedRef.current = false;
    const wrapped = wrap(-setWidthRef.current, 0, x.get());
    x.set(wrapped);
    resumeTimerRef.current = setTimeout(() => setIsPaused(false), 2000);
  };

  const moveTrack = useCallback(
    (direction) => {
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
      setIsPaused(true);

      const CARD_STEP = 140 + 16;
      const step = direction === 'left' ? -CARD_STEP : CARD_STEP;

      x.set(wrap(-setWidthRef.current, 0, x.get() - step));

      resumeTimerRef.current = setTimeout(() => setIsPaused(false), 2000);
    },
    [x]
  );

  const handleScrollLeft = () => {
    moveTrack('left');
  };

  const handleScrollRight = () => {
    moveTrack('right');
  };

  if (!categories || categories.length === 0) return null;

  // Determine repeat count for wide screens
  const repeatCount = categories.length < 6 ? 4 : 2;

  return (
    <div id="explore-categories" className="bg-[#322c29]">
      <div className="flex items-center justify-between w-full mb-6">
        <div className="flex items-center gap-3">
          <div className="w-[44px] h-[44px] rounded-full bg-[linear-gradient(135deg,#ac8028_0%,#d89d26_50%,#af8228_100%)] flex items-center justify-center">
            <Heart className="w-5 h-5 fill-white" />
          </div>
          <h2 className="font-serif text-[1.6rem] sm:text-[1.35rem] font-bold leading-1.2 whitespace-nowrap" style={{ color: '#f1ede4' }}>
            Explore by Category
          </h2>
        </div>
        <Link
          to="/menu"
          className="flex items-center gap-1.5 whitespace-nowrap text-[0.95rem] font-sans font-semibold no-underline transition-colors hover:no-underline"
          style={{ color: '#d99d26', textDecoration: 'none' }}
        >
          <span>View All</span>
          <ChevronRight className="w-4 h-4" style={{ stroke: '#d99d26', fill: 'none' }} />
        </Link>
      </div>

      <div
        className="relative overflow-hidden py-3 group"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
          <div
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              maskImage: 'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
              WebkitMaskImage: 'linear-gradient(to right, transparent, black 6%, black 94%, transparent)',
            }}
          />

          <button
            type="button"
            onClick={handleScrollLeft}
            aria-label="Previous categories"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-[44px] h-[44px] rounded-full bg-[#171311]/80 border border-[#d99d26] shadow flex items-center justify-center transition-all duration-200 cursor-pointer hover:bg-[#d99d26]/18 focus-visible:ring-2 focus-visible:ring-[#d99d26] focus-visible:ring-offset-2"
          >
            <ChevronLeft className="w-4 h-4" style={{ stroke: '#d99d26', fill: 'none' }} />
          </button>

          <button
            type="button"
            onClick={handleScrollRight}
            aria-label="Next categories"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-[44px] h-[44px] rounded-full bg-[#171311]/80 border border-[#d99d26] shadow flex items-center justify-center transition-all duration-200 cursor-pointer hover:bg-[#d99d26]/18 focus-visible:ring-2 focus-visible:ring-[#d99d26] focus-visible:ring-offset-2"
          >
            <ChevronRight className="w-4 h-4" style={{ stroke: '#d99d26', fill: 'none' }} />
          </button>

          <motion.div
            ref={trackRef}
            style={{ x }}
            drag="x"
            dragMomentum={false}
            dragConstraints={{ left: -setWidthRef.current, right: 0 }}
            onDragStart={handleDragStart}
            onDrag={(event, point, info) => {
              handleDrag(info.offset.x);
            }}
            onDragEnd={handleDragEnd}
            className="flex w-max gap-4 will-change-transform"
          >
            {[...Array(repeatCount)].map((_, setIndex) => (
              <React.Fragment key={`set-${setIndex}`}>
                {categories.map((cat) => (
                  <Link
                    key={`${cat._id}-${setIndex}`}
                    to={`/menu?category=${cat.slug}`}
                    onClick={(e) => {
                      handleClick(e);
                      handleCategoryCardClick(cat.slug);
                    }}
                    className="flex-shrink-0 w-24 sm:w-28 md:w-32 flex flex-col p-1.5 sm:p-2 rounded-2xl sm:rounded-3xl bg-[#171311] hover:shadow-xs hover:-translate-y-0.5 transition-all duration-500 card-glow cursor-pointer text-left select-none group"
                    aria-hidden={setIndex > 0 ? 'true' : undefined}
                    tabIndex={setIndex > 0 ? -1 : undefined}
                  >
                    <div className="relative aspect-square w-full rounded-xl sm:rounded-2xl overflow-hidden bg-pattern group-hover:scale-105 transition-transform duration-500">
                      <img
                        src={cat.image || FALLBACK_CATEGORY_IMAGE}
                        alt={cat.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = FALLBACK_CATEGORY_IMAGE;
                        }}
                        className="w-full h-full object-cover object-center rounded-full"
                      />
                    </div>
                    <div className="mt-1.5 text-center flex flex-col items-center justify-center min-h-[38px] px-0.5">
                      <span
                        className="text-[11px] sm:text-xs font-semibold leading-tight line-clamp-2 w-full"
                        style={{ color: 'var(--text-heading)' }}
                      >
                        {getShortCategoryName(cat.name)}
                      </span>
                      <span className="text-[10px] font-medium mt-0.5" style={{ color: 'var(--text-body)' }}>
                        ({cat.dishCount ?? 0})
                      </span>
                    </div>
                  </Link>
                ))}
              </React.Fragment>
            ))}
</motion.div>
        </div>
    </div>
  );
};