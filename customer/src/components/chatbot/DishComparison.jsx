import React from 'react';
import { resolveDishImage, handleImageError } from '../../utils/imageHelper';
import { Eye, Plus, X } from 'lucide-react';

const DishComparison = ({ dishes, onClose, onIngredientQuery, onAllergenQuery, onCompareMore }) => {
  if (!dishes || dishes.length < 2) return null;

  const formatSpice = (dish) => {
    if (!dish.flavours?.length) return 'Not listed';
    const f = dish.flavours.map((fl) => fl.toLowerCase());
    if (f.includes('spicy')) return 'Spicy';
    if (f.includes('mild')) return 'Mild';
    return 'Not listed';
  };

  const formatPrep = (dish) => {
    if (!dish.preparationMethods?.length) return 'Not listed';
    return dish.preparationMethods.join(', ');
  };

  const formatCategory = (dish) => dish.categoryName || 'Unlisted category';

  const getDiffHighlights = (d1, d2, d3) => {
    const highlights = [];
    const priceDiff = d3 ? Math.max(d1.price, d2.price, d3.price) - Math.min(d1.price, d2.price, d3.price) : Math.abs(d1.price - d2.price);
    if (priceDiff > 0) highlights.push({ type: 'price', text: `Price difference: ₹${priceDiff}` });

    const vegCount = [d1, d2, d3].filter(Boolean).filter((d) => d.isVeg).length;
    if (vegCount > 0 && vegCount < [d1, d2, d3].filter(Boolean).length) {
      highlights.push({ type: 'diet', text: 'Mixed vegetarian & non-vegetarian options' });
    }

    const spiceSet = new Set([d1, d2, d3].filter(Boolean).map(formatSpice));
    if (spiceSet.size > 1 && !spiceSet.has('Not listed')) {
      highlights.push({ type: 'spice', text: 'Different spice levels' });
    }

    return highlights;
  };

  const highlights = dishes.length >= 2 ? getDiffHighlights(dishes[0], dishes[1], dishes[2] || null) : [];

  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-bg p-4 flex items-center justify-between">
        <h3 className="font-serif font-bold text-heading text-sm sm:text-base">
          Dish Comparison
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-white/20 text-heading flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer"
          aria-label="Close comparison"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Dish Cards Row */}
      <div className="flex-1 overflow-x-auto no-scrollbar px-4 py-4 scroll-smooth -space-x-2">
        {dishes.map((dish, idx) => (
          <div
            key={dish._id}
            className="min-w-[200px] sm:min-w-[220px] md:min-w-[260px] flex-shrink-0 px-2"
          >
            <div className="bg-pattern rounded-2xl overflow-hidden border border-border flex flex-col h-full card-glow">
              {/* Image */}
              <div className="relative aspect-square w-full overflow-hidden bg-pattern">
                <img
                  src={resolveDishImage(dish.primaryImage)}
                  alt={dish.name}
                  onError={handleImageError}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 px-2 py-1 rounded-md bg-white/90 backdrop-blur flex items-center gap-1 shadow-sm">
                  <span
                    className={`w-2 h-2 rounded-full ${dish.isVeg ? 'bg-emerald-600' : 'bg-gold'}`}
                  />
                  <span className="text-[10px] font-bold text-heading">
                    {dish.isVeg ? 'Veg' : 'Non-Veg'}
                  </span>
                </div>
                {dish.isAvailable === false && (
                  <div className="absolute inset-x-0 bottom-0 bg-heading/80 text-white text-[10px] font-bold text-center py-1">
                    Unavailable
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-serif font-bold text-xs sm:text-sm text-heading leading-tight mb-1 truncate">
                    {dish.name}
                  </h4>
                  {dish.arabicName && (
                    <span className="font-arabic text-[10px] text-gold block truncate mb-2">
                      {dish.arabicName}
                    </span>
                  )}
                  <p className="text-[10px] sm:text-xs text-body mb-2 line-clamp-2">
                    {dish.categoryName || 'Category not listed'}
                  </p>

                  {/* Price */}
                  <div className="flex items-baseline gap-1 mb-3">
                    <span className="font-serif font-bold text-sm sm:text-base text-heading">
                      ₹{dish.price}
                    </span>
                  </div>

                  {/* Quick tags */}
                  <div className="flex flex-wrap gap-1 mb-3">
                    {dish.spiceLevel && (
                      <span className="text-[9px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                        {formatSpice(dish)}
                      </span>
                    )}
                    {dish.flavours?.some((f) => f.toLowerCase() === 'spicy') && (
                      <span className="text-[9px] font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-100">
                        Spicy
                      </span>
                    )}
                  </div>

                  {/* Action */}
                  <button
                    type="button"
                    disabled={dish.isAvailable === false}
                    onClick={() => {
                      if (dish.isAvailable === false) return;
                      onIngredientQuery?.(dish.name);
                    }}
                    className="w-full py-2 rounded-xl border border-border bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Ingredients
                  </button>
                </div>

                {/* Bottom actions */}
                <div className="border-t border-border/40 pt-3 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={dish.isAvailable === false}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (dish.isAvailable === false) return;
                      onAllergenQuery?.(dish.name);
                    }}
                    className="flex items-center gap-1.5 text-[10px] font-semibold text-gold disabled:opacity-50 cursor-pointer"
                  >
                    <span className="w-3 h-3 rounded-full border border-gold flex items-center justify-center">
                      <span className="w-1 h-1 bg-gold rounded-full" />
                    </span>
                    Allergens
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Table (Desktop) */}
      <div className="hidden md:block p-4 border-t border-border bg-card/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="text-[10px] font-bold text-card border-b border-border">
                <th className="pb-3 w-1/3">Field</th>
                {dishes.map((dish) => (
                  <th key={dish._id} className="pb-3 text-center">
                    {dish.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="bg-card border-b border-border">
                <td className="py-2 text-xs font-medium text-heading">Price</td>
                {dishes.map((dish) => (
                  <td key={dish._id} className="py-2 text-center text-xs sm:text-sm text-heading">
                    ₹{dish.price}
                  </td>
                ))}
              </tr>
              <tr className="bg-card/50 border-b border-border">
                <td className="py-2 text-xs font-medium text-heading">Type</td>
                {dishes.map((dish) => (
                  <td key={dish._id} className="py-2 text-center text-xs sm:text-sm text-heading">
                    {dish.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-border">
                <td className="py-2 text-xs font-medium text-heading">Category</td>
                {dishes.map((dish) => (
                  <td key={dish._id} className="py-2 text-center text-xs sm:text-sm text-heading">
                    {formatCategory(dish)}
                  </td>
                ))}
              </tr>
              <tr className="bg-card/50 border-b border-border">
                <td className="py-2 text-xs font-medium text-heading">Spice Level</td>
                {dishes.map((dish) => (
                  <td key={dish._id} className="py-2 text-center text-xs sm:text-sm text-heading">
                    {formatSpice(dish)}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-border">
                <td className="py-2 text-xs font-medium text-heading">Preparation</td>
                {dishes.map((dish) => (
                  <td key={dish._id} className="py-2 text-center text-xs sm:text-sm text-heading">
                    {formatPrep(dish)}
                  </td>
                ))}
              </tr>
              <tr className="bg-card/50 border-b border-border">
                <td className="py-2 text-xs font-medium text-heading">Ingredients</td>
                {dishes.map((dish) => (
                  <td key={dish._id} className="py-2 text-center text-[10px] sm:text-xs text-heading leading-relaxed">
                    {dish.ingredients?.length ? dish.ingredients.join(', ') : 'Not listed'}
                  </td>
                ))}
              </tr>
              <tr className="border-b border-border">
                <td className="py-2 text-xs font-medium text-heading">Allergens</td>
                {dishes.map((dish) => (
                  <td key={dish._id} className="py-2 text-center text-[10px] sm:text-xs text-heading leading-relaxed">
                    {dish.allergens?.length ? dish.allergens.join(', ') : 'Not verified'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Highlights */}
      {highlights.length > 0 && (
        <div className="p-4 bg-rose-50/50 border-t border-border">
          <h4 className="text-[10px] font-bold text-rose-700 mb-2 uppercase tracking-wider">
            Key differences
          </h4>
          <ul className="text-xs text-heading space-y-1 list-disc list-inside">
            {highlights.map((h, i) => (
              <li key={i}>{h.text}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Footer actions */}
      <div className="p-4 border-t border-border bg-card flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onCompareMore}
          className="flex-1 py-2.5 rounded-xl border border-border bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
        >
          <Plus className="w-3 h-3 mr-1.5" /> Compare more dishes
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2.5 rounded-xl bg-gold-gradient text-white text-[11px] font-bold hover:bg-gold-gradient-hover transition-colors cursor-pointer"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default DishComparison;