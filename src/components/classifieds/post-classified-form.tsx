'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CLASSIFIED_CATEGORY_LABELS, CLASSIFIED_CATEGORY_VALUES, CLASSIFIED_CONDITION_LABELS } from '@/components/classifieds/classified-constants';
import { CLASSIFIED_CONDITION_VALUES, UAE_AREA_VALUES } from '@/server/db/schema/enums';

const MAX_PHOTOS = 4;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1] ?? '');
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type PendingPhoto = { file: File; previewUrl: string; dataBase64: string };

export function PostClassifiedForm() {
  const router = useRouter();
  const createClassified = trpc.classifieds.create.useMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<(typeof CLASSIFIED_CATEGORY_VALUES)[number]>('for-sale');
  const [condition, setCondition] = useState<(typeof CLASSIFIED_CONDITION_VALUES)[number]>('used');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [uaeArea, setUaeArea] = useState<(typeof UAE_AREA_VALUES)[number] | ''>('');
  const [contactPhone, setContactPhone] = useState('');
  const [photos, setPhotos] = useState<PendingPhoto[]>([]);

  const onAddPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFormError(null);

    const remaining = MAX_PHOTOS - photos.length;
    const toAdd = Array.from(files).slice(0, remaining);

    for (const file of toAdd) {
      if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) {
        setFormError('Only JPEG, PNG, GIF, or WebP images are supported.');
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setFormError('Each photo must be 2MB or smaller.');
        continue;
      }
      const dataBase64 = await fileToBase64(file);
      setPhotos((prev) => [...prev, { file, previewUrl: URL.createObjectURL(file), dataBase64 }]);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 2) {
      setFormError('Add a title.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Description must be at least 10 characters.');
      return;
    }
    if (!uaeArea) {
      setFormError('Choose an area.');
      return;
    }
    if (contactPhone.trim().length < 6) {
      setFormError('Add a contact phone number.');
      return;
    }

    try {
      const result = await createClassified.mutateAsync({
        title: title.trim(),
        category,
        condition,
        price: price ? Number(price) : undefined,
        description: description.trim(),
        uaeArea,
        contactPhone: contactPhone.trim(),
        photos: photos.map((p) => ({
          filename: p.file.name,
          contentType: p.file.type as (typeof ACCEPTED_TYPES)[number],
          dataBase64: p.dataBase64,
        })),
      });
      router.push(`/classifieds/${result.id}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not post the listing. Check your inputs.');
    }
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Title</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label>Category</Label>
          <Select value={category} onValueChange={(v) => v && setCategory(v as typeof category)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CLASSIFIED_CATEGORY_VALUES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CLASSIFIED_CATEGORY_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Condition</Label>
          <Select value={condition} onValueChange={(v) => v && setCondition(v as typeof condition)}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CLASSIFIED_CONDITION_VALUES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CLASSIFIED_CONDITION_LABELS[c]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="price">Price (AED, optional)</Label>
          <Input id="price" type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Leave blank if not applicable" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Area</Label>
          <Select value={uaeArea} onValueChange={(v) => v && setUaeArea(v as typeof uaeArea)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose an area" />
            </SelectTrigger>
            <SelectContent>
              {UAE_AREA_VALUES.map((a) => (
                <SelectItem key={a} value={a}>
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="contactPhone">Contact phone / WhatsApp</Label>
          <Input id="contactPhone" type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} required />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={6} required />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="photos">Photos (up to {MAX_PHOTOS}, JPEG/PNG/GIF/WebP, 2MB each)</Label>
        {photos.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {photos.map((p, i) => (
              <div key={p.previewUrl} className="relative size-20 overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview before upload */}
                <img src={p.previewUrl} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(i)}
                  className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-background/80 text-foreground"
                  aria-label="Remove photo"
                >
                  <X className="size-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        {photos.length < MAX_PHOTOS && (
          <Input
            id="photos"
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            multiple
            onChange={(e) => onAddPhotos(e.target.files)}
          />
        )}
      </div>

      {formError && <p className="text-sm text-error">{formError}</p>}

      <Button type="submit" disabled={createClassified.isPending} className="w-full bg-gold text-foreground hover:bg-gold/85 sm:w-auto sm:self-start">
        {createClassified.isPending ? 'Posting...' : 'Post listing'}
      </Button>
    </form>
  );
}
