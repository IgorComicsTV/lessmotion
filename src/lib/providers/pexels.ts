export type PexelsResult = {
  providerAssetId: string;
  type: 'photo' | 'video';
  sourceUrl: string;
  previewUrl: string;
  author: string;
  credit: string;
  width?: number;
  height?: number;
  durationSec?: number;
  raw: unknown;
};

type PexelsHeaders = {
  limit?: string | null;
  remaining?: string | null;
  reset?: string | null;
};

export class PexelsAdapter {
  constructor(private readonly apiKey = process.env.PEXELS_API_KEY) {}

  async search(input: {
    query: string;
    type: 'photo' | 'video';
    perPage: number;
  }): Promise<{results: PexelsResult[]; headers: PexelsHeaders; mocked: boolean}> {
    if (!this.apiKey) {
      return {
        mocked: true,
        headers: {},
        results: buildMockPexelsResults(input.query, input.type)
      };
    }

    const endpoint =
      input.type === 'video'
        ? `https://api.pexels.com/v1/videos/search?query=${encodeURIComponent(input.query)}&per_page=${input.perPage}`
        : `https://api.pexels.com/v1/search?query=${encodeURIComponent(input.query)}&per_page=${input.perPage}`;

    const response = await fetch(endpoint, {
      headers: {
        Authorization: this.apiKey
      }
    });

    if (!response.ok) {
      throw new Error(`Pexels request failed: ${response.status}`);
    }

    const body = await response.json();
    const headers = {
      limit: response.headers.get('X-Ratelimit-Limit'),
      remaining: response.headers.get('X-Ratelimit-Remaining'),
      reset: response.headers.get('X-Ratelimit-Reset')
    };

    if (input.type === 'video') {
      return {
        mocked: false,
        headers,
        results: (body.videos ?? []).map(mapVideo)
      };
    }

    return {
      mocked: false,
      headers,
      results: (body.photos ?? []).map(mapPhoto)
    };
  }

  async testConnection() {
    if (!this.apiKey) {
      return {ok: false, status: 'missing_key', message: 'No Pexels API key configured'};
    }

    const response = await fetch('https://api.pexels.com/v1/search?query=calm&per_page=1', {
      headers: {
        Authorization: this.apiKey
      }
    });

    return {
      ok: response.ok,
      status: response.ok ? 'connected' : 'failed',
      message: response.ok ? 'Pexels connected' : `Pexels request failed: ${response.status}`
    };
  }
}

function mapPhoto(photo: any): PexelsResult {
  return {
    providerAssetId: String(photo.id),
    type: 'photo',
    sourceUrl: photo.src?.large2x ?? photo.src?.large ?? photo.url,
    previewUrl: photo.src?.medium ?? photo.src?.small ?? photo.url,
    author: photo.photographer,
    credit: `Photo by ${photo.photographer} on Pexels: ${photo.url}`,
    width: photo.width,
    height: photo.height,
    raw: photo
  };
}

function mapVideo(video: any): PexelsResult {
  const file =
    video.video_files?.find((item: any) => item.quality === 'hd' && item.file_type === 'video/mp4') ??
    video.video_files?.find((item: any) => item.file_type === 'video/mp4') ??
    video.video_files?.[0];

  return {
    providerAssetId: String(video.id),
    type: 'video',
    sourceUrl: file?.link ?? video.url,
    previewUrl: video.image ?? file?.link ?? video.url,
    author: video.user?.name ?? 'Pexels contributor',
    credit: `Video by ${video.user?.name ?? 'Pexels contributor'} on Pexels: ${video.url}`,
    width: file?.width ?? video.width,
    height: file?.height ?? video.height,
    durationSec: video.duration,
    raw: video
  };
}

function buildMockPexelsResults(query: string, type: 'photo' | 'video'): PexelsResult[] {
  return Array.from({length: 4}, (_, index) => ({
    providerAssetId: `mock-${type}-${index + 1}`,
    type,
    sourceUrl: '',
    previewUrl: '',
    author: 'Mock Pexels',
    credit: `${type === 'photo' ? 'Photo' : 'Video'} mock for "${query}"`,
    width: 1920,
    height: 1080,
    durationSec: type === 'video' ? 20 : undefined,
    raw: {mocked: true, query, index}
  }));
}
