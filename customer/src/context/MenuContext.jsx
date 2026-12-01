import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { io } from 'socket.io-client';
import {
  getRestaurantInfo,
  getCategories,
  getMenuItems,
  getSpecials,
  getPopularDishes,
} from '../services/api';

const MenuContext = createContext(null);

// Fallback categories used when the backend API returns empty or fails
const fallbackCategories = [
  {
    _id: 'cat-shurba-soup',
    name: 'Shurba / Soup',
    arabicName: 'شوربة',
    slug: 'shurba-soup',
    description: 'Comforting, slow-simmered Middle Eastern and Moroccan soups',
    image: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80',
    sortOrder: 1,
    isActive: true,
  },
  {
    _id: 'cat-sulta-salads',
    name: 'Sulta / Salads',
    arabicName: 'سلطات',
    slug: 'sulta-salads',
    description: 'Fresh crisp vegetables, Mediterranean olive oils, zaatar, and sumac',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80',
    sortOrder: 2,
    isActive: true,
  },
  {
    _id: 'cat-hummus-bowls',
    name: 'Healthy Hummus Bowls',
    arabicName: 'أطباق الحمص',
    slug: 'hummus-bowls',
    description: 'Nutritious bowls of artisan creamy hummus topped with proteins and fresh greens',
    image: 'https://images.unsplash.com/photo-1577906096429-f73c2c312435?auto=format&fit=crop&w=600&q=80',
    sortOrder: 3,
    isActive: true,
  },
  {
    _id: 'cat-cold-mezze',
    name: 'Cold Mezze',
    arabicName: 'مقبلات باردة',
    slug: 'cold-mezze',
    description: 'Classic Arabian dips, strained yogurt labneh, stuffed grape leaves, and pickles',
    image: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80',
    sortOrder: 4,
    isActive: true,
  },
  {
    _id: 'cat-hot-mezze',
    name: 'Hot Mezze',
    arabicName: 'مقبلات ساخنة',
    slug: 'hot-mezze',
    description: 'Crispy falafels, warm sambousek pastries, kibbeh, and spiced rolls',
    image: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=600&q=80',
    sortOrder: 5,
    isActive: true,
  },
  {
    _id: 'cat-clay-oven',
    name: 'From the Clay Oven',
    arabicName: 'من الفرن',
    slug: 'clay-oven',
    description: 'Freshly baked manakeesh flatbreads, lahmajoun, arayes, and slow-baked dishes',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80',
    sortOrder: 6,
    isActive: true,
  },
  {
    _id: 'cat-on-the-grills',
    name: 'On the Grills',
    arabicName: 'مشاوي',
    slug: 'on-the-grills',
    description: 'Smoky charcoal-grilled kebabs, Al Faham, Shish Taouk, and grand mixed platters',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
    sortOrder: 7,
    isActive: true,
  },
  {
    _id: 'cat-shawarma',
    name: 'Shawarma',
    arabicName: 'شاورما',
    slug: 'shawarma',
    description: 'Slow-roasted marinated meat sliced and served in warm flatbreads',
    image: 'https://images.unsplash.com/photo-1571041427116-b1f79769f86b?auto=format&fit=crop&w=600&q=80',
    sortOrder: 8,
    isActive: true,
  },
  {
    _id: 'cat-rice-pot',
    name: 'Rice Pot',
    arabicName: 'أرز',
    slug: 'rice-pot',
    description: 'Aromatic basmati rice layered with spiced meats, cooked low and slow',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    sortOrder: 9,
    isActive: true,
  },
  {
    _id: 'cat-desserts',
    name: 'Desserts',
    arabicName: 'حلويات',
    slug: 'desserts',
    description: 'Golden kunafa, pistachio rolls and baklava drizzled with honey',
    image: 'https://images.unsplash.com/photo-1661673716196-98dd2ce86f74?auto=format&fit=crop&w=600&q=80',
    sortOrder: 10,
    isActive: true,
  },
];

