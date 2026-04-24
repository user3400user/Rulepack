'use client';

import { useEffect } from 'react';

/**
 * Progressive-enhancement: attach a "Copy" button to every `<pre>` inside the
 * post body once mounted. Rendering on the server stays clean — no React islands
 * per code block, no hydration cost for non-interactive code.
 *
 * Approach:
 *  - On mount, find all `<pre>` in the scope
 *  - For each, inject a <button> positioned top-right with absolute positioning
 *  - On click: read text from child `<code>`, write to clipboard, toast "Copied!"
 */
export function CodeBlockEnhancer({ scope }: { scope: string }) {
  useEffect(() => {
    const root = document.querySelector(scope);
    if (!root) return;

    const preEls = Array.from(root.querySelectorAll('pre')).filter(
      (pre) => !pre.dataset['copyBound'],
    );
    const cleanups: Array<() => void> = [];

    for (const pre of preEls) {
      pre.dataset['copyBound'] = 'true';
      pre.classList.add('relative', 'group');

      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Copy code to clipboard');
      button.className = COPY_BUTTON_CLASSES;
      button.innerHTML = COPY_ICON;

      const handleClick = async () => {
        const code = pre.querySelector<HTMLElement>('code');
        const text = (code?.innerText ?? pre.innerText).trim();
        if (!text) return;

        try {
          await navigator.clipboard.writeText(text);
          button.innerHTML = CHECK_ICON + '<span class="ml-1 text-xs font-mono">Copied</span>';
          button.classList.add('!text-green-400');
          window.setTimeout(() => {
            button.innerHTML = COPY_ICON;
            button.classList.remove('!text-green-400');
          }, 1800);
        } catch {
          button.innerHTML = COPY_ICON + '<span class="ml-1 text-xs font-mono">Failed</span>';
          window.setTimeout(() => {
            button.innerHTML = COPY_ICON;
          }, 1800);
        }
      };

      button.addEventListener('click', handleClick);
      pre.appendChild(button);

      const preEl = pre;
      cleanups.push(() => {
        button.removeEventListener('click', handleClick);
        button.remove();
        preEl.removeAttribute('data-copy-bound');
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [scope]);

  return null;
}

const COPY_BUTTON_CLASSES = [
  'absolute',
  'right-2',
  'top-2',
  'inline-flex',
  'items-center',
  'justify-center',
  'rounded-md',
  'border',
  'border-border/40',
  'bg-background/80',
  'p-1.5',
  'text-muted-foreground',
  'opacity-0',
  'backdrop-blur',
  'transition',
  'hover:border-border',
  'hover:text-foreground',
  'focus-visible:opacity-100',
  'focus-visible:outline-none',
  'focus-visible:ring-2',
  'focus-visible:ring-foreground/30',
  'group-hover:opacity-100',
].join(' ');

const COPY_ICON = `
<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
</svg>`.trim();

const CHECK_ICON = `
<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <polyline points="20 6 9 17 4 12"/>
</svg>`.trim();
