import React from 'react';
import { Info, ShieldAlert } from 'lucide-react';

const IngredientInfo = ({ dishName, ingredients, queryIngredient, contains, onClose, onAllergenQuery }) => {
  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-bg p-4 flex items-center justify-between">
        <h3 className="font-serif font-bold text-heading text-sm sm:text-base">
          Ingredients
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-white/20 text-heading flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer"
          aria-label="Close ingredient info"
        >
          <ShieldAlert className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4">
        {/* Dish header */}
        <div className="mb-4">
          <h4 className="font-serif font-bold text-sm sm:text-base text-heading leading-tight mb-1">
            {dishName}
          </h4>
        </div>

        {/* Ingredient answer */}
        <div className="mb-4 p-3 rounded-xl bg-card/50 border border-border">
          {queryIngredient ? (
            <>
              <p className="text-xs sm:text-sm text-body mb-1">
                Does it contain <span className="font-bold text-heading">{queryIngredient}</span>?
              </p>
              <p className={`text-xs sm:text-sm font-bold ${contains ? 'text-emerald-700' : 'text-gold'}`}>
                {contains ? 'Yes' : 'No'}
              </p>
            </>
          ) : (
            <>
              <p className="text-xs sm:text-sm text-body mb-1">
                Verified ingredients listed for this dish:
              </p>
              <p className="text-xs sm:text-sm text-heading">
                {ingredients.join(', ')}
              </p>
            </>
          )}
        </div>

        {/* Full ingredients list */}
        <div className="mb-4">
          <p className="text-[10px] font-bold text-body uppercase tracking-wider mb-2">
            All listed ingredients
          </p>
          <div className="flex flex-wrap gap-1.5">
            {ingredients.map((ing, idx) => (
              <span
                key={idx}
                className="px-2.5 py-1 rounded-full bg-card border border-border text-[10px] text-heading font-medium"
              >
                {ing}
              </span>
            ))}
          </div>
        </div>

        {/* Safety notice */}
        <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-200/50">
          <div className="flex items-start gap-2 mb-2">
            <Info className="w-4 h-4 text-gold shrink-0 mt-0.5" />
            <p className="text-[10px] text-rose-700 leading-relaxed">
              Absence from the menu record does not guarantee an ingredient is not present.
              Please confirm with Qissa restaurant staff if you have dietary restrictions.
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onAllergenQuery}
            className="flex-1 min-w-[120px] py-2.5 rounded-xl border border-border bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
          >
            Check allergens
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
    </div>
  );
};

export default IngredientInfo;