"use client";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/client";
import { authClient } from "@/lib/auth-client";

// Save-to-wishlist heart. One shared `wishlist.ids` query serves every button on a page (React Query
// dedupes it), so a 12-card grid costs a single request. Signed-out visitors get the same button,
// which sends them to /login and back. The button always occupies a fixed 44px square (overlay or
// inline) so nothing shifts while the session or list loads.
export default function WishlistButton({
  id,
  name,
  variant = "inline",
}: {
  id: string;
  name?: string;
  variant?: "inline" | "overlay";
}) {
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const utils = trpc.useUtils();
  const { data: ids } = trpc.wishlist.ids.useQuery(undefined, { enabled: !!session });
  const refresh = () => Promise.all([utils.wishlist.ids.invalidate(), utils.wishlist.all.invalidate()]);
  const add = trpc.wishlist.add.useMutation({ onSuccess: refresh });
  const remove = trpc.wishlist.remove.useMutation({ onSuccess: refresh });

  const saved = !!ids?.includes(id);
  const busy = add.isPending || remove.isPending;
  const base =
    variant === "overlay"
      ? "absolute top-1 right-1 z-10 bg-card/90 shadow-sm "
      : "shrink-0 ";
  const cls = `${base}flex size-11 items-center justify-center rounded-full transition hover:bg-muted disabled:opacity-60`;
  const target = name ? ` ${name}` : "";

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!session) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    if (saved) remove.mutate({ id });
    else add.mutate({ id });
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy || sessionPending}
      aria-pressed={session ? saved : undefined}
      aria-label={!session ? `Sign in to save${target} to wishlist` : saved ? `Remove${target} from wishlist` : `Save${target} to wishlist`}
      className={cls}
    >
      <Heart className="size-6 text-red-600" fill={saved ? "currentColor" : "none"} aria-hidden="true" />
    </button>
  );
}
