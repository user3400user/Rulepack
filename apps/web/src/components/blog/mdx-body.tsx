import type { ReactElement, ReactNode } from 'react';
import { CodeBlockEnhancer } from './copy-code-button';
import { cn } from '@/lib/cn';

interface MdxBodyProps {
  children: ReactNode;
  className?: string;
}

/**
 * The post body wrapper. Ships full server-rendered HTML; the client island
 * `<CodeBlockEnhancer/>` only mounts to attach copy buttons onto `<pre>` blocks.
 *
 * Styles live inline (no @tailwindcss/typography plugin in this repo). We hand-
 * pick typography rules that match the site's dev-tool aesthetic — tight rhythm,
 * mono code, high contrast, minimal decoration.
 */
export function MdxBody({ children, className }: MdxBodyProps): ReactElement {
  return (
    <>
      <div
        id="post-body"
        className={cn(
          'mdx-body',
          // Base prose
          'max-w-none text-[15px] leading-7 text-foreground/90',
          // Paragraphs
          '[&_p]:my-5',
          // Headings
          '[&_h2]:mt-12 [&_h2]:scroll-mt-24 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground',
          '[&_h3]:mt-10 [&_h3]:scroll-mt-24 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:tracking-tight [&_h3]:text-foreground',
          '[&_h4]:mt-8 [&_h4]:scroll-mt-24 [&_h4]:text-lg [&_h4]:font-semibold [&_h4]:text-foreground',
          // Heading anchor
          '[&_.heading-anchor]:ml-2 [&_.heading-anchor]:text-muted-foreground/30 [&_.heading-anchor]:no-underline',
          '[&_.heading-anchor:hover]:text-foreground/60 [&_h2:hover_.heading-anchor]:text-foreground/40 [&_h3:hover_.heading-anchor]:text-foreground/40',
          // Links
          '[&_a]:text-foreground [&_a]:underline [&_a]:decoration-foreground/30 [&_a]:underline-offset-[3px] [&_a:hover]:decoration-foreground',
          // Lists
          '[&_ul]:my-5 [&_ul]:ml-6 [&_ul]:list-disc [&_ul]:space-y-1.5',
          '[&_ol]:my-5 [&_ol]:ml-6 [&_ol]:list-decimal [&_ol]:space-y-1.5',
          '[&_li]:leading-7 [&_li]:marker:text-muted-foreground',
          '[&_li_p]:my-1',
          // Blockquotes
          '[&_blockquote]:my-6 [&_blockquote]:border-l-2 [&_blockquote]:border-foreground/30 [&_blockquote]:bg-muted/30 [&_blockquote]:px-5 [&_blockquote]:py-4 [&_blockquote]:text-muted-foreground',
          '[&_blockquote_p]:my-0',
          // Inline code
          '[&_:not(pre)>code]:rounded [&_:not(pre)>code]:border [&_:not(pre)>code]:border-border/50 [&_:not(pre)>code]:bg-muted/50 [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[13px] [&_:not(pre)>code]:text-foreground',
          // Pre / figure wrappers from rehype-pretty-code
          '[&_figure]:my-6 [&_figure]:overflow-hidden [&_figure]:rounded-xl [&_figure]:border [&_figure]:border-border [&_figure]:bg-[#0d1117]',
          '[&_figure[data-rehype-pretty-code-figure]]:-mx-4 sm:[&_figure[data-rehype-pretty-code-figure]]:mx-0',
          '[&_figure_figcaption]:border-b [&_figure_figcaption]:border-border [&_figure_figcaption]:bg-muted/60 [&_figure_figcaption]:px-4 [&_figure_figcaption]:py-2 [&_figure_figcaption]:font-mono [&_figure_figcaption]:text-[11px] [&_figure_figcaption]:uppercase [&_figure_figcaption]:tracking-wider [&_figure_figcaption]:text-muted-foreground',
          '[&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:p-4 [&_pre]:text-[13px] [&_pre]:leading-relaxed [&_pre]:font-mono',
          '[&_pre>code]:grid [&_pre>code]:bg-transparent [&_pre>code]:p-0',
          '[&_pre_[data-line]]:border-l-2 [&_pre_[data-line]]:border-transparent [&_pre_[data-line]]:px-4',
          '[&_pre_.line--highlighted]:border-foreground/40 [&_pre_.line--highlighted]:bg-foreground/5',
          // Tables (from remark-gfm)
          '[&_table]:my-6 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm',
          '[&_th]:border [&_th]:border-border [&_th]:bg-muted/50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold',
          '[&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-2',
          // Horizontal rule
          '[&_hr]:my-10 [&_hr]:border-border',
          // Images
          '[&_img]:rounded-lg [&_img]:border [&_img]:border-border',
          // Strong / emphasis
          '[&_strong]:font-semibold [&_strong]:text-foreground',
          className,
        )}
      >
        {children}
      </div>
      <CodeBlockEnhancer scope="#post-body" />
    </>
  );
}
