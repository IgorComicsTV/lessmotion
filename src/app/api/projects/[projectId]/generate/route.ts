import {NextResponse} from 'next/server';
import {prisma} from '@/lib/db';
import {getProviderApiKey} from '@/lib/credentials';
import {KieAdapter} from '@/lib/providers/kie';

type Context = {params: Promise<{projectId: string}>};
type GeneratedScene = {
  title: string;
  narration: string;
  durationSec: number;
  visualQuery: string;
  imagePrompt?: string | null;
};

export async function POST(_: Request, context: Context) {
  const {projectId} = await context.params;
  const project = await prisma.project.findUniqueOrThrow({where: {id: projectId}});
  const adapter = new KieAdapter(await getProviderApiKey('kie'));
  const task = await adapter.generateScript(project);

  await prisma.providerJob.create({
    data: {
      projectId,
      provider: 'kie',
      kind: 'script',
      externalId: task.externalId,
      status: task.status,
      requestJson: JSON.stringify({projectId}),
      responseJson: JSON.stringify(task.raw)
    }
  });

  const scenes = parseScenes(task.output);
  if (scenes.length > 0) {
    await prisma.scene.deleteMany({where: {projectId}});
    await prisma.scene.createMany({
      data: scenes.map((scene, order) => ({
        projectId,
        order,
        title: scene.title,
        narration: scene.narration,
        durationSec: scene.durationSec,
        visualQuery: scene.visualQuery,
        imagePrompt: scene.imagePrompt
      }))
    });
  }

  await prisma.project.update({
    where: {id: projectId},
    data: {status: 'script_review', timelineVersion: {increment: 1}}
  });

  return NextResponse.json({ok: true, scenes: scenes.length});
}

function parseScenes(output: unknown): GeneratedScene[] {
  const source = output as any;
  if (Array.isArray(source?.scenes)) {
    return source.scenes.map(normalizeScene).filter(Boolean) as GeneratedScene[];
  }

  const content = source?.choices?.[0]?.message?.content;
  if (typeof content === 'string') {
    try {
      const parsed = JSON.parse(content);
      return Array.isArray(parsed.scenes)
        ? (parsed.scenes.map(normalizeScene).filter(Boolean) as GeneratedScene[])
        : [];
    } catch {
      return [];
    }
  }

  return [];
}

function normalizeScene(scene: any): GeneratedScene | null {
  if (!scene?.title || !scene?.narration || !scene?.visualQuery) {
    return null;
  }

  return {
    title: String(scene.title),
    narration: String(scene.narration),
    durationSec: Number.parseInt(String(scene.durationSec ?? 60), 10),
    visualQuery: String(scene.visualQuery),
    imagePrompt: scene.imagePrompt ? String(scene.imagePrompt) : null
  };
}
