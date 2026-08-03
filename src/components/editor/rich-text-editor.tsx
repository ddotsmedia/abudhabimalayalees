'use client';

import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { CharacterCount } from '@tiptap/extension-character-count';
import { Placeholder } from '@tiptap/extension-placeholder';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils';
import { EditorToolbar } from '@/components/editor/editor-toolbar';
import { EditorAiMenu } from '@/components/editor/editor-ai-menu';

// PWA & Rich Text Phase 3 — one shared editor for all 4 integration
// points (business description, review text, job description, bio).
// StarterKit v3 already bundles bold/italic/underline/strike/headings/
// lists/code/codeBlock/blockquote/horizontalRule/link/undo-redo (see
// its own type defs), so the only extra extension actually needed is
// Image — no separate `@tiptap/extension-link` instance (that would
// register the `link` mark twice and throw); `link` is configured
// through StarterKit's own `link` option instead. `Table`/`TaskList`/
// `Mention`/`Emoji` are deliberately not included — the brief's own
// "optional but recommended" list, and none of the 4 real integration
// points need them (see BLOCKERS.md).
//
// Every stored value is sanitized SERVER-SIDE before it's ever
// persisted (src/lib/sanitize-html.ts, called from each mutation this
// wires into) — this component's own tag/attribute set stays a subset
// of that allowlist by construction (it can only ever produce tags its
// own registered extensions know how to emit), but the server never
// trusts that alone.
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  maxLength?: number;
  className?: string;
  ariaLabel?: string;
};

export function RichTextEditor({ value, onChange, placeholder, maxLength, className, ariaLabel }: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadImage = trpc.richText.uploadImage.useMutation();

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
        },
      }),
      Image.configure({ HTMLAttributes: { class: 'rounded-md max-w-full' } }),
      Placeholder.configure({ placeholder: placeholder ?? 'Write something…' }),
      ...(maxLength ? [CharacterCount.configure({ limit: maxLength })] : []),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none dark:prose-invert focus:outline-none min-h-24 px-3 py-2',
        'aria-label': ariaLabel ?? 'Rich text editor',
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Keeps the editor in sync when `value` changes from OUTSIDE the
  // editor itself (e.g. an AI-generated suggestion being applied, or a
  // parent form resetting after save) — comparing against the editor's
  // own current HTML avoids a cursor-resetting `setContent` call on
  // every keystroke (onUpdate above already fired the very change that
  // would otherwise loop back here).
  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, editor]);

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editor) return;
    if (file.size > MAX_IMAGE_BYTES) {
      window.alert('Image must be 2MB or smaller.');
      return;
    }
    const contentType = file.type;
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(contentType)) {
      window.alert('Use a JPEG, PNG, GIF, or WebP image.');
      return;
    }
    const dataBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    try {
      const { url } = await uploadImage.mutateAsync({ filename: file.name, contentType: contentType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp', dataBase64 });
      editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } catch {
      window.alert('Image upload failed. Try again.');
    }
  };

  const charCount = editor?.storage.characterCount?.characters?.() ?? 0;

  return (
    <div className={cn('overflow-hidden rounded-lg border border-input bg-transparent', className)}>
      {editor && (
        <EditorToolbar
          editor={editor}
          onInsertImage={() => fileInputRef.current?.click()}
          trailing={<EditorAiMenu editor={editor} />}
        />
      )}
      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={handleFileSelected} />
      <EditorContent editor={editor} />
      {maxLength && (
        <div className="border-t border-input px-3 py-1 text-right text-xs text-text-secondary">
          {charCount}/{maxLength}
        </div>
      )}
    </div>
  );
}
