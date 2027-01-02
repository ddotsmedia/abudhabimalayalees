'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Camera, Trash2 } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { VirtualTourViewer } from '@/components/business-directory/virtual-tour-viewer';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

type MyBusiness = { id: string; name: string };

// FEATURE: 360° Virtual Tours — same "loop over the owner's own
// businesses, one management card each" shape as
// BusinessVideoManager, but full upload+manage (unlike that component,
// which deliberately keeps upload on /business-register — there's no
// equivalent "tour" step in that wizard, so this page owns the whole
// flow for tours).
export function BusinessTourManager() {
  const utils = trpc.useUtils();
  const { data: myBusinesses, isLoading } = trpc.businesses.getMyBusinesses.useQuery();

  if (isLoading) return <Skeleton className="h-48 rounded-lg" />;

  const list = (myBusinesses as MyBusiness[] | undefined) ?? [];

  if (list.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card p-8 text-center shadow-sm">
        <Camera className="size-8 text-text-secondary" strokeWidth={1.5} />
        <p className="text-text-secondary">You don&apos;t have any registered businesses yet.</p>
        <Button render={<Link href="/business-register" />} className="bg-gold text-gold-foreground hover:bg-gold/85">
          Register a business
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {list.map((business) => (
        <TourCard key={business.id} business={business} utils={utils} />
      ))}
    </div>
  );
}

function TourCard({ business, utils }: { business: MyBusiness; utils: ReturnType<typeof trpc.useUtils> }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: scenes, isLoading } = trpc.businessTours.getScenes.useQuery({ businessId: business.id });

  const addScene = trpc.businessTours.addScene.useMutation({
    onSuccess: () => utils.businessTours.getScenes.invalidate({ businessId: business.id }),
  });
  const deleteScene = trpc.businessTours.deleteScene.useMutation({
    onSuccess: () => utils.businessTours.getScenes.invalidate({ businessId: business.id }),
  });

  const handleUpload = async (file: File) => {
    setError(null);
    if (!ACCEPTED_TYPES.includes(file.type as (typeof ACCEPTED_TYPES)[number])) {
      setError('Use a JPEG, PNG, or WebP panorama photo.');
      return;
    }
    setUploading(true);
    try {
      const dataBase64 = await fileToBase64(file);
      await addScene.mutateAsync({ businessId: business.id, image: { contentType: file.type as (typeof ACCEPTED_TYPES)[number], dataBase64 } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-lg font-semibold text-foreground">{business.name}</h2>

      {isLoading ? (
        <Skeleton className="h-48 rounded-lg" />
      ) : scenes && scenes.length > 0 ? (
        <>
          <VirtualTourViewer scenes={scenes} />
          <div className="flex flex-wrap gap-2">
            {scenes.map((scene) => (
              <div key={scene.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-sm">
                <span className="max-w-32 truncate text-foreground">{scene.title || 'Untitled scene'}</span>
                <button
                  type="button"
                  onClick={() => deleteScene.mutate({ businessId: business.id, sceneId: scene.id })}
                  disabled={deleteScene.isPending}
                  className="text-text-secondary hover:text-error"
                  aria-label="Delete scene"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="text-text-secondary">No panorama photos yet — upload a 360° photo to build a virtual tour.</p>
      )}

      <div>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          data-max-side="4096"
          id={`tour-upload-${business.id}`}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleUpload(file);
            e.target.value = '';
          }}
        />
        <label htmlFor={`tour-upload-${business.id}`}>
          <Button render={<span />} disabled={uploading} className="cursor-pointer bg-gold text-gold-foreground hover:bg-gold/85">
            <Camera className="size-4" />
            {uploading ? 'Uploading...' : 'Add panorama photo'}
          </Button>
        </label>
        {error && <p className="mt-2 text-sm text-error">{error}</p>}
      </div>
    </div>
  );
}
