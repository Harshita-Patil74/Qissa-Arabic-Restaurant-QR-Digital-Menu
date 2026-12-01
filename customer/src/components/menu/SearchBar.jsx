import React from 'react';
import { useMenu } from '../../context/MenuContext';
import { Search, X } from 'lucide-react';

export const SearchBar = () => {
  const { searchQuery, setSearchQuery } = useMenu();

  return (
    <div className="relative mb-6">
      <div className="relative flex items-center">
        <Search className="absolute left-4 w-5 h-5 pointer-events-none" style={{ color: 'var(--gold)' }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Mandi, Shawarma, Hummus, Kebabs..."
            className="w-full pl-12 pr-12 py-3.5 bg-[#171311] focus:border-gold rounded-full text-sm shadow-sm outline-none transition-all focus:ring-2 focus:ring-gold/20 placeholder:text-[var(--text-body)]"
            style={{ color: 'var(--text-heading)' }}
          />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-4 p-1 rounded-full hover:bg-border transition-colors"
            aria-label="Clear search"
            style={{ color: 'var(--text-body)' }}
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};