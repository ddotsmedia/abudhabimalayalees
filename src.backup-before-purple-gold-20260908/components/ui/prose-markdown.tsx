import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';

// Same rendered-markdown styling as /news/[slug] (Registration Phase 3),
// extracted here since Business Directory Phase 1.4's case studies need
// it 3x over (challenge/solution/results), not duplicated inline.
export function ProseMarkdown({ content, className }: { content: string; className?: string }) {
  return (
    <div
      className={cn(
        `text-sm leading-relaxed text-foreground/90
        [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:font-heading [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:text-foreground
        [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-heading [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-foreground
        [&_h3]:mt-3 [&_h3]:mb-2 [&_h3]:font-heading [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-foreground
        [&_p]:mb-3
        [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5
        [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5
        [&_a]:text-gold [&_a]:underline
        [&_blockquote]:border-l-2 [&_blockquote]:border-gold [&_blockquote]:pl-3 [&_blockquote]:text-text-secondary
        [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs`,
        className
      )}
    >
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  );
}
