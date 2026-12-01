import React, { useMemo } from 'react';
import { resolveDishImage, handleImageError } from '../../utils/imageHelper';
import { Heart, SkipForward, Eye, RefreshCw } from 'lucide-react';

const PersonalizedSuggestions = ({
  allDishes,
  shortlistedIds,
  skippedIds,
  preferences,
  onShortlist,
  onSkip,
  onViewDetails,
}) => {
  if (!allDishes || allDishes.length === 0) return null;

  const { foodType, maxPrice, flavours = [], preparationMethods = [], excludedDishIds = [], rejectedDishIds = [] } = preferences || {};

  const isShortlisted = (id) => shortlistedIds.includes(id);
  const isSkipped = (id) => skippedIds.includes(id);
  const isExcluded = (id) => excludedDishIds.includes(id) || rejectedDishIds.includes(id);

  // Base filter: available, not skipped, not excluded
  const baseFilter = (d) => d.isAvailable !== false && !isSkipped(d._id) && !isExcluded(d._id);

  // Food type filter (vegetarian/non-veg)
  const foodTypeFilter = (d) => {
    if (foodType === 'veg' && !d.isVeg) return false;
    if (foodType === 'nonVeg' && d.isVeg) return false;
    return true;
  };

  // For You - matches food type, budget, not skipped/excluded
  const forYou = useMemo(() => {
    return allDishes.filter((d) => baseFilter(d) && foodTypeFilter(d) && (!maxPrice || d.price <= maxPrice)).slice(0, 4);
  }, [allDishes, foodType, maxPrice, shortlistedIds, skippedIds, excludedDishIds, rejectedDishIds]);

  // Similar to Your Favorites - same category as shortlisted, respects food type
  const similarToFavorites = useMemo(() => {
    if (shortlistedIds.length === 0) return [];
    const shortlistedDishes = allDishes.filter((d) => shortlistedIds.includes(d._id));
    const favCategories = new Set(shortlistedDishes.map((d) => d.categoryId?.toString()));
    return allDishes.filter((d) => baseFilter(d) && foodTypeFilter(d) && favCategories.has(d.categoryId?.toString()) && !shortlistedIds.includes(d._id)).slice(0, 4);
  }, [allDishes, shortlistedIds, foodType, excludedDishIds, rejectedDishIds]);

  // Discover Something New - dishes not shortlisted, not skipped, not previously recommended, respects food type
  const discoverNew = useMemo(() => {
    return allDishes.filter((d) => baseFilter(d) && foodTypeFilter(d) && !shortlistedIds.includes(d._id)).slice(0, 4);
  }, [allDishes, shortlistedIds, foodType, skippedIds, excludedDishIds, rejectedDishIds]);

  // Budget-Friendly Picks - under budget, respects food type
  const budgetFriendly = useMemo(() => {
    if (!maxPrice) return [];
    return allDishes.filter((d) => baseFilter(d) && foodTypeFilter(d) && d.price <= maxPrice).sort((a, b) => a.price - b.price).slice(0, 4);
  }, [allDishes, maxPrice, foodType, shortlistedIds, skippedIds, excludedDishIds, rejectedDishIds]);

  // Based on Your Taste - matches flavours or preparation methods, respects food type
  const basedOnTaste = useMemo(() => {
    if (flavours.length === 0 && preparationMethods.length === 0) return [];
    return allDishes.filter((d) => {
      if (!baseFilter(d) || !foodTypeFilter(d)) return false;
      const dishFlavours = (d.flavours || []).map((f) => f.toLowerCase());
      const dishPrep = (d.preparationMethods || []).map((p) => p.toLowerCase());
      const matchFlavour = flavours.some((f) => dishFlavours.includes(f.toLowerCase()));
      const matchPrep = preparationMethods.some((p) => dishPrep.includes(p.toLowerCase()));
      return matchFlavour || matchPrep;
    }).slice(0, 4);
  }, [allDishes, flavours, preparationMethods, foodType, shortlistedIds, skippedIds, excludedDishIds, rejectedDishIds]);

  // Your Shortlist - shortlisted dishes (always show, even if not matching current filter)
  const yourShortlist = useMemo(() => {
    return allDishes.filter((d) => shortlistedIds.includes(d._id));
  }, [allDishes, shortlistedIds]);

  const sections = [
    { id: 'foryou', title: 'For You', icon: '⭐', dishes: forYou, empty: 'No matches yet — tell me your preferences!' },
    { id: 'favorites', title: 'Similar to Your Favorites', icon: '🤍', dishes: similarToFavorites, empty: 'Shortlist a dish to see similar options' },
    { id: 'discover', title: 'Discover Something New', icon: '🆕', dishes: discoverNew, empty: 'All available dishes explored' },
    { id: 'budget', title: 'Budget-Friendly Picks', icon: '💰', dishes: budgetFriendly, empty: 'Set a budget to see picks within your range' },
    { id: 'taste', title: 'Based on Your Taste', icon: '👅', dishes: basedOnTaste, empty: 'Share your flavor or cooking preference' },
    { id: 'shortlist', title: 'Your Shortlist', icon: '📋', dishes: yourShortlist, empty: 'Shortlist dishes to save them here' },
  ];

  return (
    <div className="space-y-6">
      {sections.map((section) => {
        if (section.dishes.length === 0) return null;
        return (
          <div key={section.id} className="rounded-2xl overflow-hidden bg-card">
            <div className="px-4 py-3 bg-card/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs">{section.icon}</span>
                <h4 className="font-serif font-bold text-xs sm:text-sm text-heading">{section.title}</h4>
              </div>
              {section.id !== 'shortlist' && (
                <button
                  type="button"
                  onClick={() => {
                    // Triggered externally via onShowAnother or similar
                  }}
                  className="text-[10px] font-bold text-gold hover:text-gold-gradient transition-colors cursor-pointer"
                  aria-label={`Show more ${section.title}`}
                >
                  Show Another
                </button>
              )}
            </div>
            <div className="px-4 py-3">
              <div className="grid grid-cols-2 gap-3">
                {section.dishes.map((dish) => {
                  const isVeg = dish.isVeg;
                  const imgSrc = resolveDishImage(dish.primaryImage);
                  const alreadyShortlisted = isShortlisted(dish._id);
                  const alreadySkipped = isSkipped(dish._id);
                  return (
                    <div key={dish._id} className="bg-[#322c29] rounded-xl overflow-hidden flex flex-col h-full">
                      <div className="relative aspect-square w-full overflow-hidden bg-card">
                        <img
                          src={imgSrc}
                          alt={dish.name}
                          onError={(e) => handleImageError(e)}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-white/95 backdrop-blur-xs flex items-center gap-1 shadow-xs">
                          <span className={`w-2 h-2 rounded-full ${isVeg ? 'bg-emerald-600' : 'bg-gold'}`} />
                          <span className="text-[8px] font-bold text-heading">{isVeg ? 'Veg' : 'Non-Veg'}</span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onShortlist?.(dish);
                          }}
                          className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white/90 backdrop-blur-xs flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                          aria-label={alreadyShortlisted ? `Remove ${dish.name} from shortlist` : `Add ${dish.name} to shortlist`}
                        >
                          <Heart className={`w-3 h-3 ${alreadyShortlisted ? 'text-gold fill-gold' : 'text-card'}`} />
                        </button>
                      </div>
                      <div className="p-3 flex-1 flex flex-col justify-between">
                        <div>
                          <h5 className="font-serif font-bold text-xs text-heading mb-1 truncate">{dish.name}</h5>
                          {dish.arabicName && (
                            <span className="font-arabic text-[9px] text-gold block truncate" dir="rtl" lang="ar">{dish.arabicName}</span>
                          )}
                          <div className="flex items-baseline gap-1 mt-1">
                            <span className="font-serif font-bold text-xs text-heading">₹{dish.price}</span>
                          </div>
                          <p className="text-[9px] text-body mt-1 line-clamp-1">{dish.categoryName || 'Category not listed'}</p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onViewDetails?.(dish);
                          }}
                          className="w-full py-2 rounded-lg bg-card text-[10px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default PersonalizedSuggestions;