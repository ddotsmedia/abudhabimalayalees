"use client";
import { trpc } from "@/lib/trpc/client";
import Link from "next/link";

export default function WishlistPage() {
  const { data: wishlists } = trpc.wishlist.all.useQuery();

  return (
    <div className="container mx-auto py-12">
      <h1 className="text-4xl font-bold mb-8">My Wishlist</h1>
      
      {!wishlists || wishlists.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 mb-4">Your wishlist is empty</p>
          <Link href="/directory" className="text-blue-600 hover:underline">
            Browse businesses
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {wishlists.map((item) => (
            <div 
              key={item.id} 
              className="border rounded-lg p-6 hover:shadow-lg transition"
            >
              <h2 className="text-xl font-semibold mb-2">
                {item.business?.name || "Unknown Business"}
              </h2>
              <p className="text-gray-600 text-sm mb-4">
                {item.business?.description || "No description"}
              </p>
              <Link 
                href={'/business-directory/' + item.businessId}
                className="text-blue-600 hover:underline"
              >
                View Details
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
