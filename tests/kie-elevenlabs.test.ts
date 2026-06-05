import {afterEach, describe, expect, it, vi} from 'vitest';
import {KieAdapter} from '../src/lib/providers/kie';

describe('Kie ElevenLabs adapter', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('queues elevenlabs/text-to-dialogue-v3 tasks using the market createTask endpoint', async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          code: 200,
          msg: 'success',
          data: {
            taskId: 'task_elevenlabs_123',
            recordId: 'elevenlabs_123'
          }
        }),
        {status: 200}
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const task = await new KieAdapter('kie-key').queueVoiceover('Hello from Less Motion', {
      voice: 'voice_123',
      stability: 0.7
    });

    expect(task).toMatchObject({
      externalId: 'task_elevenlabs_123',
      status: 'queued'
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.kie.ai/api/v1/jobs/createTask',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer kie-key'
        }),
        body: expect.any(String)
      })
    );

    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).toEqual({
      model: 'elevenlabs/text-to-dialogue-v3',
      input: {
        dialogue: [{text: 'Hello from Less Motion', voice: 'voice_123'}],
        stability: 0.7
      }
    });
  });

  it('maps Kie recordInfo success responses to completed tasks', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(
          JSON.stringify({
            data: {
              state: 'success',
              resultJson: JSON.stringify({resultUrls: ['https://example.com/audio.mp3']})
            }
          }),
          {status: 200}
        );
      })
    );

    const task = await new KieAdapter('kie-key').getTaskDetails('task_elevenlabs_123');

    expect(task.status).toBe('completed');
    expect(task.output).toEqual({resultUrls: ['https://example.com/audio.mp3']});
  });
});
