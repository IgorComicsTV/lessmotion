import type {Project} from '@prisma/client';

const sceneTitles = [
  'Opening calm',
  'The central idea',
  'A slower look',
  'Evidence and texture',
  'Closing reflection'
];

export function buildMockScenes(project: Project) {
  const total = Math.max(60, project.targetDuration);
  const sceneCount = Math.min(10, Math.max(3, Math.ceil(total / 180)));
  const duration = Math.floor(total / sceneCount);

  return Array.from({length: sceneCount}, (_, index) => ({
    order: index,
    title: sceneTitles[index] ?? `Chapter ${index + 1}`,
    narration: `Scene ${index + 1} for "${project.title}". Explore ${project.theme} in a ${project.tone} tone, with enough space for a long-form narration pass.`,
    durationSec: index === sceneCount - 1 ? total - duration * (sceneCount - 1) : duration,
    visualQuery: project.theme,
    imagePrompt: `${project.visualStyle}. ${project.theme}. Scene ${index + 1}.`
  }));
}
