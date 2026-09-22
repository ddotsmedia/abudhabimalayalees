'use client';

import { trpc } from '@/lib/trpc/client';
import { Card } from '@/components/ui/card';
import Link from 'next/link';
import { Star, MapPin, Phone } from 'lucide-react';

interface BusinessRecommendationsProps {
  category?: string;
  limit?: number;
}

export function BusinessRecommendations({ category, limit = 6 }: BusinessRecommendationsProps) {
  const { data, isLoading, error } = trpc.recommendations.getRecommendations.useQuery(
    { limit, category },
    { enabled: true }
  );

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Failed to load recommendations</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Recommended For You</h2>
        <p className="text-gray-600">Discover businesses tailored to your interests</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: limit }).map((_, i) => (
            <Card key={i} className="p-4 h-64 bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.recommendations?.map((business: any) => (
            <Link key={business.id} href={`/business/${business.id}`}>
              <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer h-full">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-lg line-clamp-2">{business.name}</h3>
                    <p className="text-sm text-gray-600">{business.category}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="font-semibold">{business.rating?.toFixed(1) || 'N/A'}</span>
                    <span className="text-sm text-gray-600">({business.reviewCount || 0})</span>
                  </div>

                  <div className="space-y-1 text-sm">
                    {business.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        <a href={`tel:${business.phone}`}>{business.phone}</a>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 flex-wrap">
                    {business.isPremium && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">Premium</span>
                    )}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
