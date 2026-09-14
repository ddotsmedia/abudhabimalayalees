"use client";
import { trpc } from "@/lib/trpc/client";
import { Heart } from "lucide-react";

export default function WishlistButton({ id }: { id: string }) {
  const { data: isWishlisted } = trpc.wishlist.is.useQuery({ id });
  const addMutation = trpc.wishlist.add.useMutation();
  const removeMutation = trpc.wishlist.remove.useMutation();
  
  return (
    <button 
      onClick={() => 
        isWishlisted 
          ? removeMutation.mutate({ id }) 
          : addMutation.mutate({ id })
      } 
      className="p-2 hover:bg-gray-100 rounded-full transition"
    >
      <Heart 
        fill={isWishlisted ? "red" : "none"} 
        color="red"
        size={24}
      />
    </button>
  );
}
