import React from 'react';
import { Info } from 'lucide-react';

const ArabicDictionary = ({ term, arabicTerm, explanation, category, isQissaSpecific, onClose, onTranslate, onExplainMore }) => {
  return (
    <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="bg-bg p-4 flex items-center justify-between">
        <h3 className="font-serif font-bold text-heading text-sm sm:text-base">
          Arabic Food Dictionary
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-white/20 text-heading flex items-center justify-center hover:bg-white/30 transition-colors cursor-pointer"
          aria-label="Close dictionary"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4">
        {/* Term header */}
        <div className="mb-4">
          <div className="flex items-baseline gap-2 mb-1">
            <h4 className="font-serif font-bold text-sm sm:text-base text-heading leading-tight">
              {term}
            </h4>
            {arabicTerm && (
              <span
                className="font-arabic text-lg sm:text-xl text-gold leading-none select-all"
                dir="rtl"
                lang="ar"
              >
                {arabicTerm}
              </span>
            )}
          </div>
          {category && (
            <span className="text-[10px] font-bold text-gold uppercase tracking-wider block mb-3">
              {category}
            </span>
          )}
        </div>

        {/* Explanation */}
        <div className="mb-4">
          <p className="text-xs sm:text-sm text-body mb-2">
            {isQissaSpecific ? 'Qissa menu information' : 'General culinary knowledge'}
          </p>
          <p className="text-xs sm:text-sm text-heading leading-relaxed">
            {explanation}
          </p>
        </div>

        {/* Source note */}
        <div className="p-3 rounded-xl bg-card/50 border border-border">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-card shrink-0 mt-0.5" />
            <p className="text-[10px] text-card leading-relaxed">
              {isQissaSpecific
                ? 'This information is based on Qissa restaurant\u2019s verified menu record.'
                : 'This is general culinary knowledge. Qissa\u2019s specific recipe or preparation may vary \u2014 please ask staff for details.'}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-border">
          <button
            type="button"
            onClick={onExplainMore}
            className="flex-1 min-w-[120px] py-2.5 rounded-xl border border-border bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
          >
            Explain more
          </button>
          <button
            type="button"
            onClick={onTranslate}
            className="flex-1 min-w-[120px] py-2.5 rounded-xl border border-border bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
          >
            Translate to Arabic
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

export default ArabicDictionary;