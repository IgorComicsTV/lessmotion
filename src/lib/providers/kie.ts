import type {Project} from '@prisma/client';
import {buildMockScenes} from '../mock';

export type KieTask = {
  externalId?: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  output?: unknown;
  raw: unknown;
};

export class KieAdapter {
  constructor(private readonly apiKey = process.env.KIE_API_KEY) {}

  testConnection() {
    if (!this.apiKey) {
      return {ok: false, status: 'missing_key', message: 'No Kie API key configured'};
    }

    if (this.apiKey.trim().length < 8) {
      return {ok: false, status: 'failed', message: 'Kie key is too short'};
    }

    return {
      ok: true,
      status: 'configured',
      message: 'Kie key saved. Live generation will validate it when a task is queued.'
    };
  }

  async generateScript(project: Project): Promise<KieTask> {
    if (!this.apiKey) {
      return {
        status: 'completed',
        output: {scenes: buildMockScenes(project)},
        raw: {mocked: true}
      };
    }

    const response = await fetch('https://api.kie.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Create structured long-form video scripts as JSON only.'
          },
          {
            role: 'user',
            content: JSON.stringify({
              title: project.title,
              theme: project.theme,
              targetDuration: project.targetDuration,
              tone: project.tone,
              language: project.language,
              visualStyle: project.visualStyle,
              schema: {
                scenes: [
                  {
                    title: 'string',
                    narration: 'string',
                    durationSec: 'integer',
                    visualQuery: 'string',
                    imagePrompt: 'string'
                  }
                ]
              }
            })
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`Kie script request failed: ${response.status}`);
    }

    const raw = await response.json();
    return {
      externalId: raw.id,
      status: 'completed',
      output: raw,
      raw
    };
  }

  async queueVoiceover(text: string): Promise<KieTask> {
    return {
      status: this.apiKey ? 'queued' : 'completed',
      output: this.apiKey ? undefined : {audioUrl: null, text},
      raw: {mocked: !this.apiKey, text}
    };
  }

  async queueImage(prompt: string): Promise<KieTask> {
    return {
      status: this.apiKey ? 'queued' : 'completed',
      output: this.apiKey ? undefined : {imageUrl: null, prompt},
      raw: {mocked: !this.apiKey, prompt}
    };
  }
}
