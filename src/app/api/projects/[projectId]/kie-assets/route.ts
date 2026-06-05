import {NextResponse} from 'next/server';
import {getProviderApiKey} from '@/lib/credentials';
import {prisma} from '@/lib/db';
import {KieAdapter} from '@/lib/providers/kie';

type Context = {params: Promise<{projectId: string}>};

export async function POST(_: Request, context: Context) {
  const {projectId} = await context.params;
  const scenes = await prisma.scene.findMany({
    where: {projectId},
    orderBy: {order: 'asc'}
  });
  const adapter = new KieAdapter(await getProviderApiKey('kie'));
  let queued = 0;

  for (const scene of scenes) {
    const voiceover = await adapter.queueVoiceover(scene.narration);
    await prisma.providerJob.create({
      data: {
        projectId,
        provider: 'kie',
        kind: 'elevenlabs_text_to_dialogue_v3',
        externalId: voiceover.externalId,
        status: voiceover.status,
        requestJson: JSON.stringify({
          sceneId: scene.id,
          model: 'elevenlabs/text-to-dialogue-v3',
          dialogue: [{text: scene.narration, voice: 'EkK5I93UQWFDigLMpZcX'}],
          stability: 0.5
        }),
        responseJson: JSON.stringify(voiceover.raw)
      }
    });
    queued += 1;

    if (scene.imagePrompt) {
      const image = await adapter.queueImage(scene.imagePrompt);
      await prisma.providerJob.create({
        data: {
          projectId,
          provider: 'kie',
          kind: 'image',
          externalId: image.externalId,
          status: image.status,
          requestJson: JSON.stringify({sceneId: scene.id, prompt: scene.imagePrompt}),
          responseJson: JSON.stringify(image.raw)
        }
      });
      queued += 1;
    }
  }

  await prisma.project.update({
    where: {id: projectId},
    data: {status: 'kie_assets_queued'}
  });

  return NextResponse.json({ok: true, queued});
}
