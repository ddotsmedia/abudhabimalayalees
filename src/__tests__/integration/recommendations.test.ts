import { describe, it, expect } from 'vitest';
import { createCaller } from '@/server/trpc/root';
import { createTRPCContext } from '@/server/trpc/trpc';

describe('Recommendations API', () => {
  it('getTrendingBusinesses should return businesses', async () => {
    const ctx = await createTRPCContext();
    const caller = createCaller(ctx);
    
    const result = await caller.recommendations.getTrendingBusinesses({
      limit: 6,
      timeWindow: 'week',
    });
    
    expect(result).toHaveProperty('success');
    expect(result).toHaveProperty('businesses');
  });

  it('getRecommendations should require authentication', async () => {
    const ctx = await createTRPCContext();
    const caller = createCaller(ctx);
    
    expect(async () => {
      await caller.recommendations.getRecommendations({
        limit: 6,
      });
    }).rejects.toThrow();
  });

  it('getSimilarBusinesses should find similar businesses', async () => {
    const ctx = await createTRPCContext();
    const caller = createCaller(ctx);
    
    const result = await caller.recommendations.getSimilarBusinesses({
      businessId: '00000000-0000-0000-0000-000000000000',
      limit: 4,
    });
    
    expect(result).toHaveProperty('success');
    expect(result).toHaveProperty('similarBusinesses');
  });
});
