import React, { useEffect, useRef } from 'react';
import { useMenu } from '../context/MenuContext';
import { Header } from '../components/layout/Header';
import { RestaurantFooter } from '../components/layout/RestaurantFooter';
import { TableBanner } from '../components/layout/TableBanner';
import { CategoryNavigation } from '../components/menu/CategoryNavigation';
import { CategoryCarousel } from '../components/menu/CategoryCarousel';
import { MenuToolbar } from '../components/menu/MenuToolbar';
import { FoodGrid } from '../components/menu/FoodGrid';
import { FoodDetailModal } from '../components/menu/FoodDetailModal';
import { BottomNavigation } from '../components/layout/BottomNavigation';
import { useLocation, useNavigate } from 'react-router-dom';

export const MenuPage = () => {
  const {
    activeCategory,
    setActiveCategory,
    dietaryFilter,
    setDietaryFilter,
    selectCategory,
  } = useMenu();
  const location = useLocation();
  const navigate = useNavigate();

  // Scroll to top on mount and route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.title = 'Menu | Qissa Arabic Restaurant';
  }, [location.pathname]);

  // Debounce ref for URL updates (300ms, no navigation/refetch)
  const urlTimeoutRef = useRef(null);

  // Handle initial query string: ?category=<slug> and ?veg=1
  const initRef = useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const params = new URLSearchParams(location.search);
    const category = params.get('category');
    const veg = params.get('veg');

    if (category && category !== 'all' && category !== 'cat-all') {
      selectCategory(category);
    } else if (veg === '1') {
      setDietaryFilter('veg');
    }
  }, [location.search, selectCategory, setDietaryFilter]);

  // Update URL when category or dietaryFilter changes (debounced, replace only, no refetch)
  useEffect(() => {
    if (urlTimeoutRef.current) clearTimeout(urlTimeoutRef.current);
    urlTimeoutRef.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (activeCategory && activeCategory !== 'all') {
        params.set('category', activeCategory);
      }
      if (dietaryFilter === 'veg') {
        params.set('veg', '1');
      }
      const qs = params.toString();
      const currentQs = location.search;
      const targetQs = qs ? `?${qs}` : '';
      if (currentQs !== targetQs) {
        navigate(targetQs, { replace: true });
      }
    }, 300);
    return () => {
      if (urlTimeoutRef.current) clearTimeout(urlTimeoutRef.current);
    };
  }, [activeCategory, dietaryFilter, location.search, navigate]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#322c29]">
      {/* 1. Premium Header */}
      <Header solid />

      {/* Page header - compact, ONLY "Complete Menu" heading on page */}
      <div className="qs-container px-4 sm:px-6 lg:px-8 pt-[calc(5rem+env(safe-area-inset-top))] pb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'var(--gold)' }}>
            OUR MENU
          </span>
        </div>
        <h2 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight mb-2" style={{ color: 'var(--text-heading)' }}>
          Complete Menu
        </h2>
        <p className="text-sm sm:text-base max-w-2xl" style={{ color: 'var(--text-body-bright)' }}>
          Explore our full collection of authentic Arabic culinary masterpieces.
        </p>
      </div>

      {/* 2. Welcome banner - inside container, no negative margins */}
      <div className="qs-container px-4 sm:px-6 lg:px-8 pb-8">
        <TableBanner variant="menu" />
      </div>

      {/* 3. Explore by Category Carousel - no inner container, no vertical padding */}
      <div className="qs-container px-4 sm:px-6 lg:px-8 pb-4">
        <CategoryCarousel />
      </div>

      {/* 4. Category Navigation (sticky spacer - minimal height) */}
      <div className="qs-container px-4 sm:px-6 lg:px-8">
        <CategoryNavigation />
      </div>

      {/* 5. Unified Toolbar: Search + Filters + Category Pills */}
      <div className="qs-container px-4 sm:px-6 lg:px-8 pt-4 pb-8">
        <MenuToolbar />
      </div>

      {/* 6. Food Grid (complete menu with grouped categories) */}
      <main className="qs-container flex-1 px-4 sm:px-6 lg:px-8 pt-8 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-20">
        <FoodGrid />
      </main>

      {/* Food Details Modal */}
      <FoodDetailModal />

      {/* 6. Restaurant Footer */}
      <RestaurantFooter />

      {/* Fixed Mobile Bottom Navigation Bar */}
      <BottomNavigation
        activeTab="menu"
        onTabChange={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onOpenAssistant={() => {}}
        onOpenRatings={() => {}}
      />
    </div>
  );
};