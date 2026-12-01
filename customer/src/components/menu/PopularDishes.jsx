import React, { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import { useMenu } from '../../context/MenuContext';
import { TrendingUp, Sparkles, Star, Heart, ChevronRight, ArrowRight } from 'lucide-react';
import { resolveDishImage, handleImageError } from '../../utils/imageHelper';
import { useCarouselScroll } from '../../hooks/useCarouselScroll';
import { CarouselArrow } from '../ui/CarouselArrow';
import './carousel.css';

const MAX_POPULAR = 8;

export const PopularDishes = () => {
  const { popularDishes, setSelectedDish, searchQuery, selectedCategory, setSelectedCategory, toggleWishlist, isWishlisted, loading } = useMenu();

  const [isDragging, setIsDragging] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { carouselRef, isAtStart, isAtEnd, scrollPrev, scrollNext, checkScroll } = useCarouselScroll();
  const dragStartXRef = useRef(0);
  const dragScrollLeftRef = useRef(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const displayItems = useMemo(() => {
    if (!popularDishes || popularDishes.length === 0) return [];
    return popularDishes.slice(0, MAX_POPULAR);
  }, [popularDishes]);

  const handleWheel = useCallback((e) => {
    if (e.deltaY !== 0) {
      e.preventDefault();
      if (carouselRef.current) carouselRef.current.scrollLeft += e.deltaY;
    }
  }, []);

  const handleDragStart = useCallback((e) => {
    if (!carouselRef.current) return;
    setIsDragging(true);
    dragStartXRef.current = e.pageX - carouselRef.current.offsetLeft;
    dragScrollLeftRef.current = carouselRef.current.scrollLeft;
    carouselRef.current.style.cursor = 'grabbing';
    e.preventDefault();
  }, []);

  const handleDragMove = useCallback((e) => {
    if (!isDragging || !carouselRef.current) return;
    e.preventDefault();
    const x = e.pageX - carouselRef.current.offsetLeft;
    const walk = (x - dragStartXRef.current) * 1.2;
    carouselRef.current.scrollLeft = dragScrollLeftRef.current - walk;
  }, [isDragging]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
    if (carouselRef.current) carouselRef.current.style.cursor = 'grab';
  }, []);

  useEffect(() => {
    const el = carouselRef.current;
    if (!el) return;
    const wheelHandler = (e) => handleWheel(e);
    const dragStartHandler = (e) => handleDragStart(e);
    const dragMoveHandler = (e) => handleDragMove(e);
    const dragEndHandler = () => handleDragEnd();
    el.addEventListener('wheel', wheelHandler, { passive: false });
    el.addEventListener('mousedown', dragStartHandler, { passive: false });
    el.addEventListener('mousemove', dragMoveHandler, { passive: false });
    el.addEventListener('mouseup', dragEndHandler);
    el.addEventListener('mouseleave', dragEndHandler);
    return () => {
      el.removeEventListener('wheel', wheelHandler);
      el.removeEventListener('mousedown', dragStartHandler);
      el.removeEventListener('mousemove', dragMoveHandler);
      el.removeEventListener('mouseup', dragEndHandler);
      el.removeEventListener('mouseleave', dragEndHandler);
    };
  }, [handleWheel, handleDragStart, handleDragMove, handleDragEnd]);

  if (!mounted || (loading && !displayItems.length)) {
    return <SkeletonLoader count={Math.min(4, MAX_POPULAR)} />;
  }

  if (searchQuery.trim()) return null;

  if (!displayItems.length) return null;

  return (
    <section className="qs-guest-favourites qs-carousel-section py-8 bg-section" aria-label="Guest Favourites">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gold-gradient/10 flex items-center justify-center text-gold">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-heading)' }}>
              Guest <span style={{ color: 'var(--gold)' }}>Favourites</span>
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-body)' }}>Most loved & ordered dishes at Qissa</p>
          </div>
        </div>
        <button
          onClick={() => setSelectedCategory && setSelectedCategory('all')}
          className="text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap qs-view-all"
          style={{ color: '#d99d26', display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
        >
          <span>View All</span>
          <ArrowRight className="qs-view-all-arrow w-4 h-4" style={{ stroke: '#d99d26', fill: 'none', strokeWidth: 2 }} />
        </button>
      </div>

      <div className="relative">
          <div
            ref={carouselRef}
            className="qs-carousel-track"
            role="region"
            aria-roledescription="carousel"
            aria-label="Guest favourites carousel"
            onScroll={checkScroll}
            touch-action="pan-y pan-x"
          >
          {displayItems.map((item) => (
            <div key={item._id} data-card className="qs-carousel-card">
              <div
                className="group flex-shrink-0 bg-card rounded-3xl overflow-hidden border border-border shadow-card hover:shadow-card-hover transition-all duration-300 cursor-pointer flex flex-col h-full card-glow"
                onClick={() => setSelectedDish(item)}
              >
                <div className="relative aspect-[16/11] overflow-hidden bg-pattern">
                  <img
                    src={resolveDishImage(item.primaryImage)}
                    alt={item.name}
                    onError={handleImageError}
                    loading="lazy"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="qs-carousel-badge-row">
                    <div className="qs-carousel-badge qs-carousel-badge--bestseller flex items-center gap-1 shadow-sm">
                      <Sparkles className="w-2.5 h-2.5" />
                      <span>Bestseller</span>
                    </div>
                    <div className="qs-carousel-badge qs-carousel-badge--dietary flex items-center gap-1">
                      <span className="qs-badge-dot" style={{ backgroundColor: item.isVeg ? 'var(--veg)' : 'var(--non-veg)' }} />
                      <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--gold)' }}>
                        {item.isVeg ? 'Veg' : 'Non-Veg'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={isWishlisted(item._id) ? 'Remove from wishlist' : 'Add to wishlist'}
                    onClick={(e) => { e.stopPropagation(); toggleWishlist(item._id); }}
                    className="absolute bottom-2 right-2.5 w-6 h-6 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                  >
                    <Heart
                      className={`w-3 h-3 transition-colors ${
                        isWishlisted(item._id) ? 'fill-[var(--non-veg)] text-[var(--non-veg)]' : 'text-[var(--text-small)]'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-serif font-bold text-base qs-carousel-title" style={{ color: 'var(--text-heading)' }}>
                      {item.name}
                    </h3>
                    <p className="text-xs qs-carousel-description mt-1 leading-snug" style={{ color: 'var(--text-body)' }}>{item.description}</p>
                    <div className="flex items-center gap-1 mt-2 text-[10px]">
                      {item.totalRatings > 0 ? (
                        <span className="flex items-center gap-1 font-bold" style={{ color: 'var(--gold)' }}>
                          <Star className="w-3 h-3 fill-gold text-gold" />
                          <span>{(item.averageRating || 0).toFixed(1)}</span>
                          <span className="font-normal" style={{ color: 'var(--text-body)' }}>({item.totalRatings})</span>
                        </span>
                      ) : (
                        <span className="font-normal italic" style={{ color: 'var(--text-body)' }}>Be the first to rate.</span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-border flex items-center justify-between">
                    <span className="font-serif text-lg font-bold" style={{ color: 'var(--gold)' }}>₹{item.price}</span>
                    <span className="text-[11px] font-semibold flex items-center group-hover:translate-x-0.5 transition-transform" style={{ color: 'var(--gold)' }}>
                      View <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

          <CarouselArrow
            direction="prev"
            isDisabled={isAtStart}
            onClick={scrollPrev}
            aria-label="Scroll left"
          />
          <CarouselArrow
            direction="next"
            isDisabled={isAtEnd}
            onClick={scrollNext}
            aria-label="Scroll right"
          />
        </div>
    </section>
  );
};

function SkeletonLoader({ count = 4 }) {
  return (
    <section className="qs-guest-favourites qs-carousel-section py-8 bg-section" aria-label="Guest Favourites">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gold-gradient/10 flex items-center justify-center text-gold">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--text-heading)' }}>
              Guest <span style={{ color: 'var(--gold)' }}>Favourites</span>
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-body)' }}>Most loved & ordered dishes at Qissa</p>
          </div>
        </div>
      </div>
        <div className="qs-carousel-track" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}>
        {[...Array(count)].map((_, i) => (
          <div key={i} data-card className="qs-skeleton-card">
            <div className="bg-card rounded-3xl overflow-hidden border border-border shadow-card flex flex-col h-full animate-pulse">
              <div className="relative aspect-[16/11] overflow-hidden bg-pattern">
                <div className="w-full h-full bg-gradient-to-r from-[#2a231d] via-[#322c29] to-[#2a231d] animate-pulse" />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="h-5 bg-gradient-to-r from-[#2a231d] via-[#322c29] to-[#2a231d] rounded w-3/4 animate-pulse mb-2" />
                  <div className="h-4 bg-gradient-to-r from-[#2a231d] via-[#322c29] to-[#2a231d] rounded w-full animate-pulse mb-1" />
                  <div className="h-4 bg-gradient-to-r from-[#2a231d] via-[#322c29] to-[#2a231d] rounded w-5/6 animate-pulse mb-2" />
                  <div className="h-3 bg-gradient-to-r from-[#2a231d] via-[#322c29] to-[#2a231d] rounded w-1/3 animate-pulse" />
                </div>
                <div className="pt-3 mt-3 border-t border-border flex items-center justify-between">
                  <div className="h-6 bg-gradient-to-r from-[#2a231d] via-[#322c29] to-[#2a231d] rounded w-20 animate-pulse" />
                  <div className="h-4 bg-gradient-to-r from-[#2a231d] via-[#322c29] to-[#2a231d] rounded w-16 animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}