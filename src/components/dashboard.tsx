'use client';

import {useMemo, useState, useTransition} from 'react';
import {Player} from '@remotion/player';
import type {Asset, Project, RenderChunk, RenderJob, Scene} from '@prisma/client';
import {LessMotionComposition} from '../../remotion/LessMotionComposition';
import {buildTimelineManifest} from '@/lib/timeline';
import {HEIGHT, WIDTH} from '@/lib/video';

type ProjectWithRelations = Project & {
  scenes: Scene[];
  assets: Asset[];
  renderJobs: (RenderJob & {chunks: RenderChunk[]})[];
};

export function Dashboard({initialProjects}: {initialProjects: ProjectWithRelations[]}) {
  const [projects, setProjects] = useState(initialProjects);
  const [activeId, setActiveId] = useState(initialProjects[0]?.id);
  const [pending, startTransition] = useTransition();
  const active = projects.find((project) => project.id === activeId) ?? projects[0];

  const manifest = useMemo(() => {
    if (!active) {
      return null;
    }

    return buildTimelineManifest(
      active.scenes.map((scene) => ({
        ...scene,
        asset: active.assets.find((asset) => asset.id === scene.selectedAssetId) ?? null
      })),
      {width: WIDTH, height: HEIGHT}
    );
  }, [active]);

  async function refresh(selectId?: string) {
    const response = await fetch('/api/projects');
    const data = await response.json();
    setProjects(data.projects);
    if (selectId) {
      setActiveId(selectId);
    }
  }

  function run(action: () => Promise<void>) {
    startTransition(async () => {
      await action();
      await refresh();
    });
  }

  async function createProject(formData: FormData) {
    const response = await fetch('/api/projects', {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(formData)),
      headers: {'Content-Type': 'application/json'}
    });
    const data = await response.json();
    await refresh(data.project.id);
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" />
          Less Motion
        </div>
        <form action={createProject} className="project-form">
          <label className="field">
            Title
            <input name="title" defaultValue="40 Minute Calm Documentary" required />
          </label>
          <label className="field">
            Theme
            <textarea name="theme" defaultValue="The quiet science of slowing down in a noisy world" required />
          </label>
          <label className="field">
            Target duration
            <input name="targetDuration" type="number" defaultValue={2400} min={60} />
          </label>
          <label className="field">
            Tone
            <input name="tone" defaultValue="calm, reflective, precise" />
          </label>
          <label className="field">
            Language
            <input name="language" defaultValue="Portuguese" />
          </label>
          <label className="field">
            Visual style
            <input name="visualStyle" defaultValue="cinematic slow nature, soft documentary interiors" />
          </label>
          <button className="button" disabled={pending}>
            Create Project
          </button>
        </form>

        <section className="project-list" aria-label="Projects">
          {projects.map((project) => (
            <button
              key={project.id}
              className={`project-tab ${project.id === active?.id ? 'active' : ''}`}
              onClick={() => setActiveId(project.id)}
            >
              <strong>{project.title}</strong>
              <span>{project.scenes.length} scenes · {project.status}</span>
            </button>
          ))}
        </section>
      </aside>

      <section className="main">
        {!active || !manifest ? (
          <div className="empty">
            <div>
              <h1>Less Motion</h1>
              <p>Create a project to begin the long-form video pipeline.</p>
            </div>
          </div>
        ) : (
          <>
            <header className="topbar">
              <div>
                <h1>{active.title}</h1>
                <p>
                  {Math.round(manifest.totalDurationSec / 60)} min · {manifest.scenes.length} scenes · {active.language}
                </p>
              </div>
              <div className="actions">
                <button className="button secondary" disabled={pending} onClick={() => run(() => post(`/api/projects/${active.id}/generate`))}>
                  Generate Scenes
                </button>
                <button className="button secondary" disabled={pending} onClick={() => run(() => post(`/api/projects/${active.id}/assets`))}>
                  Search Assets
                </button>
                <button className="button secondary" disabled={pending} onClick={() => run(() => post(`/api/projects/${active.id}/kie-assets`))}>
                  Queue Kie
                </button>
                <button className="button" disabled={pending} onClick={() => run(() => post(`/api/projects/${active.id}/render`))}>
                  Plan Render
                </button>
              </div>
            </header>

            <div className="grid">
              <section className="panel">
                <h2>Script Review</h2>
                <div className="scene-list">
                  {active.scenes.map((scene) => (
                    <article className="scene-row" key={scene.id}>
                      <header>
                        <strong>{scene.order + 1}. {scene.title}</strong>
                        <span className="status">{scene.status}</span>
                      </header>
                      <p className="muted">{scene.narration}</p>
                      <label className="field">
                        Visual query
                        <input
                          defaultValue={scene.visualQuery}
                          onBlur={(event) =>
                            run(() =>
                              patch(`/api/scenes/${scene.id}`, {
                                visualQuery: event.currentTarget.value
                              })
                            )
                          }
                        />
                      </label>
                      <label className="field">
                        Selected asset
                        <select
                          value={scene.selectedAssetId ?? ''}
                          onChange={(event) =>
                            run(() =>
                              patch(`/api/scenes/${scene.id}`, {
                                selectedAssetId: event.currentTarget.value || null
                              })
                            )
                          }
                        >
                          <option value="">Generated backdrop</option>
                          {active.assets.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                              {asset.type} · {asset.author ?? asset.provider}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="actions">
                        <span className="muted">{scene.durationSec}s</span>
                        <button
                          className="button secondary"
                          disabled={pending}
                          onClick={() => run(() => patch(`/api/scenes/${scene.id}`, {status: 'approved'}))}
                        >
                          Approve
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <aside className="panel">
                <h2>Timeline Preview</h2>
                <div className="preview">
                  <Player
                    component={LessMotionComposition}
                    compositionWidth={WIDTH}
                    compositionHeight={HEIGHT}
                    fps={manifest.fps}
                    durationInFrames={Math.max(1, manifest.totalFrames)}
                    inputProps={{manifest}}
                    controls
                    style={{width: '100%', height: '100%'}}
                  />
                </div>

                <h3>Assets</h3>
                <div className="asset-grid">
                  {active.assets.slice(0, 8).map((asset) => (
                    <article className="asset-card" key={asset.id}>
                      <div className="asset-thumb">{asset.type}</div>
                      <strong>{asset.author ?? asset.provider}</strong>
                      <span className="muted">{asset.credit ?? asset.sourceUrl}</span>
                    </article>
                  ))}
                </div>

                <h3>Render Jobs</h3>
                <div className="jobs">
                  {active.renderJobs.map((job) => (
                    <article className="asset-card" key={job.id}>
                      <strong>{job.status}</strong>
                      <span className="muted">{job.outputPath ?? 'No final output yet'}</span>
                      <button className="button secondary" disabled={pending} onClick={() => run(() => post(`/api/render-jobs/${job.id}/run`))}>
                        Run Chunks
                      </button>
                      <div className="chunk-list">
                        {job.chunks.map((chunk) => (
                          <span className="chunk" key={chunk.id}>
                            #{chunk.index + 1} {chunk.status}
                          </span>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </aside>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

async function post(url: string) {
  const response = await fetch(url, {method: 'POST'});
  if (!response.ok) {
    throw new Error(await response.text());
  }
}

async function patch(url: string, body: unknown) {
  const response = await fetch(url, {
    method: 'PATCH',
    body: JSON.stringify(body),
    headers: {'Content-Type': 'application/json'}
  });
  if (!response.ok) {
    throw new Error(await response.text());
  }
}
