"use client";
import { trpc } from "@/lib/trpc/client";
import { Heart } from "lucide-react";

export default function WishlistButton({ id }: { id: string }) {
  const utils = trpc.useUtils();
  const { data: isWishlisted } = trpc.wishlist.is.useQuery({ id });
  const refresh = () => Promise.all([utils.wishlist.is.invalidate({ id }), utils.wishlist.all.invalidate()]);
  const addMutation = trpc.wishlist.add.useMutation({ onSuccess: refresh });
  const removeMutation = trpc.wishlist.remove.useMutation({ onSuccess: refresh });
  const busy = addMutation.isPending || removeMutation.isPending;

  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={!!isWishlisted}
      aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
      onClick={() => (isWishlisted ? removeMutation.mutate({ id }) : addMutation.mutate({ id }))}
      className="p-2 hover:bg-gray-100 rounded-full transition disabled:opacity-60"
    >
      <Heart fill={isWishlisted ? "red" : "none"} color="red" size={24} />
    </button>
  );
}
