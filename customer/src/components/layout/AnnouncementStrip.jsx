import React, { useEffect, useState, useRef } from 'react';
import { useMenu } from '../../context/MenuContext';
import { Sparkles } from 'lucide-react';

export const AnnouncementStrip = () => {
  const { restaurant } = useMenu();
  const globalEnabled = restaurant?.announcement?.isActive ?? true;
  const list = (restaurant?.announcements || []).filter((a) => a?.isActive).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef(null);

  useEffect(() => { setIndex(0); }, [list.length]);

  useEffect(() => {
    if (list.length <= 1 || paused) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % list.length), 3500);
    return () => clearInterval(timer.current);
  }, [list.length, paused]);

  if (!globalEnabled || list.length === 0) return null;

  return (
    <div
      className="bg-gold-gradient text-white py-2 px-4 text-xs md:text-sm font-medium shadow-sm overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center relative h-6">
        <Sparkles className="w-4 h-4 shrink-0 animate-pulse" />
        <div className="relative w-full overflow-hidden">
          <div
            className="flex transition-transform duration-700 ease-in-out"
            style={{ transform: `translateX(-${index * 100}%)` }}
          >
            {list.map((a, i) => (
              <div key={a._id || i} className="min-w-full flex items-center justify-center">
                <span className="tracking-wide truncate">{a.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};