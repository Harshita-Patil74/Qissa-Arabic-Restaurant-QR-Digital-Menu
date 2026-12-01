import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { useMenu } from '../context/MenuContext';
import { Header } from '../components/layout/Header';
import { HeroCarousel } from '../components/layout/HeroCarousel';
import { Story } from '../components/layout/Story';
import { TableBanner } from '../components/layout/TableBanner';
import { TodaysSpecials } from '../components/menu/TodaysSpecials';
import { PopularDishes } from '../components/menu/PopularDishes';
import { FoodDetailModal } from '../components/menu/FoodDetailModal';
import { RestaurantFooter } from '../components/layout/RestaurantFooter';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { Heart, AlertCircle, RefreshCw, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useReducedMotion, useMotionValue, useAnimationFrame, animate, wrap, motion } from 'framer-motion';
import '../components/layout/qissa-hero.css';
import { MarqueeStrip } from '../components/layout/MarqueeStrip';

const FALLBACK_CATEGORY_IMAGE =
  'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80';

const SPEED = 30;
const CARD_STEP = 140 + 16;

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

export const HomePage = () => {
  const { openAssistant, categories } = useMenu();
  const [activeBottomTab, setActiveBottomTab] = useState('menu');
  const location = useLocation();
  const navigate = useNavigate();

  const handleSearchShortcut = () => {
    const el = document.getElementById('search-anchor');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenRatings = () => {
    const target = document.getElementById('menu-section');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Scroll to section from cross-page navigation state
  useEffect(() => {
    if (location.pathname === '/' && location.state?.scrollTo) {
      const id = location.state.scrollTo;
      const tryScroll = (attempts) => {
        if (id === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          navigate(location.pathname, { replace: true, state: null });
          return;
        }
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

  const categoryCards = useMemo(() => {
    if (!categories || categories.length === 0) return [];
    return categories.filter((c) => c.slug !== 'all');
  }, [categories]);

  const handleCategoryCardClick = (slug) => {
    navigate(`/menu?category=${slug}`);
  };

  // Carousel state
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pointerMoved, setPointerMoved] = useState(false);
  const reducedMotion = useReducedMotion();

  const trackRef = useRef(null);
  const x = useMotionValue(0);
  const setWidthRef = useRef(0);
  const resumeTimerRef = useRef(null);
  const animationRef = useRef(null);
  const dragStartXRef = useRef(0);
  const isDraggingRef = useRef(false);

  // Set setWidth on mount / resize / category change
  useEffect(() => {
    if (trackRef.current) {
      setWidthRef.current = trackRef.current.offsetWidth / 2;
    }
  }, [categoryCards]);

  // Tab visibility pause
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPaused(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Continuous slow auto-scroll using useAnimationFrame + wrap
  useAnimationFrame((_, delta) => {
    if (reducedMotion || isPaused || isDragging) return;
    if (!setWidthRef.current) return;

    const setWidth = setWidthRef.current;
    x.set(wrap(-setWidth, 0, x.get() - (SPEED * delta) / 1000));
  });

  // Move track by one card (arrow buttons)
  const moveTrack = useCallback(
    (direction) => {
      if (resumeTimerRef.current) {
        clearTimeout(resumeTimerRef.current);
        resumeTimerRef.current = null;
      }
      setIsPaused(true);

      animationRef.current?.stop();

      const step = direction === 'left' ? -CARD_STEP : CARD_STEP;

      animate(
        x,
        wrap(-setWidthRef.current, 0, x.get() - step),
        { duration: 0.8, ease: 'easeOut' }
      );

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

  // Manual drag handlers
  const handleDragStart = () => {
    dragStartXRef.current = x.get();
    setIsDragging(true);
    setIsPaused(true);
    setPointerMoved(false);
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const handleDrag = (offsetX) => {
    setPointerMoved(true);
    x.set(dragStartXRef.current + offsetX);
  };

  const handleDragEnd = () => {
    isDraggingRef.current = false;
    setIsDragging(false);
    setPointerMoved(false);

    const wrapped = wrap(-setWidthRef.current, 0, x.get());
    x.set(wrapped);

    resumeTimerRef.current = setTimeout(() => setIsPaused(false), 2000);
  };

  const handleClick = (e) => {
    if (pointerMoved) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  // Determine repeat count for wide screens
  const repeatCount = categoryCards.length < 6 ? 4 : 2;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* 1. Premium Header */}
      <Header onSearchClick={handleSearchShortcut} />

      {/* 2. Hero Section - Five-Image Carousel */}
      <HeroCarousel />

      {/* 3. The Qissa Story */}
      <Story />

      {/* Page content with warm charcoal background */}
      <div className="bg-section flex-1 flex flex-col pb-16 sm:pb-0">
        <div className="flex-1 flex flex-col">
          {/* Table details wrap into a compact stack on mobile. */}
          <div className="px-4 py-4 sm:px-0 sm:py-0">
            <TableBanner variant="home" />
          </div>

          {/* Announcement Strip - Marquee */}
          <MarqueeStrip />

          {/* 3. Today's Specials matching Screen 1 */}
          <div className="qs-container">
            <TodaysSpecials />
          </div>

          <div className="qs-container">
            <PopularDishes />
          </div>

          {/* Explore by Category - smooth motion carousel */}
          <section id="explore-categories" className="qs-cat-section bg-[#322c29] py-8 sm:py-12" aria-label="Explore by Category">
            <div className="qs-container">
              <div className="qs-cat-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', marginBottom: '24px' }}>
                <div className="qs-cat-title-row" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div className="qs-cat-icon" style={{ width: '44px', height: '44px', borderRadius: '50%', background: '#d99d26', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Heart className="w-5 h-5 fill-white" style={{ width: '22px', height: '22px' }} />
                  </div>
                  <h2 className="qs-cat-title" style={{ fontFamily: '"Playfair Display", serif', fontSize: '1.6rem', fontWeight: '700', color: '#f1ede4', lineHeight: '1.2' }}>
                    Explore by Category
                  </h2>
                </div>
                <Link
                  to="/menu"
                  className="qs-cat-view-all"
                  style={{ color: '#d99d26', fontFamily: 'Raleway, sans-serif', fontSize: '0.95rem', fontWeight: '600', textDecoration: 'none', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <span>View All</span>
                  <ArrowRight className="w-4 h-4" style={{ stroke: '#d99d26', fill: 'none' }} />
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
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-[44px] h-[44px] rounded-full bg-[#171311]/80 border border-[#d99d26] shadow flex items-center justify-center transition-all duration-200 cursor-pointer hover:bg-[rgba(217,157,38,0.18)] focus-visible:ring-2 focus-visible:ring-[#d99d26] focus-visible:ring-offset-2"
                >
                  <ChevronLeft className="w-5 h-5" style={{ stroke: '#d99d26', fill: 'none' }} />
                </button>

                <button
                  type="button"
                  onClick={handleScrollRight}
                  aria-label="Next categories"
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-20 w-[44px] h-[44px] rounded-full bg-[#171311]/80 border border-[#d99d26] shadow flex items-center justify-center transition-all duration-200 cursor-pointer hover:bg-[rgba(217,157,38,0.18)] focus-visible:ring-2 focus-visible:ring-[#d99d26] focus-visible:ring-offset-2"
                >
                  <ChevronRight className="w-5 h-5" style={{ stroke: '#d99d26', fill: 'none' }} />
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
                  className="flex w-max gap-4 will-change-transform px-4 sm:px-0"
                >
                  {[...Array(repeatCount)].map((_, setIndex) => (
                    <React.Fragment key={`set-${setIndex}`}>
                      {categoryCards.map((cat) => (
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
          </section>

          {/* View Full Menu button */}
          <div className="qs-container py-8 sm:py-12">
            <div className="flex justify-center">
              <Link
                to="/menu"
                className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl border-2 border-gold text-gold font-bold text-sm sm:text-base uppercase tracking-wider hover:bg-gold hover:text-[var(--on-gold)] transition-all duration-300"
              >
                <span>View Full Menu</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* 7. Food Details Modal / Bottom Sheet matching Screen 3 */}
          <FoodDetailModal />

          {/* 8. Food Assistant is mounted once at app level in App.jsx */}
        </div>
      </div>

      {/* 9. Restaurant Footer */}
      <RestaurantFooter />

      {/* 10. Fixed Mobile Bottom Navigation Bar matching Screen 1 & 2 */}
      <BottomNavigation
        activeTab={activeBottomTab}
        onTabChange={setActiveBottomTab}
        onOpenAssistant={() => openAssistant()}
        onOpenRatings={handleOpenRatings}
      />
    </div>
  );
};