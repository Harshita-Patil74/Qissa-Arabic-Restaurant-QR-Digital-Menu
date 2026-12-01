import { useRef, useState, useCallback, useEffect } from 'react';

/**
 * Hook that provides scroll state and handlers for a horizontal carousel.
 * Returns a ref, edge flags (isAtStart / isAtEnd), scroll functions, and a
 * checkScroll function to be called on scroll/resize.
 */
export function useCarouselScroll() {
  const carouselRef = useRef(null);
  const [isAtStart, setIsAtStart] = useState(true);
  const [isAtEnd, setIsAtEnd] = useState(true);

  const checkScroll = useCallback(() => {
    if (!carouselRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
    setIsAtStart(scrollLeft <= 4);
    setIsAtEnd(scrollLeft + clientWidth >= scrollWidth - 4);
  }, []);

  const scrollByCard = useCallback((direction) => {
    if (!carouselRef.current) return;
    const card = carouselRef.current.querySelector('[data-card]');
    const cardWidth = card
      ? card.getBoundingClientRect().width + 20
      : 320;
    carouselRef.current.scrollBy({
      left: direction === 'prev' ? -cardWidth : cardWidth,
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    checkScroll();
    const ro = new ResizeObserver(checkScroll);
    if (carouselRef.current) ro.observe(carouselRef.current);
    return () => ro.disconnect();
  }, [checkScroll]);

  return {
    carouselRef,
    isAtStart,
    isAtEnd,
    scrollPrev: () => scrollByCard('prev'),
    scrollNext: () => scrollByCard('next'),
    checkScroll,
  };
}
