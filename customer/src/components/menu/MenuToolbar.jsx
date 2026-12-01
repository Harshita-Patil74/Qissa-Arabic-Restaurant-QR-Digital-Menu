import React, { useRef, useEffect, useState } from 'react';
import { useMenu } from '../../context/MenuContext';
import { Search, X, Leaf, Drumstick, Utensils, ChevronLeft, ChevronRight } from 'lucide-react';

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

export const MenuToolbar = () => {
  const {
    categories,
    activeCategory,
    setActiveCategory,
    scrollToCategory,
    searchQuery,
    setSearchQuery,
    dietaryFilter,
    setDietaryFilter,
    availableOnly,
    setAvailableOnly,
    dishCountsByCategory,
  } = useMenu();

  const pillsRef = useRef(null);
  const sentinelRef = useRef(null);
  const [showLeftFade, setShowLeftFade] = useState(false);
  const [showRightFade, setShowRightFade] = useState(true);
  const [isStuck, setIsStuck] = useState(false);

  const handleCategoryClick = (categoryId) => {
    scrollToCategory(categoryId);
  };

  const handleScrollLeft = () => {
    pillsRef.current?.scrollBy({ left: -200, behavior: 'smooth' });
  };

  const handleScrollRight = () => {
    pillsRef.current?.scrollBy({ left: 200, behavior: 'smooth' });
  };

  const checkScrollPosition = () => {
    if (!pillsRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = pillsRef.current;
    setShowLeftFade(scrollLeft > 10);
    setShowRightFade(scrollLeft + clientWidth < scrollWidth - 10);
  };

  useEffect(() => {
    const pills = pillsRef.current;
    if (!pills) return;
    pills.addEventListener('scroll', checkScrollPosition);
    checkScrollPosition();
    return () => pills.removeEventListener('scroll', checkScrollPosition);
  }, [categories, activeCategory]);

  // IntersectionObserver on sentinel to detect when toolbar becomes sticky
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // When sentinel is NOT intersecting (scrolled past), toolbar is stuck
        setIsStuck(!entry.isIntersecting);
      },
      { rootMargin: '-72px 0px 0px 0px', threshold: 0 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const allCount = categories.reduce((sum, c) => sum + (dishCountsByCategory[c._id] ?? 0), 0);

  return (
    <>
      {/* Sentinel element placed just above the toolbar */}
      <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />
      {/* Toolbar box: border, radius, padding, solid background, sticky, shadow always on */}
      <div className="sticky top-[calc(72px+env(safe-area-inset-top))] sm:top-[calc(80px+env(safe-area-inset-top))] lg:top-[72px] z-40 bg-[#322c29] border border-[#d99d26] rounded-[24px] p-3 sm:p-4 shadow-[0_0_28px_rgba(217,157,38,.35),0_12px_32px_rgba(0,0,0,.55)]">
        {/* Row 1: Search + Dietary Filters + Availability */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search Box (max 560px on desktop) */}
          <div className="relative w-full min-w-0 flex-1 md:max-w-[560px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none" style={{ color: 'var(--gold)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Mandi, Shawarma, Hummus, Kebabs..."
              className="w-full pl-12 pr-12 py-3 bg-[#171311] focus:border-gold rounded-full text-sm shadow-sm outline-none transition-all focus:ring-2 focus:ring-gold/20 placeholder:text-[var(--text-body)]"
              style={{ color: 'var(--text-heading)' }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-border transition-colors"
                aria-label="Clear search"
                style={{ color: 'var(--text-body)' }}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Dietary Filters + Available Only */}
          <div className="flex flex-wrap items-center gap-3 justify-start md:justify-end">
            {/* Veg / Non-Veg / All segmented */}
            <div className="flex flex-wrap items-center gap-1 bg-white/5 p-1 rounded-2xl max-sm:w-full max-sm:overflow-x-auto no-scrollbar">
              <button
                onClick={() => setDietaryFilter('all')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 select-none ${
                  dietaryFilter === 'all'
                    ? 'bg-gold-gradient text-white shadow-sm shadow-gold/30 scale-[1.02]'
                    : 'bg-white/5 text-body-bright hover:bg-white/10 hover:text-heading'
                }`}
                style={{ color: dietaryFilter === 'all' ? 'var(--on-gold)' : 'var(--text-body-bright)' }}
              >
                <Utensils className="w-3.5 h-3.5" />
                <span>All</span>
              </button>

              <button
                onClick={() => setDietaryFilter('veg')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 select-none ${
                  dietaryFilter === 'veg'
                    ? 'bg-veg-gradient text-white shadow-sm shadow-emerald/30 scale-[1.02]'
                    : 'bg-white/5 text-body-bright hover:bg-white/10 hover:text-heading'
                }`}
                style={{ color: dietaryFilter === 'veg' ? 'var(--on-gold)' : 'var(--text-body-bright)' }}
              >
                <Leaf className={`w-3.5 h-3.5 ${dietaryFilter === 'veg' ? 'text-white' : '[color:var(--veg)]'}`} />
                <span>Veg</span>
              </button>

              <button
                onClick={() => setDietaryFilter('non-veg')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 select-none ${
                  dietaryFilter === 'non-veg'
                    ? 'bg-non-veg-gradient text-white shadow-sm shadow-red/30 scale-[1.02]'
                    : 'bg-white/5 text-body-bright hover:bg-white/10 hover:text-heading'
                }`}
                style={{ color: dietaryFilter === 'non-veg' ? 'var(--on-gold)' : 'var(--text-body-bright)' }}
              >
                <Drumstick className={`w-3.5 h-3.5 ${dietaryFilter === 'non-veg' ? 'text-white' : '[color:var(--non-veg)]'}`} />
                <span>Non-Veg</span>
              </button>
            </div>

            {/* Available Only Toggle - restyled per spec */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <span className="text-xs font-semibold whitespace-nowrap" style={{ color: 'var(--text-body-bright)' }}>
                Available Only
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={availableOnly}
                onClick={() => setAvailableOnly(!availableOnly)}
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d99d26] focus-visible:ring-offset-2 focus-visible:ring-offset-[#322c29]"
                style={{
                  position: 'relative',
                  width: '48px',
                  height: '26px',
                  flexShrink: 0,
                  boxSizing: 'border-box',
                  borderRadius: '9999px',
                  border: '1.5px solid #d99d26',
                  background: '#322c29',
                  boxShadow: availableOnly
                    ? '0 0 18px rgba(217,157,38,.55), 0 4px 10px rgba(0,0,0,.4)'
                    : '0 0 14px rgba(217,157,38,.35), 0 4px 10px rgba(0,0,0,.4)',
                  transition: 'box-shadow 150ms ease',
                  outline: 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setAvailableOnly(!availableOnly);
                  }
                }}
              >
                <span
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '3px',
                    width: '18px',
                    height: '18px',
                    minWidth: '18px',
                    minHeight: '18px',
                    aspectRatio: '1 / 1',
                    borderRadius: '50%',
                    background: '#ffffff',
                    transform: availableOnly ? 'translateY(-50%) translateX(21px)' : 'translateY(-50%)',
                    transition: 'transform 150ms ease',
                    boxSizing: 'border-box',
                  }}
                  aria-hidden="true"
                />
              </button>
            </label>
          </div>
        </div>

        {/* Row 2: Category Pills - always visible, horizontally scrollable */}
        <div className="pt-4 relative">
          {/* Left fade edge */}
          <div className={`absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[#322c29] to-transparent pointer-events-none transition-opacity ${showLeftFade ? 'opacity-100' : 'opacity-0'}`} />
          {/* Right fade edge */}
          <div className={`absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[#322c29] to-transparent pointer-events-none transition-opacity ${showRightFade ? 'opacity-100' : 'opacity-0'}`} />

          <div
            ref={pillsRef}
            id="category-pills"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth w-full"
            onScroll={checkScrollPosition}
          >
            {/* "All Categories" Pill */}
            <button
              onClick={() => handleCategoryClick('all')}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                activeCategory === 'all' || !activeCategory
                  ? 'bg-gold-gradient text-white font-semibold shadow-xs'
                  : 'bg-white/5 text-body-bright hover:bg-white/10 hover:text-heading font-medium'
              }`}
              style={{ color: activeCategory === 'all' || !activeCategory ? 'var(--on-gold)' : 'var(--text-body-bright)' }}
            >
              All ({allCount})
            </button>

            {/* Category Pills with clean short names */}
            {categories.map((cat) => {
              const isActive = activeCategory === cat._id;
              const shortName = getShortCategoryName(cat.name);
              const count = dishCountsByCategory[cat._id] ?? cat.dishCount ?? 0;

              return (
                <button
                  key={cat._id}
                  onClick={() => handleCategoryClick(cat._id)}
                  className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-gold-gradient text-white font-semibold shadow-xs'
                      : 'bg-white/5 text-body-bright hover:bg-white/10 hover:text-heading font-medium'
                  }`}
                  style={{ color: isActive ? 'var(--on-gold)' : 'var(--text-body-bright)' }}
                >
                  {shortName} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};