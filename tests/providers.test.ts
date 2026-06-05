import {describe, expect, it} from 'vitest';
import {PexelsAdapter} from '../src/lib/providers/pexels';

describe('PexelsAdapter', () => {
  it('returns mock results when no API key is configured', async () => {
    const adapter = new PexelsAdapter('');
    const response = await adapter.search({query: 'slow ocean', type: 'video', perPage: 4});

    expect(response.mocked).toBe(true);
    expect(response.results).toHaveLength(4);
    expect(response.results[0].credit).toContain('slow ocean');
  });
});
