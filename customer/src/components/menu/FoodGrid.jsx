import React, { useMemo } from 'react';
import { useMenu } from '../../context/MenuContext';
import { FoodCard, ScrollReveal } from './FoodCard';
import {
  Soup,
  Salad,
  UtensilsCrossed,
  Flame,
  CookingPot,
  Cake,
  GlassWater,
  Coffee,
  Sparkles,
  Utensils,
  SearchX,
  RotateCcw,
  Search,
} from 'lucide-react';

// Category Icon Mapping
const getCategoryIcon = (slug = '', name = '') => {
  const s = (slug || '').toLowerCase();
  const n = (name || '').toLowerCase();

  if (s.includes('soup') || n.includes('soup') || n.includes('shurba')) {
    return <Soup className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('salad') || n.includes('salad') || n.includes('sulta')) {
    return <Salad className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('hummus') || n.includes('hummus')) {
    return <Sparkles className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('grill') || n.includes('grill') || n.includes('kebab')) {
    return <Flame className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('clay-oven') || n.includes('oven') || n.includes('manakeesh')) {
    return <Flame className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('rice') || n.includes('rice') || n.includes('mandi') || n.includes('kabsa')) {
    return <CookingPot className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('gravy') || s.includes('stew') || n.includes('gravy') || n.includes('stew')) {
    return <CookingPot className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('dessert') || n.includes('dessert') || n.includes('kunafeh') || n.includes('baklava')) {
    return <Cake className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('drink') || n.includes('drink') || n.includes('beverage') || n.includes('mojito')) {
    return <GlassWater className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('hot-beverage') || n.includes('tea') || n.includes('coffee')) {
    return <Coffee className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  if (s.includes('cold-mezze') || s.includes('hot-mezze') || n.includes('mezze')) {
    return <UtensilsCrossed className="w-5 h-5 sm:w-6 sm:h-6" />;
  }
  return <Utensils className="w-5 h-5 sm:w-6 sm:h-6" />;
};

export const FoodGrid = () => {
  const {
    filteredItems,
    categories,
    loading,
    searchQuery,
    setSearchQuery,
    dietaryFilter,
    setDietaryFilter,
    availableOnly,
    setAvailableOnly,
    activeCategory,
    selectCategory,
  } = useMenu();

  const categoryGroups = useMemo(() => {
    return categories.map((cat) => {
      const items = filteredItems.filter((item) => {
        const itemCatId = item.categoryId?._id || item.categoryId;
        return itemCatId?.toString() === cat._id.toString();
      });
      return { category: cat, items };
    });
  }, [filteredItems, categories]);

  if (loading && categories.length === 0) {
    return (
      <div className="py-20 text-center bg-section">
        <div className="inline-block w-10 h-10 border-4 border-gold border-t-transparent rounded-full animate-spin mb-4" />
        <p className="font-serif text-lg" style={{ color: 'var(--text-heading)' }}>Preparing our menu...</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold-gradient text-white text-xs font-bold hover:bg-gold-gradient-hover transition-all shadow-sm"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  // 1. Search Query View: When user actively typed in search bar
  if (searchQuery && searchQuery.trim()) {
    const isSearching = true;

    return (
      <div id="menu-section" className="space-y-8 scroll-mt-36 bg-section">
        {/* Search Results Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gold-gradient/10 flex items-center justify-center text-gold shadow-xs flex-shrink-0">
              <Search className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
                <div className="flex items-baseline gap-2.5">
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-heading)' }}>
                    Search Results
                  </h3>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-small)' }}>
                    ({filteredItems.length} {filteredItems.length === 1 ? 'match' : 'matches'})
                  </span>
                </div>
                <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--text-body)' }}>
                  Showing dishes matching "{searchQuery.trim()}"
                </p>
            </div>
          </div>

          {/* Clear Search button */}
          <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setSearchQuery('')}
                className="text-xs font-bold hover:underline px-2 py-1"
                style={{ color: 'var(--gold)' }}
              >
                Clear Search
              </button>
          </div>
        </div>

        {/* Results Grid (2 Columns on mobile) */}
            {filteredItems.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
            {filteredItems.map((item, idx) => (
              <FoodCard key={item._id} item={item} entranceDelay={Math.min(idx % 8, 7) * 55} />
            ))}
          </div>
        ) : (
          <div className="py-16 px-4 text-center max-w-md mx-auto bg-white/5 rounded-3xl p-8 shadow-sm card-glow">
            <div className="w-16 h-16 rounded-full bg-gold-gradient/10 text-gold flex items-center justify-center mx-auto mb-4">
              <SearchX className="w-8 h-8" />
            </div>
            <h3 className="mb-2 font-serif text-xl font-bold" style={{ color: 'var(--text-heading)' }}>No Matching Dishes</h3>
            <p className="mb-6 text-xs leading-relaxed" style={{ color: 'var(--text-body)' }}>
              We couldn't find any dishes matching "{searchQuery}". Try different keywords or reset your filters.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setDietaryFilter('all');
                setAvailableOnly(false);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gold-gradient text-white text-xs font-bold hover:bg-gold-gradient-hover transition-all shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  // Complete Menu: Render each category section sequentially
  return (
    <div id="menu-section" className="space-y-12">
      {categoryGroups.map(({ category, items }) => {
        const hasItems = items.length > 0;

        return (
          <section
            key={category._id}
            id={`category-${category._id}`}
            data-category-id={category._id}
            className="scroll-mt-36"
          >
            {/* Category Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 mb-6">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-gold flex-shrink-0">
                  {getCategoryIcon(category.slug, category.name)}
                </div>
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="font-serif text-2xl sm:text-3xl font-bold" style={{ color: 'var(--text-heading)' }}>
                      {category.name}
                    </h3>
                    {category.arabicName && (
                      <span className="font-arabic text-base sm:text-lg" style={{ color: 'var(--gold)' }}>
                        {category.arabicName}
                      </span>
                    )}
                  </div>
                  {category.description && (
                    <p className="text-xs sm:text-sm mt-0.5 leading-snug" style={{ color: 'var(--text-body)' }}>
                      {category.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="self-start sm:self-center">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/5 text-xs font-semibold" style={{ color: 'var(--text-body)' }}>
                  {items.length} {items.length === 1 ? 'dish' : 'dishes'}
                </span>
              </div>
            </div>

            {/* Category Food Grid (2 Columns on mobile matching Screen 2) */}
            {hasItems ? (
              <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
                {items.map((item, idx) => (
                  <FoodCard key={item._id} item={item} entranceDelay={Math.min(idx % 8, 7) * 55} />
                ))}
              </div>
            ) : (
              <div className="py-8 px-4 text-center bg-white/5 rounded-2xl max-w-md mx-auto">
                <p className="text-xs" style={{ color: 'var(--text-body)' }}>
                  No {dietaryFilter !== 'all' ? dietaryFilter : ''} dishes match in{' '}
                  <span className="font-semibold" style={{ color: 'var(--text-heading)' }}>{category.name}</span>.
                  {dietaryFilter !== 'all' && (
                    <button
                      onClick={() => setDietaryFilter('all')}
                      className="ml-2 text-xs font-bold underline hover:text-gold"
                      style={{ color: 'var(--gold)' }}
                    >
                      Clear filters
                    </button>
                  )}
                </p>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};