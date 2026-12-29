import { useEffect, useState } from "react";

const width = (element: Element) => element.getBoundingClientRect().width;
const gap = (element: Element) => parseFloat(getComputedStyle(element).columnGap) || 0;

/** Width of what is inside, ignoring any spare space the element was stretched to. */
function contentWidth(element: Element) {
  const shown = [...element.children].map(width).filter((each) => each > 0);
  return shown.reduce((total, each) => total + each, 0) + gap(element) * Math.max(shown.length - 1, 0);
}

/**
 * Says whether a top bar's logo, tabs and account are too wide for one row, so
 * the tabs need a row of their own. Measured rather than set by a breakpoint,
 * because text size and language change how wide the tabs are.
 */
export function useStackedTopbar() {
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const [stacked, setStacked] = useState(false);

  useEffect(() => {
    const nav = bar?.querySelector(".topbar-nav");
    if (!bar || !nav || typeof ResizeObserver === "undefined") return;
    const ends = [...bar.children].filter((child) => child !== nav);
    const measure = () => {
      const style = getComputedStyle(bar);
      // On wide screens the bar is padded to line up with the page. A row may run
      // into the right-hand padding, so only the page gutter is kept clear there.
      const needed =
        parseFloat(style.paddingLeft) + (parseFloat(style.getPropertyValue("--page-gutter")) || 0) +
        [...ends, nav].reduce((total, part) => total + contentWidth(part), 0) +
        gap(bar) * ends.length;
      setStacked(needed > bar.clientWidth);
    };
    // Each part is watched too: a font or language change resizes them, not the bar.
    // Border box, because past the page width only the bar padding grows.
    const observer = new ResizeObserver(measure);
    [bar, ...ends, nav].flatMap((part) => [part, ...part.children]).forEach((element) => observer.observe(element, { box: "border-box" }));
    return () => observer.disconnect();
  }, [bar]);

  return { ref: setBar, stacked };
}
