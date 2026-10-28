import { useState, useEffect } from "react";

// Auto-playing cross-fade background slider.
// Put it inside a `relative` parent; it fills the parent (absolute inset-0).
// Props: images (array of urls), interval (ms), showDots, showArrows
export default function ImageSlider({
  images,
  interval = 5000,
  showDots = true,
  showArrows = false,
  dotsClass = "bottom-8",
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || images.length < 2) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % images.length), interval);
    return () => clearInterval(t);
  }, [paused, images.length, interval]);

  const go = (i) => setIndex((i + images.length) % images.length);

  return (
    <div
      className="absolute inset-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {images.map((src, i) => (
        <div
          key={src}
          className="absolute inset-0 bg-cover bg-center transition-opacity duration-1000"
          style={{ backgroundImage: `url(${src})`, opacity: i === index ? 1 : 0 }}
        />
      ))}

      {showArrows && images.length > 1 && (
        <>
          <button
            onClick={() => go(index - 1)}
            aria-label="Previous image"
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/30 text-white text-2xl hover:bg-black/50 transition-colors"
          >
            ‹
          </button>
          <button
            onClick={() => go(index + 1)}
            aria-label="Next image"
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/30 text-white text-2xl hover:bg-black/50 transition-colors"
          >
            ›
          </button>
        </>
      )}

      {showDots && images.length > 1 && (
        <div className={`absolute left-1/2 -translate-x-1/2 z-20 flex gap-2 ${dotsClass}`}>
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Go to image ${i + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? "w-8 bg-[#c4602a]" : "w-2 bg-white/60 hover:bg-white"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}