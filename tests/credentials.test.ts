import {describe, expect, it} from 'vitest';
import {maskApiKey, selectProviderApiKey} from '../src/lib/credentials';

describe('credentials', () => {
  it('masks API keys without revealing the middle', () => {
    expect(maskApiKey('pxl_1234567890')).toBe('pxl_••••7890');
    expect(maskApiKey('short')).toBe('sh••••');
  });

  it('prioritizes stored SQLite keys before env fallback keys', () => {
    expect(selectProviderApiKey('sqlite-key', 'env-key')).toBe('sqlite-key');
    expect(selectProviderApiKey('', 'env-key')).toBe('env-key');
    expect(selectProviderApiKey(null, 'env-key')).toBe('env-key');
  });
});
