/**
 * FoodCard.jsx  –  Menu page card matching Guest Favourites card exactly
 */

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useMenu } from '../../context/MenuContext';
import { Star, Heart, Plus, AlertCircle } from 'lucide-react';
import { resolveDishImage, handleImageError } from '../../utils/imageHelper';
import './menuCard.css';

// ─── Shared utilities ────────────────────────────────────────────────────────
const isReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isMobileViewport = () =>
  typeof window !== 'undefined' &&
  (window.innerWidth < 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));

// ─── Scroll-entrance HOC ─────────────────────────────────────────────────────
export function ScrollReveal({ children, delay = 0, className = '' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => isReducedMotion());

  useEffect(() => {
    if (isReducedMotion() || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) { setVisible(true); obs.disconnect(); }
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );
    if (ref.current) obs.observe(ref.current);
    const fallbackTimer = setTimeout(() => setVisible(true), 1200);
    return () => {
      obs.disconnect();
      clearTimeout(fallbackTimer);
    };
  }, []);

  const reduced = isReducedMotion();

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity:    visible ? 1 : 0,
        transform:  visible ? 'translateY(0)' : 'translateY(24px)',
        transition: reduced
          ? 'none'
          : `opacity 0.45s ease ${delay}ms, transform 0.45s ease ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// ─── Main card ───────────────────────────────────────────────────────────────
export const FoodCard = ({ item, entranceDelay = 0 }) => {
  const { setSelectedDish, toggleWishlist, isWishlisted } = useMenu();
  const cardRef = useRef(null);
  const frameRef = useRef(null);

  const isFavorited = isWishlisted(item._id);

  const isBestseller = item.badges?.includes('bestseller');
  const isChefChoice = item.badges?.includes('chef_choice');
  const isAvailable  = item.isAvailable !== false;

  // ── 3D tilt (desktop only) ───────────────────────────────────────────────
  const handleMouseMove = useCallback((e) => {
    if (isReducedMotion() || isMobileViewport() || !cardRef.current || !isAvailable) return;
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = (e.clientX - cx) / (rect.width / 2);
      const dy = (e.clientY - cy) / (rect.height / 2);
      cardRef.current.style.transform = `perspective(700px) rotateX(${-dy * 6}deg) rotateY(${dx * 6}deg) translateZ(8px)`;
    });
  }, [isAvailable]);

  const handleMouseLeave = useCallback(() => {
    if (!cardRef.current) return;
    if (frameRef.current) cancelAnimationFrame(frameRef.current);
    cardRef.current.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg) translateZ(0px)';
  }, []);

  useEffect(() => () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); }, []);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleFavoriteClick = (e) => {
    e.stopPropagation();
    toggleWishlist(item._id);
  };

  const handleCardClick  = () => { if (isAvailable) setSelectedDish(item); };
  const handlePlusClick  = (e) => { e.stopPropagation(); if (isAvailable) setSelectedDish(item); };

  const hasRating = item.totalRatings > 0 && item.averageRating > 0;
  const displayRating = hasRating ? item.averageRating.toFixed(1) : null;
  const displayCount = item.totalRatings || null;

  return (
    <ScrollReveal delay={entranceDelay}>
      <div
        ref={cardRef}
        onClick={handleCardClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transition: 'transform 0.15s ease-out, box-shadow 0.2s ease',
          willChange: 'transform',
        }}
        className={`qs-menu-card group relative flex flex-col h-full select-none card-glow ${
          isAvailable ? 'cursor-pointer' : 'opacity-70 cursor-not-allowed'
        }`}
        data-reveal={!isReducedMotion() ? '' : undefined}
      >
        {/* Food image - rectangular, same aspect as Guest Favourites */}
        <div className="qs-menu-image relative overflow-hidden">
          <img
            src={resolveDishImage(item.primaryImage)}
            alt={item.name}
            onError={handleImageError}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Veg / Non-Veg indicator - top-left */}
          <div className="qs-menu-dietary">
            <span
              className="qs-badge-dot"
              style={{ backgroundColor: item.isVeg ? 'var(--veg)' : 'var(--non-veg)' }}
            />
            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--gold)' }}>
              {item.isVeg ? 'Veg' : 'Non-Veg'}
            </span>
          </div>

          {/* Favorite button - top-right */}
          <button
            type="button"
            aria-label={isFavorited ? 'Remove from wishlist' : 'Add to wishlist'}
            onClick={handleFavoriteClick}
            className="qs-menu-favorite"
            style={{ color: 'var(--text-small)' }}
          >
            <Heart
              className={`w-3.5 h-3.5 transition-colors ${
                isFavorited ? 'filled' : ''
              }`}
            />
          </button>

          {/* Rating pill - bottom-left */}
          <div className={`qs-menu-rating ${!hasRating ? 'qs-menu-rating--new' : ''}`}>
            <Star className="fill-gold text-gold" />
            {hasRating ? (
              <>
                <span className="qs-rating-value">{displayRating}</span>
                <span className="qs-rating-count">({displayCount})</span>
              </>
            ) : (
              <span className="qs-rating-value">New</span>
            )}
          </div>

          {/* Hover shimmer */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

          {/* Unavailability */}
          {!isAvailable && (
            <div className="qs-menu-unavailable">
              <div className="flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                <span>Unavailable</span>
              </div>
            </div>
          )}
        </div>

        {/* Card content */}
        <div className="qs-menu-content flex-1 flex flex-col justify-between">
          <div>
            <h4 className="qs-menu-title" style={{ color: 'var(--text-heading)' }}>
              {item.name}
            </h4>
            <p className="qs-menu-description" style={{ color: 'var(--text-body)' }}>
              {item.description || 'Traditional Middle Eastern recipe freshly prepared with herbs.'}
            </p>
          </div>

          {/* Footer row - price + plus button */}
          <div className="qs-menu-footer">
            <div className="flex items-baseline">
              <span className="qs-menu-price" style={{ color: 'var(--gold)' }}>
                ₹{item.price}
              </span>
              {item.priceOptions && item.priceOptions.length > 0 && (
                <span className="text-[9px] ml-1" style={{ color: 'var(--text-body)' }}>+</span>
              )}
            </div>
            <button
              type="button"
              onClick={handlePlusClick}
              aria-label={`View ${item.name}`}
              className="qs-menu-plus"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
};