import React from 'react';
import { useMenu } from '../../context/MenuContext';
import { Utensils, Clock, Phone, MapPin } from 'lucide-react';

export const TableBanner = ({ variant = 'home' }) => {
  const { restaurant, currentTable } = useMenu();

  const boxClass = variant === 'menu'
    ? 'rounded-[20px] p-[20px_24px] max-[639px]:p-4 bg-[#322c29] border-[1.5px] border-solid border-[#d99d26] shadow-[0_0_24px_rgba(217,157,38,.22),0_10px_30px_rgba(0,0,0,.35)]'
    : '';

  return (
    <div className={boxClass}>
      <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
        {/* Table Welcome / Status */}
        <div className="flex min-w-0 items-center gap-4 flex-1 text-left">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0">
            <Utensils className="w-7 h-7 text-gold" />
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-serif font-bold" style={{ color: 'var(--text-heading)' }}>
              Welcome to {restaurant?.name || 'Qissa Arabic Restaurant'}
            </h2>
            {currentTable ? (
              <div className="inline-flex items-center gap-2 mt-1 px-3 py-0.5 rounded-full bg-gold-gradient text-white text-xs font-bold tracking-wider uppercase">
                <span>Your Table: {currentTable.label}</span>
                <span style={{ color: 'var(--gold)', opacity: 0.6 }}>•</span>
                <span style={{ color: 'var(--text-heading)', opacity: 0.9 }} capitalize>{currentTable.location}</span>
              </div>
            ) : (
              <p className="text-xs md:text-sm mt-0.5" style={{ color: 'var(--text-body)' }}>
                Browse our digital menu on your phone and place your order directly with your waiter.
              </p>
            )}
          </div>
        </div>

        {/* Restaurant Quick Verified Info */}
        <div className="flex w-full min-w-0 flex-col items-start gap-3 text-xs font-medium max-sm:break-words lg:w-auto lg:flex-row lg:items-center lg:gap-6 lg:text-sm" style={{ color: 'var(--text-body)' }}>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" style={{ color: 'var(--gold)' }} />
            <span>{restaurant?.openingHours || '12:00 PM – 11:30 PM'}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4" style={{ color: 'var(--gold)' }} />
            <a href={`tel:${restaurant?.phone}`} className="transition-colors break-words" style={{ color: 'var(--text-body)' }}>
              {restaurant?.phone || '+91 98765 43210'}
            </a>
          </div>
          <div className="flex min-w-0 items-start gap-2">
            <MapPin className="w-4 h-4" style={{ color: 'var(--gold)' }} />
            <span className="min-w-0 break-words text-left">{restaurant?.address || 'Shop 12-14, Gourmet Galleria, Main Boulevard'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};