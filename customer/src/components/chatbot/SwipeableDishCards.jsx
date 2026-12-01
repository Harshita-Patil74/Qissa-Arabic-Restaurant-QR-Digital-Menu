import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  resolveDishImage,
  handleImageError,
  DEFAULT_DISH_IMAGE,
} from '../../utils/imageHelper';
import { Eye, Heart, RefreshCw, SkipForward, Zap, Shield } from 'lucide-react';

const SwipeableDishCards = ({
  dishes,
  shortlistedIds,
  skippedIds,
  onShortlist,
  onSkip,
  onViewDetails,
  onCompare,
  onFindSimilar,
  onAskAI,
  onShowAnother,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [swipeDirection, setSwipeDirection] = useState(null); // 'left' | 'right' | 'up'

  const visibleDishes = dishes.filter(
    (_, idx) => idx === currentIndex
  );

  const currentDish = dishes[currentIndex];
  const hasMore = currentIndex < dishes.length - 1;

  const isShortlisted = currentDish ? shortlistedIds.includes(currentDish._id) : false;
  const isSkipped = currentDish ? skippedIds.includes(currentDish._id) : false;

  const handleSwipe = useCallback((direction) => {
    if (!currentDish) return;
    setSwipeDirection(direction);

    if (direction === 'right') {
      onShortlist?.(currentDish);
    } else if (direction === 'left') {
      onSkip?.(currentDish);
    } else if (direction === 'up') {
      onViewDetails?.(currentDish);
    }

    setTimeout(() => {
      setSwipeDirection(null);
      if (hasMore) {
        setCurrentIndex((prev) => prev + 1);
      }
    }, 300);
  }, [currentDish, hasMore, onShortlist, onSkip, onViewDetails]);

  const handleReset = useCallback(() => {
    setCurrentIndex(0);
    setSwipeDirection(null);
  }, []);

  const cardVariants = {
    initial: { x: 0, y: 0, rotate: 0, opacity: 1 },
    right: { x: 500, y: 0, rotate: 15, opacity: 0 },
    left: { x: -500, y: 0, rotate: -15, opacity: 0 },
    up: { x: 0, y: -800, rotate: 0, opacity: 0 },
  };

  const swipeProps = {
    initial: 'initial',
    animate: swipeDirection ? swipeDirection : 'initial',
    variants: cardVariants,
    transition: { duration: 0.3, ease: 'easeOut' },
  };

  const handleDragEnd = useCallback((event, info) => {
    if (!currentDish) return;
    const { offset, velocity } = info;
    const threshold = 80;
    const velocityThreshold = 500;

    const shouldSwipeRight = offset.x > threshold || velocity.x > velocityThreshold;
    const shouldSwipeLeft = offset.x < -threshold || velocity.x < -velocityThreshold;
    const shouldSwipeUp = offset.y < -threshold || velocity.y < -velocityThreshold;

    if (shouldSwipeRight && !isSkipped) {
      handleSwipe('right');
    } else if (shouldSwipeLeft && !isShortlisted) {
      handleSwipe('left');
    } else if (shouldSwipeUp) {
      handleSwipe('up');
    }
  }, [currentDish, isShortlisted, isSkipped, handleSwipe]);

  if (!dishes || dishes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-12 h-12 rounded-full bg-card/50 flex items-center justify-center mb-3 text-card">
          <SkipForward className="w-6 h-6" />
        </div>
        <p className="text-xs sm:text-sm text-body">No more dishes to discover</p>
        <button
          type="button"
          onClick={handleReset}
          className="mt-4 px-4 py-2 rounded-xl bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3 h-3 mr-1" /> Start Over
        </button>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-[440px] h-[520px] mx-auto">
      {/* Swipe hint above card */}
      <div className="absolute top-[-36px] left-1/2 -translate-x-1/2 z-10 text-center">
        <span className="text-[9px] text-card bg-card/80 backdrop-blur px-3 py-1 rounded-full">
          Swipe ⬆️ View · ➡️ Shortlist · ⬅️ Skip
        </span>
      </div>

      {visibleDishes.map((dish, idx) => {
        const isVeg = dish.isVeg;
        const unavailable = dish.isAvailable === false;
        const imgSrc = resolveDishImage(dish.primaryImage);

        return (
          <motion.div
            key={dish._id}
            {...swipeProps}
            className="absolute inset-0 flex flex-col"
            drag
            dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
          >
            <div className="bg-[#322c29] rounded-2xl overflow-hidden shadow-sm h-full flex flex-col">
              {/* Image */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-pattern">
                <img
                  src={imgSrc}
                  alt={dish.name}
                  onError={(e) => handleImageError(e)}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute top-2 left-2 px-2 py-1 rounded-md bg-white/95 backdrop-blur-xs flex items-center gap-1 shadow-xs">
                  <span
                    className={`w-2 h-2 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-gold'}`}
                  />
                  <span className="text-[9px] font-bold text-[#252321]">
                    {isVeg ? 'Veg' : 'Non-Veg'}
                  </span>
                </div>
                {unavailable && (
                  <div className="absolute inset-x-0 bottom-0 bg-heading/80 text-white text-[9px] font-bold text-center py-1">
                    Currently unavailable
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-serif font-bold text-sm sm:text-base text-heading leading-tight mb-1 truncate">
                    {dish.name}
                  </h4>
                  {dish.arabicName && (
                    <span className="font-arabic text-[10px] text-gold block truncate mb-2" dir="rtl" lang="ar">
                      {dish.arabicName}
                    </span>
                  )}
                  <p className="text-[10px] sm:text-xs text-body mb-2 line-clamp-1">
                    {dish.categoryName || 'Category not listed'}
                  </p>

                  <div className="flex items-baseline gap-1 mb-3">
                    <span className="font-serif font-bold text-sm sm:text-base text-heading">
                      ₹{dish.price}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1 mb-3">
                    {dish.spiceLevel && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md border border-non-veg/30" style={{ color: '#e11d48', backgroundColor: 'rgba(225, 29, 72, 0.1)', borderColor: 'rgba(225, 29, 72, 0.3)' }}>
                        {dish.spiceLevel === 'spicy' ? 'Spicy' : 'Mild'}
                      </span>
                    )}
                    {dish.flavours?.some((f) => f.toLowerCase() === 'spicy') && (
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md border border-non-veg/30" style={{ color: '#e11d48', backgroundColor: 'rgba(225, 29, 72, 0.1)', borderColor: 'rgba(225, 29, 72, 0.3)' }}>
                        Spicy
                      </span>
                    )}
                  </div>

                  {(dish.recommendationReason || dish.matchReason) && (
                    <div className="mt-2 mb-3 p-2 rounded-xl bg-section">
                      <span className="inline-flex items-center gap-1 text-[9px] font-medium" style={{ color: 'var(--text-body)' }}>
                        <Shield className="w-2.5 h-2.5" style={{ color: 'var(--gold)' }} />
                        <span>Recommended because: {dish.recommendationReason || dish.matchReason}</span>
                      </span>
                    </div>
                  )}
                </div>

                {/* Three equal action buttons */}
                <div className="pt-3 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={unavailable || isShortlisted}
                    onClick={(e) => {
                      e.stopPropagation();
                      onShortlist?.(dish);
                    }}
                    className="col-span-1 py-2.5 rounded-xl bg-card text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 min-h-[44px] ${
                      isShortlisted
                        ? 'bg-gold-gradient/10 text-gold'
                        : 'text-body hover:bg-border hover:text-gold'
                    }"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!unavailable) onViewDetails?.(dish);
                    }}
                    className="col-span-1 py-2.5 rounded-xl bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 min-h-[44px]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Details</span>
                  </button>
                  <button
                    type="button"
                    disabled={unavailable || isSkipped}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSkip?.(dish);
                    }}
                    className="col-span-1 py-2.5 rounded-xl bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 min-h-[44px]"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Skip</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
};

export default SwipeableDishCards;