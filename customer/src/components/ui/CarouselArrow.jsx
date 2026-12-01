import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Reusable carousel arrow button.
 * @param {'prev' | 'next'} direction - arrow direction
 * @param {boolean} isDisabled - whether the arrow is disabled (at edge)
 * @param {() => void} onClick - click handler
 * @param {string} ariaLabel - accessibility label
 */
export function CarouselArrow({ direction, isDisabled, onClick, ariaLabel }) {
  const Icon = direction === 'prev' ? ChevronLeft : ChevronRight;
  const sideClass = direction === 'prev' ? 'qs-carousel-arrow--prev' : 'qs-carousel-arrow--next';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-label={ariaLabel}
      className={`qs-carousel-arrow ${sideClass}`}
    >
      <Icon className="w-5 h-5" />
    </button>
  );
}
