import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { RestaurantFooter } from '../components/layout/RestaurantFooter';

export const NotFoundPage = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#322c29]">
      <Header solid />
      <div className="flex-1 bg-pattern pt-20 sm:pt-24 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center p-6">
        <h1 className="font-serif text-6xl font-bold text-gold mb-2">404</h1>
        <h2 className="font-serif text-2xl font-bold text-heading mb-4">Page Not Found</h2>
        <p className="text-sm text-body max-w-sm mb-6">
          The page you are looking for does not exist. Tap below to return to our restaurant menu.
        </p>
        <Link
          to="/"
          className="px-6 py-3 rounded-full bg-gold-gradient text-white text-xs font-bold uppercase tracking-wider flex items-center gap-2 hover:bg-gold-gradient-hover transition-colors"
        >
          <Home className="w-4 h-4" />
          <span>Return to Menu</span>
        </Link>
      </div>
      <RestaurantFooter />
    </div>
  );
};
