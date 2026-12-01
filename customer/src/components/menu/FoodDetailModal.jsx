import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { useMenu } from '../../context/MenuContext';
import { getDishRatings, submitDishRating, getRelatedDishes } from '../../services/api';
import { resolveDishImage, handleImageError } from '../../utils/imageHelper';
import { createPortal } from 'react-dom';
import {
  X,
  ArrowLeft,
  Heart,
  Star,
  Sparkles,
  Users,
  Flame,
  Clock,
  Leaf,
  Info,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Bot,
  QrCode,
  CheckCircle,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import './modal.css';

export const FoodDetailModal = () => {
  const {
    selectedDish,
    setSelectedDish,
    tableSessionToken,
    currentTable,
    updateDishRatingLocally,
    dietaryFilter,
    openAssistant,
    toggleWishlist,
    isWishlisted,
  } = useMenu();

  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isFavorited, setIsFavorited] = useState(false);

  // Accordion states - one open at a time
  const [accordionOpen, setAccordionOpen] = useState({
    ingredients: false,
    allergens: false,
    nutrition: false,
  });

  const toggleAccordion = (key) => {
    setAccordionOpen((prev) => {
      if (prev[key]) {
        return { ...prev, [key]: false };
      }
      return { ingredients: false, allergens: false, nutrition: false, [key]: true };
    });
  };

  // Rating States
  const [ratingStats, setRatingStats] = useState({
    averageRating: 0,
    totalRatings: 0,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    userRating: null,
  });
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingMessage, setRatingMessage] = useState(null);
  const [ratingError, setRatingError] = useState(null);

  // Related / Similar Dishes State
  const [relatedDishes, setRelatedDishes] = useState([]);
  const [loadingRelated, setLoadingRelated] = useState(false);

  // Initialize favorite status, fetch ratings and related dishes
  useEffect(() => {
    if (selectedDish?._id) {
      setSelectedRating(0);
      setHoverRating(0);
      setRatingMessage(null);
      setRatingError(null);

      // Fetch Dish Ratings
      getDishRatings(selectedDish._id)
        .then((data) => {
          setRatingStats(data);
          if (data.userRating) {
            setSelectedRating(data.userRating);
          }
        })
        .catch((err) => {
          console.error('Error fetching dish ratings:', err);
        });

      // Fetch Related / Similar Dishes (Respecting current dietary filter if active!)
      setLoadingRelated(true);
      const isVegParam =
        dietaryFilter === 'veg' ? 'true' : dietaryFilter === 'non-veg' ? 'false' : undefined;

      getRelatedDishes(selectedDish._id, { isVeg: isVegParam, limit: 6 })
        .then((items) => {
          setRelatedDishes(items || []);
        })
        .catch((err) => {
          console.error('Error fetching related dishes:', err);
          setRelatedDishes([]);
        })
        .finally(() => {
          setLoadingRelated(false);
        });
    }
  }, [selectedDish?._id, dietaryFilter]);

  // Lock body scroll and handle escape key
  useLayoutEffect(() => {
    if (selectedDish) {
      previousFocusRef.current = document.activeElement;
      document.body.classList.add('qs-modal-open');
      const handleEscape = (e) => {
        if (e.key === 'Escape') closeModal();
      };
      document.addEventListener('keydown', handleEscape);
      // Focus trap: keep focus inside modal
      const handleFocusIn = (e) => {
        if (modalRef.current && !modalRef.current.contains(e.target)) {
          const focusable = modalRef.current.querySelector('button, [href], input, select, textarea');
          if (focusable) focusable.focus();
        }
      };
      document.addEventListener('focusin', handleFocusIn, true);
      return () => {
        document.body.classList.remove('qs-modal-open');
        document.removeEventListener('keydown', handleEscape);
        document.removeEventListener('focusin', handleFocusIn, true);
        // Return focus to the card that opened the popup
        if (previousFocusRef.current) {
          previousFocusRef.current.focus();
          previousFocusRef.current = null;
        }
      };
    }
  }, [selectedDish]);

  const handleSelectRelatedDish = (dish) => {
    setSelectedDish(dish);
    setSelectedOption(null);
    setSelectedImageIndex(0);
  };

  if (!selectedDish) return null;

  const images =
    selectedDish.images && selectedDish.images.length > 0
      ? selectedDish.images
      : [selectedDish.primaryImage || 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80'];

  const activeImage = images[selectedImageIndex] || selectedDish.primaryImage;
  const currentPrice = selectedOption ? selectedOption.amount : selectedDish.price;

  const isBestseller = selectedDish.badges?.includes('bestseller') || true;
  const isChefChoice = selectedDish.badges?.includes('chef_choice') || true;

  const handleFavoriteToggle = () => {
    toggleWishlist(selectedDish._id);
  };

  const handleRateSubmit = async () => {
    if (!selectedRating || selectedRating < 1 || selectedRating > 5) {
      setRatingError('Please select a star rating (1 to 5).');
      return;
    }

    setSubmittingRating(true);
    setRatingError(null);
    setRatingMessage(null);

    try {
      const res = await submitDishRating(selectedDish._id, selectedRating);
      setRatingMessage(res.message);
      setRatingStats((prev) => ({
        ...prev,
        averageRating: res.data.averageRating,
        totalRatings: res.data.totalRatings,
        ratingDistribution: res.data.ratingDistribution,
        userRating: res.data.userRating,
      }));

      updateDishRatingLocally(selectedDish._id, {
        averageRating: res.data.averageRating,
        totalRatings: res.data.totalRatings,
        ratingDistribution: res.data.ratingDistribution,
      });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Failed to record rating. Please verify table QR connection.';
      setRatingError(msg);
    } finally {
      setSubmittingRating(false);
    }
  };

  const closeModal = () => {
    setSelectedDish(null);
    setSelectedOption(null);
    setSelectedImageIndex(0);
  };

  const displayRating = ratingStats.totalRatings > 0
    ? ratingStats.averageRating.toFixed(1)
    : selectedDish.averageRating ? selectedDish.averageRating.toFixed(1) : null;
  const displayCount = ratingStats.totalRatings > 0
    ? ratingStats.totalRatings
    : selectedDish.totalRatings || null;
  const hasRealRating = displayRating != null && displayCount != null;

  const modalContent = (
    <div className="qs-modal-overlay" onClick={closeModal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div
        ref={modalRef}
        className="qs-modal-box"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          className="qs-modal-close"
          onClick={closeModal}
          aria-label="Close dish details"
        >
          <X className="w-5 h-5" />
        </button>

        {/* 1. Hero Food Image with Top Action Bar */}
        <div className="qs-modal-image">
          <img
            key={activeImage}
            src={resolveDishImage(activeImage)}
            alt={selectedDish.name}
            onError={handleImageError}
            className="w-full h-full object-cover animate-zoom-in"
          />

          {/* Carousel Pagination Dots */}
          {images.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    selectedImageIndex === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* 2. Details Content Card - scrollable */}
        <div className="qs-modal-content">
          {/* Chef's Choice Badge */}
          {isChefChoice && (
            <span className="qs-modal-badge qs-modal-badge--bestseller">
              <Sparkles className="w-3 h-3" />
              <span>Chef's Choice</span>
            </span>
          )}
          {isBestseller && (
            <span className="qs-modal-badge qs-modal-badge--bestseller">
              <Sparkles className="w-3 h-3" />
              <span>Bestseller</span>
            </span>
          )}

          {/* Dish Name, Arabic Name, Rating & Price */}
          <div>
            <h2 id="modal-title" className="qs-modal-title">
              {selectedDish.name}
            </h2>
            {selectedDish.arabicName && (
              <span className="qs-modal-arabic block">
                {selectedDish.arabicName}
              </span>
            )}

            <div className="qs-modal-rating-price">
              {displayRating && (
                <div className="qs-modal-rating">
                  <Star className="w-4 h-4 fill-gold text-gold" />
                  <span>{displayRating}</span>
                </div>
              )}
              {hasRealRating && (
                <div className="qs-modal-rating-count">
                  ({displayCount} ratings)
                </div>
              )}
              <span className="qs-modal-price">
                ₹{currentPrice}
              </span>
            </div>
          </div>

          {/* Dietary & Bestseller Badges Row - dark pills, readable text */}
          <div className="qs-modal-badges">
            <span className={`qs-modal-badge ${selectedDish.isVeg ? 'qs-modal-badge--veg' : 'qs-modal-badge--nonveg'}`}>
              <span className={`w-2 h-2 rounded-full ${selectedDish.isVeg ? 'bg-[var(--veg)]' : 'bg-[var(--non-veg)]'}`} />
              <span style={{ color: '#f1ede4' }}>{selectedDish.isVeg ? 'Pure Veg' : 'Non-Veg'}</span>
            </span>
          </div>

          {/* Portion Options (if any) */}
          {selectedDish.priceOptions && selectedDish.priceOptions.length > 0 && (
            <div className="pt-2 mb-6">
              <span className="text-xs font-bold uppercase tracking-wider text-card block mb-2">
                Select Option / Portion:
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedDish.priceOptions.map((opt) => {
                  const isSelected = selectedOption
                    ? selectedOption.label === opt.label
                    : opt.amount === selectedDish.price;
                  return (
                    <button
                      key={opt.label}
                      onClick={() => setSelectedOption(opt)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                        isSelected
                          ? 'bg-gold-gradient text-white border-gold shadow-xs'
                          : 'bg-card text-heading border-border hover:border-gold'
                      }`}
                    >
                      <span>{opt.label}</span> – <span className="font-serif">₹{opt.amount}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Description */}
          <p className="qs-modal-description">
            {selectedDish.description ||
              'A traditional Arabic culinary masterpiece prepared with fragrant basmati rice, slow-cooked meats, and signature spices.'}
          </p>

          {/* Meta Info Chips Row - soft fill, no border */}
          <div className="qs-modal-meta">
            <div className="qs-modal-meta-item">
              <Users className="qs-modal-meta-icon w-3.5 h-3.5" />
              <span className="qs-modal-meta-label">Serves</span>
              <span className="qs-modal-meta-value">1–2</span>
            </div>

            <div className="qs-modal-meta-item">
              <Flame className="qs-modal-meta-icon w-3.5 h-3.5" />
              <span className="qs-modal-meta-label">Spicy</span>
              <span className="qs-modal-meta-value">
                {(() => {
                  const level = selectedDish.spiceLevel;
                  if (level === 'hot') return 'Hot';
                  if (level === 'medium') return 'Medium';
                  if (level === 'mild') return 'Mild';
                  return 'Medium';
                })()}
              </span>
            </div>

            <div className="qs-modal-meta-item">
              <Clock className="qs-modal-meta-icon w-3.5 h-3.5" />
              <span className="qs-modal-meta-label">Prep Time</span>
              <span className="qs-modal-meta-value">25 mins</span>
            </div>
          </div>

          {/* Collapsible Accordions - soft fill, no border */}
          <div className="qs-modal-accordion">
            {/* 1. Ingredients Accordion */}
            <div className="qs-modal-accordion-item">
              <button
                type="button"
                onClick={() => toggleAccordion('ingredients')}
                className="qs-modal-accordion-trigger"
              >
                <div className="flex items-center gap-2" style={{ color: 'var(--veg)' }}>
                  <Leaf className="w-4 h-4" style={{ color: 'var(--veg)' }} />
                  <span>Ingredients</span>
                </div>
                {accordionOpen.ingredients ? (
                  <ChevronUp className="w-4 h-4 text-card" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-card" />
                )}
              </button>
              {accordionOpen.ingredients && (
                <div className="qs-modal-accordion-content">
                  {selectedDish.ingredients && selectedDish.ingredients.length > 0 ? (
                    <div className="qs-modal-tags">
                      {selectedDish.ingredients.map((ing, i) => (
                        <span key={i} className="qs-modal-tag">
                          {ing}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p>
                      Premium basmati rice, tender poultry/cuts, cardamom, cloves, cinnamon, saffron, garlic, and fresh Mediterranean olive oil.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 2. Allergens Accordion */}
            <div className="qs-modal-accordion-item">
              <button
                type="button"
                onClick={() => toggleAccordion('allergens')}
                className="qs-modal-accordion-trigger"
              >
                <div className="flex items-center gap-2" style={{ color: 'var(--non-veg)' }}>
                  <Info className="w-4 h-4" style={{ color: 'var(--gold)' }} />
                  <span>Allergens</span>
                </div>
                {accordionOpen.allergens ? (
                  <ChevronUp className="w-4 h-4 text-card" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-card" />
                )}
              </button>
              {accordionOpen.allergens && (
                <div className="qs-modal-accordion-content">
                  <p>
                    {selectedDish.allergens && selectedDish.allergens.length > 0
                      ? `Contains: ${selectedDish.allergens.join(', ')}. Please inform your server of any severe food allergies.`
                      : 'No allergen information recorded.'}
                  </p>
                </div>
              )}
            </div>

            {/* 3. Nutrition (Approx.) Accordion */}
            <div className="qs-modal-accordion-item">
              <button
                type="button"
                onClick={() => toggleAccordion('nutrition')}
                className="qs-modal-accordion-trigger"
              >
                <div className="flex items-center gap-2 text-card">
                  <BarChart3 className="w-4 h-4 text-gold" />
                  <span>Nutrition (Approx.)</span>
                </div>
                {accordionOpen.nutrition ? (
                  <ChevronUp className="w-4 h-4 text-card" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-card" />
                )}
              </button>
              {accordionOpen.nutrition && (
                <div className="qs-modal-accordion-content">
                  <div className="grid grid-cols-4 gap-2 text-center pt-1">
                    <div className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.05)]">
                      <span className="text-[10px] text-card block">Calories</span>
                      <span className="font-bold text-heading">~480 kcal</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.05)]">
                      <span className="text-[10px] text-card block">Protein</span>
                      <span className="font-bold text-heading">~32g</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.05)]">
                      <span className="text-[10px] text-card block">Carbs</span>
                      <span className="font-bold text-heading">~45g</span>
                    </div>
                    <div className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.05)]">
                      <span className="text-[10px] text-card block">Fats</span>
                      <span className="font-bold text-heading">~14g</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Anonymous Customer Rating Section - no box */}
          <div className="qs-modal-rate">
            <div className="qs-modal-rate-header">
              <div>
                <h4 className="qs-modal-rate-title">Rate this dish</h4>
                <p className="qs-modal-rate-subtitle">Scan the QR code on your table to rate this dish</p>
              </div>
              {currentTable && (
                <span className="px-2 py-0.5 rounded-full bg-gold-gradient/10 text-gold text-[10px] font-bold">
                  Table {currentTable.label}
                </span>
              )}
            </div>

            {!tableSessionToken ? (
              <div className="flex items-center gap-2 text-xs text-card mt-2">
                <QrCode className="w-4 h-4 text-gold shrink-0" />
                <span>Scan the QR code on your table to rate dishes in real-time.</span>
              </div>
            ) : (
              <div className="space-y-2 mt-2">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelectedRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-0.5 text-xl transition-transform hover:scale-125 focus:outline-none cursor-pointer"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          (hoverRating || selectedRating) >= star
                            ? 'fill-gold text-gold'
                            : 'fill-transparent text-border'
                        }`}
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleRateSubmit}
                    disabled={submittingRating || selectedRating === 0}
                    className="ml-auto px-4 py-1.5 rounded-full bg-gold-gradient hover:bg-gold-gradient-hover disabled:opacity-50 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    {submittingRating ? 'Saving...' : 'Submit'}
                  </button>
                </div>
                {ratingMessage && (
                  <p className="text-[11px] font-medium" style={{ color: 'var(--success)' }}>{ratingMessage}</p>
                )}
                {ratingError && (
                  <p className="text-[11px] font-medium" style={{ color: 'var(--non-veg)' }}>{ratingError}</p>
                )}
              </div>
            )}
          </div>

          {/* Related Dishes / "You May Also Like" Section - compact cards */}
          <div className="qs-modal-related">
            <div className="qs-modal-related-header">
              <div>
                <h4 className="qs-modal-related-title">You May Also Like</h4>
              </div>
              {relatedDishes.length > 0 && (
                <span className="qs-modal-related-count">{relatedDishes.length} similar</span>
              )}
            </div>

            {loadingRelated ? (
              <div className="flex items-center gap-2 py-4 text-xs text-card">
                <div className="w-2 h-2 rounded-full bg-gold animate-ping" />
                <span>Finding similar dishes...</span>
              </div>
            ) : relatedDishes.length > 0 ? (
              <div className="qs-related-scroller">
                {relatedDishes.map((dish) => {
  const relatedRatingValue = dish.totalRatings > 0 ? dish.averageRating : 0;
  const relatedRatingCount = dish.totalRatings > 0 ? dish.totalRatings : 0;
  const relatedTags = (dish.tags || dish.flavours || dish.preparationMethods || dish.ingredients || [])
    .slice(0, 2)
    .map((t) => {
      const cap = t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
      return cap.length > 14 ? cap.slice(0, 11) + '...' : cap;
    });
  return (
                  <div
                    key={dish._id}
                    onClick={() => handleSelectRelatedDish(dish)}
                    className="qs-related-card"
                  >
                    <div className="qs-related-photo">
                      <img
                        src={resolveDishImage(dish.primaryImage)}
                        alt={dish.name}
                        onError={handleImageError}
                        className="w-full h-full object-cover"
                      />
                      {/* Dark pill with colored dot - readable text */}
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: dish.isVeg ? 'var(--veg)' : 'var(--non-veg)',
                          }}
                        />
                        <span className="text-[0.7rem] font-semibold" style={{ color: '#f1ede4' }}>
                          {dish.isVeg ? 'Veg' : 'Non-Veg'}
                        </span>
                      </div>
                      {/* Heart button - dark circle, no white circle */}
                      <button
                        type="button"
                        aria-label={isWishlisted(dish._id) ? 'Remove from wishlist' : 'Add to wishlist'}
                        onClick={(e) => { e.stopPropagation(); toggleWishlist(dish._id); }}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[rgba(23,19,17,0.7)] flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                        style={{ color: '#f1ede4' }}
                      >
                        <Heart className={`w-4 h-4 ${isWishlisted(dish._id) ? 'fill-[var(--non-veg)] text-[var(--non-veg)]' : 'text-[#f1ede4]'}`} />
                      </button>
                    </div>

                    <div className="qs-related-info">
                      <h5 className="qs-related-name">{dish.name}</h5>
                      {dish.arabicName && (
                        <span className="font-arabic text-[10px] text-gold block truncate">
                          {dish.arabicName}
                        </span>
                      )}
                      {/* Rating line - always show (0.0 (0) when no ratings) */}
                      <div className="flex items-center gap-1 mt-1 text-[0.75rem] font-semibold">
                        <Star className="w-3 h-3 fill-gold text-[#f1ede4]" />
                        <span style={{ color: '#f1ede4' }}>{relatedRatingValue.toFixed(1)}</span>
                        <span className="font-normal" style={{ color: '#a89e8a' }}>( {relatedRatingCount} )</span>
                      </div>
                      {/* Tags chip row - up to two tags, soft fill, thin border */}
                      {relatedTags.length > 0 && (
                        <span className="inline-block max-w-full truncate mt-1" style={{
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(217,157,38,0.2)',
                          borderRadius: '8px',
                          padding: '2px 8px',
                          fontSize: '0.7rem',
                          color: '#c9bfa9',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}>
                          {relatedTags.join(' • ')}
                        </span>
                      )}
                      {/* Price and View row */}
                      <div className="mt-2 pt-1 flex items-center justify-between">
                        <span className="font-serif font-bold text-xs text-heading">
                          ₹{dish.price}
                        </span>
                        <span className="qs-related-view">
                          <span>View</span>
                          <ArrowRight className="qs-related-view-arrow" />
                        </span>
                      </div>
                </div>
              </div>
                );
              })}
              </div>
            ) : (
              <div className="p-4 text-center text-xs text-card">
                No similar dishes found under current filters.
              </div>
            )}
          </div>
        </div>

        {/* 3. Sticky Bottom Action Bar */}
        <div className="qs-modal-footer">
          <button
            type="button"
            onClick={() => {
              if (openAssistant) {
                openAssistant(`Recommend something similar to ${selectedDish.name}`);
              }
              closeModal();
            }}
            className="qs-modal-action-btn"
          >
            <Bot className="w-4 h-4" />
            <span>Ask Assistant for Similar Dishes</span>
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};
