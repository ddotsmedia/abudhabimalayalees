'use client';

import { useState } from 'react';
import type { Editor } from '@tiptap/react';
import { Sparkles, Loader2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { trpc } from '@/lib/trpc/client';

// PWA & Rich Text Phase 3 — the editor's own "AI" toolbar affordance,
// wired to richText.assistContinue/assistGrammar/assistTone (all
// degrade to `{ text: null }` when ANTHROPIC_API_KEY is unset — see
// src/lib/ai/rich-text-assist.ts). Grammar-fix and tone-adjust operate
// on the editor's PLAIN text (`editor.getText()`) and replace the
// whole document with a plain-paragraph reconstruction of the
// corrected text — a deliberate, disclosed simplification: Haiku
// returns plain prose, not HTML, so any inline formatting (bold,
// links, images) the user had is not preserved across a grammar/tone
// pass. "Continue" is non-destructive by contrast — it only inserts
// new text at the cursor, never touches existing content.
function htmlFromPlainText(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((para) => `<p>${para.replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function EditorAiMenu({ editor }: { editor: Editor }) {
  const [pending, setPending] = useState<string | null>(null);
  const assistContinue = trpc.richText.assistContinue.useMutation();
  const assistGrammar = trpc.richText.assistGrammar.useMutation();
  const assistTone = trpc.richText.assistTone.useMutation();

  const run = async (label: string, action: () => Promise<string | null>) => {
    setPending(label);
    try {
      const result = await action();
      if (result === null) {
        window.alert('AI assistance isn’t available on this deployment.');
      }
      return result;
    } finally {
      setPending(null);
    }
  };

  const handleContinue = async () => {
    const text = editor.getText();
    const result = await run('continue', () => assistContinue.mutateAsync({ text }).then((r) => r.text));
    if (result) editor.chain().focus().insertContent(` ${result}`).run();
  };

  const handleGrammar = async () => {
    const text = editor.getText();
    if (!text.trim()) return;
    const result = await run('grammar', () => assistGrammar.mutateAsync({ text }).then((r) => r.text));
    if (result) editor.chain().focus().setContent(htmlFromPlainText(result)).run();
  };

  const handleTone = async (tone: 'professional' | 'friendly' | 'concise') => {
    const text = editor.getText();
    if (!text.trim()) return;
    const result = await run(`tone-${tone}`, () => assistTone.mutateAsync({ text, tone }).then((r) => r.text));
    if (result) editor.chain().focus().setContent(htmlFromPlainText(result)).run();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="AI writing assistance"
        className="flex size-7 items-center justify-center rounded-lg text-foreground/70 outline-none transition-colors hover:bg-muted hover:text-foreground"
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>AI writing assistance</DropdownMenuLabel>
        <DropdownMenuItem onClick={handleContinue}>Continue writing</DropdownMenuItem>
        <DropdownMenuItem onClick={handleGrammar}>Fix grammar &amp; spelling</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => handleTone('professional')}>Make more professional</DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleTone('friendly')}>Make more friendly</DropdownMenuItem>
        <DropdownMenuItem onClick={() => handleTone('concise')}>Make more concise</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
