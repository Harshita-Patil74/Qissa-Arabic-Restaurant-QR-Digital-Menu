import React, { useRef, useEffect } from 'react';

export const Story = () => {
  const STORY = [
    {
      label: 'A SIGNATURE',
      title: 'Biryani From the Copper Handi',
      text: 'Our biryani is slow-layered and sealed in a copper handi, so every grain of basmati carries the aroma of whole spices, caramelised onion and tender, marinated chicken. It is the dish that started many a Qissa story.',
      image: '/story-1.png',
      alt: 'Biryani in a copper handi with chicken and roast chicken platter',
    },
    {
      label: 'A COMFORT',
      title: 'Warm Bowls, Slowly Simmered',
      text: 'Begin your evening with a bowl that feels like home. Our soups are simmered until the lentils and vegetables turn soft and golden, finished with fresh herbs and served with warm bread.',
      image: '/story-2.png',
      alt: 'Bowl of lentil and vegetable soup with bread',
    },
    {
      label: 'A TRADITION',
      title: 'Charcoal Grills, Fresh Off the Fire',
      text: 'Juicy skewers, smoky tikka and tender chicken, grilled over charcoal and laid on soft flatbread with spiced rice, fresh salad and roasted tomatoes. Made to be shared across the table.',
      image: '/story-3.png',
      alt: 'Charcoal-grilled chicken and tikka platter with flatbread and rice',
    },
    {
      label: 'A CELEBRATION',
      title: 'Sweet Endings Worth Remembering',
      text: 'Every feast deserves a gentle finale. Golden kunafa, pistachio-dusted sweets and a cup of strong coffee bring a perfect balance of richness and nostalgia.',
      image: '/story-4.png',
      alt: 'Kunafa and Arabic sweets with coffee',
    },
    {
      label: 'A REFRESHMENT',
      title: 'A Glass for Every Mood',
      text: 'Complete your meal with fresh fruit coolers, fizzy mocktails and chilled drinks, made to refresh the palate between every course.',
      image: '/story-5.png',
      alt: 'Jug and cocktail glass of fresh fruit drinks',
    },
  ];

  const sectionRef = useRef(null);
  const rowRefs = useRef([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      rowRefs.current.forEach((ref) => ref && (ref.style.opacity = '1', ref.style.transform = 'translateY(0)'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -100px 0px', threshold: 0.1 }
    );
    rowRefs.current.forEach((ref) => {
      if (ref) {
        ref.style.opacity = '0';
        ref.style.transform = 'translateY(30px)';
        ref.style.transition = 'opacity 0.8s ease-out, transform 0.8s ease-out';
        observer.observe(ref);
      }
    });
    return () => observer.disconnect();
  }, []);

  const handleImageError = (e) => {
    e.target.style.display = 'none';
    e.target.nextElementSibling && (e.target.nextElementSibling.style.display = 'flex');
  };

  return (
    <section
      ref={sectionRef}
      id="story"
      className="bg-pattern py-[6rem] px-[5vw]"
      style={{ scrollMarginTop: '100px' }}
      aria-labelledby="story-heading"
    >
      <div className="max-w-[1100px] mx-auto">
        <div className="text-center mb-[6rem]">
          <p className="font-[Raleway] font-medium uppercase tracking-[0.3em] text-[var(--gold)] mb-3">
            WHY CHOOSE US
          </p>
          <h2
            id="story-heading"
            className="font-[Playfair_Display] font-bold text-[var(--text-heading)]"
            style={{ fontSize: 'clamp(2rem, 4vw, 3.2rem)', lineHeight: 1.2 }}
          >
            The Qissa Arabic Story
          </h2>
        </div>

        <div className="space-y-[7rem]">
          {STORY.map((item, index) => {
            const isEven = index % 2 === 1;
            const textOrder = isEven ? 'order-2 md:order-2' : 'order-2 md:order-1';
            const imageOrder = isEven ? 'order-1 md:order-1' : 'order-1 md:order-2';
            return (
              <div
                key={item.title}
                ref={(el) => (rowRefs.current[index] = el)}
                className="grid grid-cols-1 md:grid-cols-2 gap-[4rem] items-center"
                style={{ alignItems: 'center' }}
              >
                <div className={textOrder}>
                  <p className="font-[Raleway] font-medium uppercase tracking-[0.3em] text-[var(--gold)] mb-2">
                    {item.label}
                  </p>
                  <h3 className="font-[Playfair_Display] font-bold text-[var(--text-heading)] mb-4"
                    style={{ fontSize: 'clamp(1.6rem, 2.6vw, 2.3rem)', lineHeight: 1.2 }}
                  >
                    {item.title}
                  </h3>
                  <p className="font-[Raleway] font-normal text-[var(--text-body)]"
                    style={{ fontSize: 'clamp(1rem, 1.4vw, 1.2rem)', lineHeight: 1.75, maxWidth: '34em' }}
                  >
                    {item.text}
                  </p>
                </div>
                <div className={`${imageOrder} justify-center flex`}>
                  <div
                    className="story-wrap relative w-full max-w-[480px] aspect-square mx-auto"
                    style={{
                      borderRadius: '50%',
                      overflow: 'hidden',
                      boxShadow: '0 0 80px rgba(217,157,38,.28), 0 20px 60px rgba(0,0,0,.5)',
                    }}
                  >
                    <img
                      className="story-img"
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      onError={handleImageError}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        borderRadius: '50%',
                        display: 'block',
                        transformOrigin: '50% 50%',
                        willChange: 'transform',
                        backfaceVisibility: 'hidden',
                      }}
                    />
                    <div
                      className="absolute inset-0 flex items-center justify-center bg-[var(--bg)]"
                      style={{ display: 'none', borderRadius: '50%' }}
                    >
                      <svg
                        width="64"
                        height="64"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="var(--gold)"
                        strokeWidth="1.5"
                        style={{ opacity: 0.4 }}
                      >
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 8v4M12 16h.01" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};