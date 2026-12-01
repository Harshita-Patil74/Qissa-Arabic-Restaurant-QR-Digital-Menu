import React from 'react';
import { useMenu } from '../../context/MenuContext';
import { Clock, Phone, MapPin, Instagram, Facebook, MessageCircle, Heart } from 'lucide-react';
import { FooterMap } from './FooterMap';

export const RestaurantFooter = () => {
  const { restaurant } = useMenu();

  const galleryImages = [
    'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1579372786545-d24232daf58c?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=400&q=80',
  ];

  return (
    <footer id="footer" className="qs-footer-zone bg-footer pt-12 sm:pt-16 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Visual Instagram / Food Gallery Strip */}
        <div id="gallery" className="mb-16">
          <div className="flex items-center justify-between mb-4">
            <div>
              <span className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'var(--f-gold)' }}>
                Captured Moments
              </span>
              <h3 className="font-serif text-xl sm:text-2xl font-bold" style={{ color: 'var(--f-heading)' }}>Food & Atmosphere</h3>
            </div>
            <span className="text-xs" style={{ color: 'var(--f-body)' }}>@qissa.restaurant</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            {galleryImages.map((src, i) => (
              <div
                key={i}
                className="relative aspect-square rounded-2xl overflow-hidden bg-card group cursor-pointer"
              >
                <img
                  src={src}
                  alt="Restaurant ambiance"
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 opacity-80 group-hover:opacity-100"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Footer Map */}
        <FooterMap />

        {/* Info Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pb-12">
          {/* Brand Intro */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gold-gradient text-white flex items-center justify-center font-arabic text-xl font-bold">
                ق
              </div>
              <div>
                <h4 className="font-serif text-xl font-bold" style={{ color: 'var(--f-heading)' }}>{restaurant?.name || 'Qissa Arabic Restaurant'}</h4>
                <span className="font-arabic text-sm" style={{ color: 'var(--f-gold)' }}>قصة للمأكولات العربية</span>
              </div>
            </div>
            <p className="text-xs sm:text-sm max-w-md leading-relaxed" style={{ color: 'var(--f-body)' }}>
              Every dish is a chapter in our culinary journey. We bring you the true authentic warmth of
              Arabic hospitality, slow-smoked charcoal meats, fragrant Yemen mandi, and rich mezze platters.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href={restaurant?.socialLinks?.instagram || '#'}
                target="_blank"
                rel="noreferrer"
                className="w-11 h-11 rounded-full bg-card/50 hover:bg-gold-gradient flex items-center justify-center transition-colors"
                style={{ color: 'var(--f-body)' }}
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href={restaurant?.socialLinks?.facebook || '#'}
                target="_blank"
                rel="noreferrer"
                className="w-11 h-11 rounded-full bg-card/50 hover:bg-gold-gradient flex items-center justify-center transition-colors"
                style={{ color: 'var(--f-body)' }}
                aria-label="Facebook"
              >
                <Facebook className="w-4 h-4" />
              </a>
              <a
                href={`https://wa.me/${(restaurant?.phone || '').replace(/[^\d]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="w-11 h-11 rounded-full bg-card/50 hover:bg-gold-gradient flex items-center justify-center transition-colors"
                style={{ color: 'var(--f-body)' }}
                aria-label="WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Opening Hours */}
          <div className="space-y-3">
            <h5 className="font-serif font-bold text-sm tracking-wider uppercase" style={{ color: 'var(--f-gold)' }}>
              Opening Hours
            </h5>
            <div className="flex items-start gap-2.5 text-xs" style={{ color: 'var(--f-body)' }}>
                <Clock className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--f-gold)' }} />
                <div>
                  <p className="font-semibold" style={{ color: 'var(--f-heading)' }}>Daily Dining & Takeout</p>
                  <p className="" style={{ color: 'var(--f-body)' }}>{restaurant?.openingHours || '12:00 PM – 11:30 PM'}</p>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--f-gold)' }}>● Kitchen Open Now</p>
                </div>
              </div>
          </div>

          {/* Location & Contact */}
          <div id="contact" className="space-y-3">
            <h5 className="font-serif font-bold text-sm tracking-wider uppercase" style={{ color: 'var(--f-gold)' }}>
              Contact & Location
            </h5>
            <div className="space-y-2 text-xs" style={{ color: 'var(--f-body)' }}>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--f-gold)' }} />
                <span className="break-words" style={{ color: 'var(--f-body)' }}>{restaurant?.address || 'Shop 12-14, Gourmet Galleria, Main Boulevard'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 shrink-0" style={{ color: 'var(--f-gold)' }} />
                <a href={`tel:${restaurant?.phone}`} className="transition-colors" style={{ color: 'var(--f-body)' }}>
                  {restaurant?.phone || '+91 98765 43210'}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs" style={{ color: 'var(--f-small)' }}>
          <p>© {new Date().getFullYear()} Qissa Arabic Restaurant. All rights reserved.</p>
          <p className="flex items-center gap-1">
            <span>Crafted with</span>
            <Heart className="w-3.5 h-3.5" style={{ color: 'var(--f-gold)' }} />
            <span>for authentic Arabic dining</span>
          </p>
        </div>
      </div>
    </footer>
  );
};