import type {Project} from '@prisma/client';
import {buildMockScenes} from '../mock';

export type KieTask = {
  externalId?: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  output?: unknown;
  raw: unknown;
};

export type KieDialogueLine = {
  text: string;
  voice: string;
};

const DEFAULT_ELEVENLABS_VOICE = 'EkK5I93UQWFDigLMpZcX';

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

  async queueVoiceover(text: string, options: {voice?: string; callBackUrl?: string; stability?: number} = {}): Promise<KieTask> {
    return this.queueDialogue(
      [{text, voice: options.voice ?? DEFAULT_ELEVENLABS_VOICE}],
      options
    );
  }

  async queueDialogue(
    dialogue: KieDialogueLine[],
    options: {callBackUrl?: string; stability?: number} = {}
  ): Promise<KieTask> {
    return {
      ...(await this.createElevenLabsDialogueTask(dialogue, options))
    };
  }

  async queueImage(prompt: string): Promise<KieTask> {
    return {
      status: this.apiKey ? 'queued' : 'completed',
      output: this.apiKey ? undefined : {imageUrl: null, prompt},
      raw: {mocked: !this.apiKey, prompt}
    };
  }

  async getTaskDetails(taskId: string) {
    if (!this.apiKey) {
      return {
        status: 'completed' as const,
        raw: {mocked: true, taskId, state: 'success', resultJson: '{}'}
      };
    }

    const response = await fetch(`https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error(`Kie task detail request failed: ${response.status}`);
    }

    const raw = await response.json();
    const state = raw.data?.state;

    return {
      status: mapKieTaskState(state),
      output: parseResultJson(raw.data?.resultJson),
      raw
    };
  }

  private async createElevenLabsDialogueTask(
    dialogue: KieDialogueLine[],
    options: {callBackUrl?: string; stability?: number}
  ): Promise<KieTask> {
    if (!this.apiKey) {
      return {
        status: 'completed',
        output: {audioUrl: null, dialogue},
        raw: {mocked: true, model: 'elevenlabs/text-to-dialogue-v3', dialogue}
      };
    }

    const body = {
      model: 'elevenlabs/text-to-dialogue-v3',
      ...(options.callBackUrl ? {callBackUrl: options.callBackUrl} : {}),
      input: {
        dialogue,
        stability: options.stability ?? 0.5
      }
    };

    const response = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      throw new Error(`Kie ElevenLabs dialogue request failed: ${response.status}`);
    }

    const raw = await response.json();
    return {
      externalId: raw.data?.taskId,
      status: 'queued',
      output: raw.data,
      raw
    };
  }
}

function mapKieTaskState(state: string | undefined): KieTask['status'] {
  if (state === 'success') {
    return 'completed';
  }

  if (state === 'fail') {
    return 'failed';
  }

  if (state === 'generating') {
    return 'running';
  }

  return 'queued';
}

function parseResultJson(resultJson: unknown) {
  if (typeof resultJson !== 'string') {
    return resultJson;
  }

  try {
    return JSON.parse(resultJson);
  } catch {
    return resultJson;
  }
}
