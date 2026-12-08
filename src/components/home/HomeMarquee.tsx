import { useMemo } from 'react';

import './home-marquee.css';

interface HomeMarqueeProps {
  marqueeTexts: string[];
}

const hasVisibleText = (html: string): boolean => {
  const plainText = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return plainText.length > 0;
};

const HomeMarquee = ({ marqueeTexts }: HomeMarqueeProps) => {
  const visibleTexts = useMemo(
    () => marqueeTexts.map((item) => item.trim()).filter((item) => hasVisibleText(item)),
    [marqueeTexts]
  );

  if (visibleTexts.length === 0) {
    return null;
  }

  return (
    <section className="w-full">
      <div className="home-marquee border-primary/30 bg-primary text-primary-foreground rounded-md border">
        <div className="home-marquee__track" aria-label="Homepage marquee announcements">
          {visibleTexts.map((text, index) => (
            <div key={`home-marquee-a-${index}`} className="home-marquee__item">
              <span dangerouslySetInnerHTML={{ __html: text }} />
            </div>
          ))}
          {visibleTexts.map((text, index) => (
            <div key={`home-marquee-b-${index}`} className="home-marquee__item">
              <span dangerouslySetInnerHTML={{ __html: text }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HomeMarquee;
