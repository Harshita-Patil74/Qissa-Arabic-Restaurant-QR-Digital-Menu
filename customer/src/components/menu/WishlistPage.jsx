import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useMenu } from '../../context/MenuContext';
import { Heart, ArrowRight, AlertCircle, RefreshCw } from 'lucide-react';
import { FoodDetailModal } from './FoodDetailModal';
import { FoodCard } from './FoodCard';
import { Header } from '../../components/layout/Header';
import { RestaurantFooter } from '../../components/layout/RestaurantFooter';

const isReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const WishlistPage = () => {
  const {
    wishlist,
    toggleWishlist,
    clearWishlist,
    isWishlisted,
    menuItems,
    setSelectedDish,
    loading: menuLoading,
    error: menuError,
  } = useMenu();

  const [pageLoading, setPageLoading] = useState(true);
  const [pageError, setPageError] = useState(null);

  // Load page state after menu data is available
  useEffect(() => {
    const timer = setTimeout(() => {
      setPageLoading(false);
      if (menuError) {
        setPageError('Unable to load menu data. Please check your connection.');
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [menuLoading, menuError]);

  const wishlistDishes = useMemo(() => {
    return wishlist
      .map((id) => menuItems.find((item) => item._id === id))
      .filter(Boolean);
  }, [wishlist, menuItems]);

  const handleRemoveFromWishlist = (itemId) => {
    toggleWishlist(itemId);
  };

  const handleViewDish = (dish) => {
    setSelectedDish(dish);
  };

  if (pageLoading) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-[#322c29]">
        <Header solid />
        <div className="flex-1 bg-pattern pt-20 sm:pt-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md mx-auto text-center">
            <div className="w-12 h-12 rounded-full border-4 border-gold border-t-transparent rounded-full animate-spin mb-6 mx-auto" />
            <h3 className="font-serif text-xl font-bold text-heading">Loading your wishlist...</h3>
            <p className="text-xs text-body mt-2">Fetching your saved dishes</p>
          </div>
        </div>
        <RestaurantFooter />
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="min-h-[100dvh] flex flex-col bg-[#322c29]">
        <Header solid />
        <div className="flex-1 bg-pattern pt-20 sm:pt-24 px-4 sm:px-6 lg:px-8">
          <div className="max-w-md mx-auto text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6" style={{ backgroundColor: 'var(--non-veg)', opacity: 0.15 }}>
              <AlertCircle className="w-8 h-8" style={{ color: 'var(--non-veg)' }} />
            </div>
            <h3 className="font-serif text-xl font-bold text-heading">Unable to load wishlist</h3>
            <p className="text-xs text-body mt-2 mb-6">
              {pageError}. Please try again.
            </p>
            <button
              type="button"
              onClick={() => {
                setPageError(null);
                window.location.reload();
              }}
              className="px-6 py-2.5 rounded-xl bg-gold-gradient text-white text-xs font-bold hover:bg-gold-gradient-hover transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry
            </button>
          </div>
        </div>
        <RestaurantFooter />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#322c29]">
      <Header solid />
      <div className="flex-1 bg-pattern pt-20 sm:pt-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-full bg-gold-gradient/10 flex items-center justify-center text-gold">
                <Heart className="w-5 h-5 fill-gold" />
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-heading">
                My Wishlist
              </h1>
            </div>
            <p className="text-xs text-body">
              {wishlistDishes.length} saved dish{wishlistDishes.length === 1 ? '' : 's'}
              {wishlistDishes.length > 0 ? '. Remove items by tapping the heart.' : ''}
            </p>
          </div>

          {/* Empty State */}
          {wishlistDishes.length === 0 && (
            <div className="max-w-md mx-auto py-20 text-center">
              <div className="w-20 h-20 rounded-full bg-card flex items-center justify-center mx-auto mb-6 shadow-sm">
                <Heart className="w-10 h-10 text-gold" />
              </div>
              <h3 className="font-serif text-xl font-bold text-heading mb-2">
                Your wishlist is empty
              </h3>
              <p className="text-xs text-body mb-8">
                Save dishes you love by tapping the heart icon on any menu card.
              </p>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('search-anchor');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-2.5 rounded-xl bg-gold-gradient text-white text-xs font-bold hover:bg-gold-gradient-hover transition-colors cursor-pointer flex items-center justify-center gap-2 mx-auto"
              >
                <ArrowRight className="w-4 h-4" />
                Explore Menu
              </button>
            </div>
          )}

          {/* Wishlist Grid */}
          {wishlistDishes.length > 0 && (
            <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {wishlistDishes.map((dish) => (
                <FoodCard key={dish._id} item={dish} />
              ))}
            </div>
          )}
        </div>
      </div>
      <FoodDetailModal />
      <RestaurantFooter />
    </div>
  );
};
