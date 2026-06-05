'use client';

import {useMemo, useState, useTransition} from 'react';
import {Player} from '@remotion/player';
import type {Asset, Project, RenderChunk, RenderJob, Scene} from '@prisma/client';
import {LessMotionComposition} from '../../remotion/LessMotionComposition';
import {durationSecondsToMinutes, LENGTH_PRESETS_MINUTES, minutesToDurationSeconds} from '@/lib/length';
import {summarizeRenderJob} from '@/lib/render-status';
import {buildTimelineManifest} from '@/lib/timeline';
import {HEIGHT, WIDTH} from '@/lib/video';

type ProjectWithRelations = Project & {
  scenes: Scene[];
  assets: Asset[];
  renderJobs: (RenderJob & {chunks: RenderChunk[]})[];
};

type CredentialSummary = {
  provider: string;
  status: string;
  maskedLabel: string;
  lastTestedAt: Date | string | null;
};

export function Dashboard({
  initialProjects,
  initialCredentials
}: {
  initialProjects: ProjectWithRelations[];
  initialCredentials: CredentialSummary[];
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [credentials, setCredentials] = useState(initialCredentials);
  const [activeId, setActiveId] = useState(initialProjects[0]?.id);
  const [createLengthMinutes, setCreateLengthMinutes] = useState(40);
  const [customLengthMinutes, setCustomLengthMinutes] = useState(40);
  const [pending, startTransition] = useTransition();
  const active = projects.find((project) => project.id === activeId) ?? projects[0];
  const latestRenderJob = active?.renderJobs[0];
  const renderSummary = summarizeRenderJob(latestRenderJob);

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

  async function refreshCredentials() {
    const response = await fetch('/api/credentials');
    const data = await response.json();
    setCredentials(data.credentials);
  }

  function run(action: () => Promise<void>) {
    startTransition(async () => {
      await action();
      await refresh();
    });
  }

  function runCredential(action: () => Promise<void>) {
    startTransition(async () => {
      await action();
      await refreshCredentials();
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

  async function saveCredential(formData: FormData) {
    await fetch('/api/credentials', {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(formData)),
      headers: {'Content-Type': 'application/json'}
    });
    await refreshCredentials();
  }

  async function updateActiveLength(minutes: number) {
    if (!active) {
      return;
    }

    await patch(`/api/projects/${active.id}`, {
      targetDuration: minutesToDurationSeconds(minutes)
    });
    await refresh(active.id);
  }

  const pexelsCredential = credentials.find((credential) => credential.provider === 'pexels');
  const kieCredential = credentials.find((credential) => credential.provider === 'kie');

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
            Choose length
            <div className="preset-row">
              {LENGTH_PRESETS_MINUTES.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  className={`preset ${createLengthMinutes === minutes ? 'active' : ''}`}
                  onClick={() => {
                    setCreateLengthMinutes(minutes);
                    setCustomLengthMinutes(minutes);
                  }}
                >
                  {minutes}m
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              value={customLengthMinutes}
              onChange={(event) => {
                const minutes = Number.parseInt(event.currentTarget.value || '1', 10);
                setCustomLengthMinutes(minutes);
                setCreateLengthMinutes(minutes);
              }}
            />
            <input name="targetDuration" type="hidden" value={minutesToDurationSeconds(createLengthMinutes)} />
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

        <section className="project-form">
          <h2 className="panel-title">Connect API&apos;s</h2>
          <CredentialForm
            provider="pexels"
            label="Pexels"
            credential={pexelsCredential}
            pending={pending}
            saveCredential={saveCredential}
            testCredential={(provider) => runCredential(() => post(`/api/credentials/${provider}/test`))}
          />
          <CredentialForm
            provider="kie"
            label="Kie AI"
            credential={kieCredential}
            pending={pending}
            saveCredential={saveCredential}
            testCredential={(provider) => runCredential(() => post(`/api/credentials/${provider}/test`))}
          />
        </section>

        <section className="project-list" aria-label="Projects">
          {projects.map((project) => (
            <button
              key={project.id}
              className={`project-tab ${project.id === active?.id ? 'active' : ''}`}
              onClick={() => setActiveId(project.id)}
            >
              <strong>{project.title}</strong>
              <span>{durationSecondsToMinutes(project.targetDuration)}m · {project.scenes.length} scenes · {project.status}</span>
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
                    acknowledgeRemotionLicense
                    style={{width: '100%', height: '100%'}}
                  />
                </div>

                <h3>Choose Length</h3>
                <div className="length-panel">
                  <div className="preset-row">
                    {LENGTH_PRESETS_MINUTES.map((minutes) => (
                      <button
                        key={minutes}
                        className={`preset ${durationSecondsToMinutes(active.targetDuration) === minutes ? 'active' : ''}`}
                        disabled={pending}
                        onClick={() => run(() => updateActiveLength(minutes))}
                      >
                        {minutes}m
                      </button>
                    ))}
                  </div>
                  <form
                    className="inline-form"
                    action={(formData) => {
                      const minutes = Number.parseInt(String(formData.get('minutes') ?? '40'), 10);
                      run(() => updateActiveLength(minutes));
                    }}
                  >
                    <input name="minutes" type="number" min={1} defaultValue={durationSecondsToMinutes(active.targetDuration)} />
                    <button className="button secondary" disabled={pending}>
                      Apply
                    </button>
                  </form>
                </div>

                <h3>Render</h3>
                <div className="render-panel">
                  <div className="render-meter">
                    <strong>{renderSummary.label}</strong>
                    <span>
                      {renderSummary.completedChunks}/{renderSummary.totalChunks} chunks · {renderSummary.failedChunks} failed
                    </span>
                  </div>
                  <div className="actions stacked">
                    <button className="button secondary" disabled={pending} onClick={() => run(() => post(`/api/projects/${active.id}/render`))}>
                      Plan Render
                    </button>
                    <button
                      className="button secondary"
                      disabled={pending || !latestRenderJob}
                      onClick={() => latestRenderJob && run(() => post(`/api/render-jobs/${latestRenderJob.id}/run`))}
                    >
                      Render Chunks
                    </button>
                    <button
                      className="button"
                      disabled={pending || !latestRenderJob || !renderSummary.readyToFinalize}
                      onClick={() => latestRenderJob && run(() => post(`/api/render-jobs/${latestRenderJob.id}/finalize`))}
                    >
                      Concatenate / Finalize
                    </button>
                  </div>
                  <p className="muted">{renderSummary.outputPath ?? 'No final output yet'}</p>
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

function CredentialForm({
  provider,
  label,
  credential,
  pending,
  saveCredential,
  testCredential
}: {
  provider: 'kie' | 'pexels';
  label: string;
  credential?: CredentialSummary;
  pending: boolean;
  saveCredential: (formData: FormData) => Promise<void>;
  testCredential: (provider: 'kie' | 'pexels') => void;
}) {
  return (
    <form action={saveCredential} className="credential-card">
      <input name="provider" type="hidden" value={provider} />
      <div className="credential-head">
        <strong>{label}</strong>
        <span className={`status ${credential?.status === 'connected' || credential?.status === 'configured' ? 'good' : ''}`}>
          {credential?.status ?? 'not connected'}
        </span>
      </div>
      <span className="muted">{credential?.maskedLabel ?? 'No key saved'}</span>
      <input name="apiKey" type="password" placeholder={`${label} API key`} autoComplete="off" />
      <div className="actions">
        <button className="button secondary" disabled={pending}>
          Save
        </button>
        <button className="button secondary" type="button" disabled={pending || !credential} onClick={() => testCredential(provider)}>
          Test
        </button>
      </div>
    </form>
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