export const MenuProvider = ({ children }) => {
  const [restaurant, setRestaurant] = useState(null);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [specials, setSpecials] = useState([]);
  const [popularDishes, setPopularDishes] = useState([]);
  const [currentTable, setCurrentTable] = useState(() => {
    try {
      const saved = sessionStorage.getItem('qissa_active_table');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [tableSessionToken, setTableSessionToken] = useState(() => {
    return sessionStorage.getItem('qissa_table_session_token') || null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Active Category (for Category Navigation bar & Scroll Spy tracking) - Default to 'all'
  const [activeCategory, setActiveCategory] = useState('all');

  // Ref flag indicating customer clicked a category tab and smooth scroll is underway
  const isNavigatingRef = useRef(false);
  // Ref tracking initial mount so background socket refetches never flash loading spinners
  const isInitialMountRef = useRef(true);

  // Filters & Search - Default dietary filter is 'all'
  const [dietaryFilter, setDietaryFilter] = useState('all'); // 'all' | 'veg' | 'non-veg'
  const [availableOnly, setAvailableOnly] = useState(false); // boolean
  const [searchQuery, setSearchQuery] = useState('');

  // Selected dish for Food Detail Modal
  const [selectedDish, setSelectedDish] = useState(null);

  // ─── Phase 5: Wishlist & Recently Viewed (localStorage-backed) ─────────────
  const WISHLIST_KEY = 'qissa_wishlist_v1';

  // Load wishlist from localStorage (IDs only)
  const [wishlist, setWishlist] = useState(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  // ── Wishlist helpers ──────────────────────────────────────────────────────
  const persistWishlist = useCallback((ids) => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
    } catch {
      // localStorage unavailable or quota exceeded — silently ignore
    }
  }, []);

  const toggleWishlist = useCallback((itemId) => {
    setWishlist((prev) => {
      const updated = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      persistWishlist(updated);
      return updated;
    });
  }, [persistWishlist]);

  const isWishlisted = useCallback((itemId) => {
    return wishlist.includes(itemId);
  }, [wishlist]);

  const clearWishlist = useCallback(() => {
    setWishlist([]);
    persistWishlist([]);
  }, [persistWishlist]);

// Food Assistant Global State
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantInitialQuery, setAssistantInitialQuery] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);

  const openAssistant = useCallback((initialQuery = null) => {
    if (initialQuery) {
      setAssistantInitialQuery(initialQuery);
    }
    setAssistantOpen(true);
  }, []);

  const closeAssistant = useCallback(() => {
    setAssistantOpen(false);
    setAssistantInitialQuery(null);
  }, []);

  const fetchAllData = useCallback(async (isInitial = false) => {
    try {
      if (isInitial || isInitialMountRef.current) {
        setLoading(true);
      }
      const [restData, catData, menuData, specData, popData] = await Promise.all([
        getRestaurantInfo(),
        getCategories(),
        getMenuItems(),
        getSpecials(),
        getPopularDishes(),
      ]);

      setRestaurant(restData);
      setCategories(catData.length > 0 ? catData : fallbackCategories);
      setMenuItems(menuData);
      setSpecials(specData);
      setPopularDishes(popData);
      setError(null);
    } catch (err) {
      console.error('[MenuContext] Error fetching data:', err);
      setError('Unable to load menu. Please check your internet connection.');
      setCategories(fallbackCategories);
    } finally {
      setLoading(false);
      isInitialMountRef.current = false;
    }
  }, []); // Stable empty dependencies - never re-triggers on state updates!

  useEffect(() => {
    fetchAllData(true);

    // Initialize Socket.IO for real-time menu, category & price updates
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
    const socket = io(socketUrl, {
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      console.log('[Socket.IO] Connected to real-time menu stream.');
    });

    socket.on('menu:updated', (payload) => {
      console.log('[Socket.IO] Real-time menu update received:', payload);
      getMenuItems().then(setMenuItems).catch(console.error);
      getPopularDishes().then(setPopularDishes).catch(console.error);
      getCategories().then(setCategories).catch(console.error);
    });

    socket.on('availability:updated', ({ itemId, isAvailable }) => {
      console.log(`[Socket.IO] Item ${itemId} availability changed to ${isAvailable}`);
      setMenuItems((prev) =>
        prev.map((item) => (item._id === itemId ? { ...item, isAvailable } : item))
      );
    });

    socket.on('category:updated', () => {
      console.log('[Socket.IO] Real-time category update received');
      getCategories().then(setCategories).catch(console.error);
      getMenuItems().then(setMenuItems).catch(console.error);
    });

    socket.on('specials:updated', () => {
      getSpecials().then(setSpecials).catch(console.error);
    });

    socket.on('settings:updated', (newRest) => {
      setRestaurant(newRest);
    });

    socket.on('dish:rating_updated', ({ menuItemId, averageRating, totalRatings, ratingDistribution }) => {
      console.log(`[Socket.IO] Dish rating updated: ${menuItemId} -> ${averageRating}★ (${totalRatings})`);
      setMenuItems((prev) =>
        prev.map((item) =>
          item._id === menuItemId
            ? { ...item, averageRating, totalRatings, ratingDistribution }
            : item
        )
      );
      setPopularDishes((prev) =>
        prev.map((item) =>
          item._id === menuItemId
            ? { ...item, averageRating, totalRatings, ratingDistribution }
            : item
        )
      );
      setSelectedDish((prev) =>
        prev && prev._id === menuItemId
          ? { ...prev, averageRating, totalRatings, ratingDistribution }
          : prev
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchAllData]);

  // Scroll spy: update only pill highlighting based on scroll position, never dish lists
  const scrollObserverRef = useRef(null);
  useEffect(() => {
    if (scrollObserverRef.current) scrollObserverRef.current.disconnect();

    const observerOptions = {
      root: null,
      rootMargin: '-120px 0% -70%',
      threshold: 0.1,
    };

    const observer = new IntersectionObserver((entries) => {
      if (isNavigatingRef.current) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const categoryId = entry.target.getAttribute('data-category-id');
          if (categoryId && categoryId !== activeCategory) {
            setActiveCategory(categoryId);
          }
        }
      });
    }, observerOptions);

    const sections = document.querySelectorAll('[data-category-id]');
    sections.forEach((section) => observer.observe(section));

    scrollObserverRef.current = observer;

    return () => {
      observer.disconnect();
    };
  }, [categories]);

  const updateDishRatingLocally = (menuItemId, stats) => {
    setMenuItems((prev) =>
      prev.map((item) => (item._id === menuItemId ? { ...item, ...stats } : item))
    );
    setPopularDishes((prev) =>
      prev.map((item) => (item._id === menuItemId ? { ...item, ...stats } : item))
    );
    setSelectedDish((prev) =>
      prev && prev._id === menuItemId ? { ...prev, ...stats } : prev
    );
  };

// Filtered menu items (Dietary, Availability, Search, and Category - keeps all categories!)
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      // 2. Dietary filter
      if (dietaryFilter === 'veg' && !item.isVeg) return false;
      if (dietaryFilter === 'non-veg' && item.isVeg) return false;

      // 3. Availability filter
      if (availableOnly && item.isAvailable === false) return false;

      // 4. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = item.name.toLowerCase().includes(q);
        const arabicMatch = (item.arabicName || '').toLowerCase().includes(q);
        const descMatch = (item.description || '').toLowerCase().includes(q);
        const tagMatch = (item.tags || []).some((t) => t.toLowerCase().includes(q));
        if (!nameMatch && !arabicMatch && !descMatch && !tagMatch) return false;
      }

      return true;
    });
  }, [menuItems, activeCategory, dietaryFilter, availableOnly, searchQuery]);

  // Compute live dish count per category under current dietary & availability filters
  const dishCountsByCategory = useMemo(() => {
    const counts = {};
    let totalAll = 0;
    categories.forEach((cat) => {
      const count = menuItems.filter((item) => {
        const itemCatId = item.categoryId?._id || item.categoryId;
        if (itemCatId?.toString() !== cat._id?.toString()) return false;
        if (dietaryFilter === 'veg' && !item.isVeg) return false;
        if (dietaryFilter === 'non-veg' && item.isVeg) return false;
        if (availableOnly && item.isAvailable === false) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const nameMatch = item.name.toLowerCase().includes(q);
          const arabicMatch = (item.arabicName || '').toLowerCase().includes(q);
          const descMatch = (item.description || '').toLowerCase().includes(q);
          const tagMatch = (item.tags || []).some((t) => t.toLowerCase().includes(q));
          if (!nameMatch && !arabicMatch && !descMatch && !tagMatch) return false;
        }
        return true;
      }).length;
      counts[cat._id] = count;
      totalAll += count;
    });
    counts['all'] = totalAll;
    return counts;
  }, [categories, menuItems, dietaryFilter, availableOnly, searchQuery]);

  // Dedicated click navigation handler: sets activeCategory, locks observer during animation, and scrolls smoothly exactly once
  const scrollToCategory = useCallback((categoryId) => {
    isNavigatingRef.current = true;
    setActiveCategory(categoryId);

    let attempts = 0;
    const maxAttempts = 20; // retry for up to 1 second at 50ms intervals

    const tryScroll = () => {
      attempts++;
      const target =
        categoryId === 'all'
          ? document.getElementById('menu-header') ||
            document.getElementById('menu-section') ||
            document.getElementById('explore-categories')
          : document.getElementById(`category-${categoryId}`);

      if (target) {
        const stickyBar = document.getElementById('sticky-category-bar');
        const stickyHeight = stickyBar ? stickyBar.offsetHeight : 86;
        const navHeight = window.innerWidth >= 640 ? 64 : 56;
        const navOffset = navHeight + stickyHeight + 16;
        const elementPosition = target.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - navOffset;

        window.scrollTo({
          top: Math.max(0, offsetPosition),
          behavior: 'smooth',
        });

        // Unlock observer after smooth scroll animation completes
        setTimeout(() => {
          isNavigatingRef.current = false;
        }, 900);
      } else if (attempts < maxAttempts) {
        setTimeout(tryScroll, 50);
      } else {
        setTimeout(() => {
          isNavigatingRef.current = false;
        }, 0);
      }
    };

    tryScroll();
  }, []);

  return (
    <MenuContext.Provider
      value={{
        restaurant,
        categories,
        menuItems,
        filteredItems,
        specials,
        popularDishes,
        currentTable,
        setCurrentTable,
        tableSessionToken,
        setTableSessionToken,
        updateDishRatingLocally,
        loading,
        error,
        activeCategory,
        setActiveCategory,
        selectedCategory: activeCategory, // backwards-compatible alias
        setSelectedCategory: scrollToCategory,
        selectCategory: scrollToCategory,
        scrollToCategory,
        isNavigatingRef,
        dietaryFilter,
        setDietaryFilter,
        availableOnly,
        setAvailableOnly,
        searchQuery,
        setSearchQuery,
        selectedDish,
        setSelectedDish,
        assistantOpen,
        setAssistantOpen,
        assistantInitialQuery,
        setAssistantInitialQuery,
        chatMessages,
        setChatMessages,
        openAssistant,
        closeAssistant,
        dishCountsByCategory,
        refreshMenu: fetchAllData,
        // Phase 5: Wishlist
        wishlist,
        toggleWishlist,
        isWishlisted,
        clearWishlist,
      }}
    >
      {children}
    </MenuContext.Provider>
  );
};

export const useMenu = () => {
  const context = useContext(MenuContext);
  if (!context) throw new Error('useMenu must be used within a MenuProvider');
  return context;
};




