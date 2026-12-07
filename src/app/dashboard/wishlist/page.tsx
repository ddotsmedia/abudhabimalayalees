"use client";
import { trpc } from "@/lib/trpc/client";
import Link from "next/link";

export default function WishlistPage() {
  const utils = trpc.useUtils();
  const { data: wishlists, isLoading } = trpc.wishlist.all.useQuery();
  const remove = trpc.wishlist.remove.useMutation({ onSuccess: () => utils.wishlist.all.invalidate() });

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-8">My Wishlist</h1>

      {isLoading ? (
        <p role="status" className="text-gray-500">Loading…</p>
      ) : !wishlists || wishlists.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">Your wishlist is empty</p>
          <Link href="/business-directory" className="text-blue-600 hover:underline">
            Browse businesses
          </Link>
        </div>
      ) : (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {wishlists.map((item) => (
            <li key={item.id} className="border rounded-lg p-6 hover:shadow-lg transition">
              <h2 className="text-xl font-semibold mb-2">{item.name}</h2>
              <p className="text-gray-600 text-sm mb-4">{item.description || "No description"}</p>
              <div className="flex items-center gap-4">
                <Link href={"/business-directory/" + item.businessId} className="text-blue-600 hover:underline">
                  View Details
                </Link>
                <button
                  type="button"
                  onClick={() => remove.mutate({ id: item.businessId })}
                  disabled={remove.isPending}
                  className="min-h-11 text-sm text-red-600 hover:underline disabled:opacity-60"
                  aria-label={`Remove ${item.name} from wishlist`}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
