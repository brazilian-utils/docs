'use client';
// Fixes to Fumadocs' markup that axe (WCAG 2.1 AA and best practices) asks for, applied as the
// page renders and as tabs and accordions open:
//  - scrolling code blocks: each is a region with its own name ("Code (tsx), Validate");
//  - a scrolling table or box with nothing focusable inside becomes reachable by keyboard, as a
//    region named after what it holds.
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

export function A11yFixes({ code, scroll }: { code: string; scroll: string }) {
  const pathname = usePathname();
  useEffect(() => {
    let frame = 0;
    const fix = () => {
      frame = 0;
      // "Code (tsx), Validate" : the file title or language, then the section it sits in.
      const used = new Map<string, number>();
      const headings = [...document.querySelectorAll('#nd-page :is(h2, h3)')];
      document.querySelectorAll('figure.shiki > .fd-scroll-container').forEach((el) => {
        const figure = el.closest('figure');
        const title = figure?.querySelector('figcaption')?.textContent?.trim();
        const lang = figure?.querySelector('pre > code')?.getAttribute('data-language') ?? figure?.className.match(/language-(\w+)/)?.[1];
        const section = headings.filter((h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).pop()?.textContent?.trim();
        let name = [title || (lang ? `${code} (${lang})` : code), section].filter(Boolean).join(', ');
        const n = (used.get(name) ?? 0) + 1;
        used.set(name, n);
        if (n > 1) name += ` (${n})`;
        if (el.getAttribute('aria-label') !== name) el.setAttribute('aria-label', name);
        el.setAttribute('role', 'region');
      });
      document.querySelectorAll<HTMLElement>('#nd-page .overflow-x-auto, #nd-page .overflow-auto, #nd-page figure, main .overflow-x-auto').forEach((el) => {
        if (el.hasAttribute('tabindex') || el.scrollWidth <= el.clientWidth + 1 || el.querySelector('a, button, input, [tabindex]')) return;
        // Named after what it holds (the open box's title, else the section), unique on the page.
        const summary = el.closest('details')?.querySelector('summary')?.textContent?.trim();
        const section = headings.filter((h) => h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).pop()?.textContent?.trim();
        let name = [scroll, summary ?? section].filter(Boolean).join(', ');
        const n = (used.get(name) ?? 0) + 1;
        used.set(name, n);
        if (n > 1) name += ` (${n})`;
        el.tabIndex = 0;
        el.setAttribute('role', 'region');
        el.setAttribute('aria-label', name);
      });
    };
    const schedule = () => (frame ||= requestAnimationFrame(fix));
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [pathname, code, scroll]);
  return null;
}
