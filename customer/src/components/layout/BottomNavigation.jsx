import React from 'react';
import { useMenu } from '../../context/MenuContext';
import { useNavigate } from 'react-router-dom';
import { Home, Sparkles, Star } from 'lucide-react';

export const BottomNavigation = ({ activeTab, onTabChange, onOpenAssistant, onOpenRatings }) => {
  const { selectCategory, categories } = useMenu();
  const navigate = useNavigate();

  const handleMenuClick = () => {
    onTabChange('menu');
    navigate('/menu');
  };

  const handleSpecialsClick = () => {
    onTabChange('specials');
    const target = document.getElementById('specials-section');
    if (target) {
      const navOffset = 80;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - navOffset;
      window.scrollTo({ top: Math.max(0, offsetPosition), behavior: 'smooth' });
    }
  };

  const handleRatingsClick = () => {
    onTabChange('ratings');
    if (onOpenRatings) {
      onOpenRatings();
    } else {
      const target = document.getElementById('menu-section');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 sm:hidden bg-card/95 backdrop-blur-md shadow-lg px-3 pr-[76px] pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center justify-around transition-all">
      {/* 1. Menu Tab */}
      <button
        type="button"
        onClick={handleMenuClick}
        className={`flex flex-col items-center justify-center gap-1 py-1 px-3 rounded-2xl transition-all cursor-pointer ${
          activeTab === 'menu'
            ? 'text-gold'
            : 'text-card hover:text-heading'
        }`}
      >
        <Home className={`w-5 h-5 ${activeTab === 'menu' ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
        <span className="text-[11px] font-semibold tracking-tight">Menu</span>
      </button>

      {/* 2. Specials Tab */}
      <button
        type="button"
        onClick={handleSpecialsClick}
        className={`flex flex-col items-center justify-center gap-1 py-1 px-3 rounded-2xl transition-all cursor-pointer ${
          activeTab === 'specials'
            ? 'text-gold'
            : 'text-card hover:text-heading'
        }`}
      >
        <Sparkles className={`w-5 h-5 ${activeTab === 'specials' ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
        <span className="text-[11px] font-semibold tracking-tight">Specials</span>
      </button>

      {/* 3. Ratings Tab */}
      <button
        type="button"
        onClick={handleRatingsClick}
        className={`flex flex-col items-center justify-center gap-1 py-1 px-3 rounded-2xl transition-all cursor-pointer ${
          activeTab === 'ratings'
            ? 'text-gold'
            : 'text-card hover:text-heading'
        }`}
      >
        <Star className={`w-5 h-5 ${activeTab === 'ratings' ? 'stroke-[2.5] fill-gold' : 'stroke-[1.75]'}`} />
        <span className="text-[11px] font-semibold tracking-tight">Ratings</span>
      </button>
    </nav>
  );
};