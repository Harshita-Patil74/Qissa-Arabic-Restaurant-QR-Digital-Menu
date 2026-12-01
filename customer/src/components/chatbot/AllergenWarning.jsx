import React from 'react';
import { AlertTriangle, ShieldAlert, Info, CheckCircle } from 'lucide-react';

const AllergenWarning = ({
  dishName,
  allergen,
  status, // 'present' | 'absent' | 'unknown' | 'incomplete'
  details,
  onClose,
  onCompare,
  onIngredientQuery,
}) => {
  const variants = {
    present: {
      icon: AlertTriangle,
      iconColor: 'text-gold',
      border: 'border-gold/20',
      bg: 'bg-gold-gradient/10',
      title: 'Allergen Present',
      subTitle: `This dish is recorded as containing ${allergen}.`,
      advice: 'Please avoid it if you have an allergy.',
    },
    absent: {
      icon: CheckCircle,
      iconColor: 'text-emerald-600',
      border: 'border-emerald-100',
      bg: 'bg-emerald-50',
      title: 'Allergen Not Listed',
      subTitle: `This dish does not list ${allergen} in its verified allergen records.`,
      advice: 'Please confirm directly with restaurant staff before ordering.',
    },
    unknown: {
      icon: ShieldAlert,
      iconColor: 'text-card',
      border: 'border-border',
      bg: 'bg-pattern',
      title: 'Allergen Information Unknown',
      subTitle: `I don't have verified ${allergen}-allergen information for this dish.`,
      advice: 'The verified allergens listed are incomplete. Please confirm directly with Qissa restaurant staff.',
    },
    incomplete: {
      icon: ShieldAlert,
      iconColor: 'text-card',
      border: 'border-border',
      bg: 'bg-pattern',
      title: 'Incomplete Allergen Records',
      subTitle: `Allergen records for ${dishName} are incomplete.`,
      advice: 'I cannot confirm that it is allergen-free. Please confirm allergens with restaurant staff before ordering.',
    },
  };

  const v = variants[status];

  return (
    <div className={`p-4 rounded-2xl border ${v.border} ${v.bg} shadow-sm`}>
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0 ${v.iconColor}`}>
          <v.icon className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <h4 className="font-serif font-bold text-sm text-heading">{v.title}</h4>
          <p className="text-xs sm:text-sm text-body mb-1">{v.subTitle}</p>
          <p className="text-[10px] text-card">{v.advice}</p>
        </div>
      </div>

      {details && (
        <div className="p-3 rounded-xl bg-card border border-border mb-4">
          <p className="text-[10px] font-bold text-body uppercase tracking-wider mb-1">
            Details for {dishName}
          </p>
          <p className="text-xs sm:text-sm text-heading">{details}</p>
        </div>
      )}

      {/* Safety notice */}
      <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-200/50">
        <div className="flex items-start gap-2 mb-2">
          <Info className="w-4 h-4 text-gold shrink-0 mt-0.5" />
          <p className="text-[10px] text-rose-700 leading-relaxed">
            ⚠️ Allergen information may be incomplete. Cross-contact and cross-contamination risks have not been verified.
            Please confirm allergens and preparation practices directly with Qissa restaurant staff before ordering or consuming.
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onCompare}
          className="flex-1 min-w-[120px] py-2.5 rounded-xl border border-border bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
        >
          Compare dishes
        </button>
        <button
          type="button"
          onClick={onIngredientQuery}
          className="flex-1 min-w-[120px] py-2.5 rounded-xl border border-border bg-card text-[11px] font-bold text-body hover:bg-border hover:text-gold transition-colors cursor-pointer"
        >
          Ingredients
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

export default AllergenWarning;