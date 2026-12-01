import React from 'react';

const ANNOUNCEMENTS = [
  "Welcome to Qissa – Where Every Dish Tells a Delicious Story",
  "A Taste of Arabia Awaits You – Explore Our Menu Today!",
  "Experience the Authentic Taste of Arabia – Explore Our Signature Arabic Dishes at Qissa Arabic Restaurant!",
];

export const MarqueeStrip = () => {
  const items = ANNOUNCEMENTS.map((msg) => (
    <div key={msg} className="qs-marquee-item flex items-center gap-2 whitespace-nowrap">
      <span className="shrink-0 text-[18px]">✨</span>
      <span className="text-[11px] sm:text-xs md:text-sm font-semibold">{msg}</span>
    </div>
  ));

  return (
    <div className="qs-marquee" role="marquee" aria-label="Announcements">
      <div className="qs-marquee__track">
        <div className="qs-marquee__group">{items}</div>
        <div className="qs-marquee__group" aria-hidden="true">{items}</div>
      </div>
    </div>
  );
};
