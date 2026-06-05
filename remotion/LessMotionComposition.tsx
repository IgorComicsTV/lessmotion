import {AbsoluteFill, Img, Sequence, Video, interpolate, useCurrentFrame} from 'remotion';
import type {TimelineManifest, TimelineScene} from '../src/lib/timeline';

export function LessMotionComposition({manifest}: {manifest: TimelineManifest}) {
  return (
    <AbsoluteFill style={{backgroundColor: '#101312', color: 'white', fontFamily: 'Inter, sans-serif'}}>
      {manifest.scenes.map((scene, index) => (
        <Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationFrames}>
          <SceneLayer scene={scene} index={index} />
        </Sequence>
      ))}
      <AttributionLayer manifest={manifest} />
    </AbsoluteFill>
  );
}

function SceneLayer({scene, index}: {scene: TimelineScene; index: number}) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 24, Math.max(25, scene.durationFrames - 24), scene.durationFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const assetUrl = scene.asset?.localPath ?? scene.asset?.sourceUrl;

  return (
    <AbsoluteFill style={{opacity}}>
      {assetUrl ? <MediaAsset url={assetUrl} type={scene.asset?.type ?? 'photo'} /> : <GeneratedBackdrop index={index} />}
      <AbsoluteFill
        style={{
          background: 'linear-gradient(90deg, rgba(16,19,18,0.82), rgba(16,19,18,0.24) 58%, rgba(16,19,18,0.1))'
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 110,
          bottom: 100,
          width: 980
        }}
      >
        <div style={{fontSize: 28, color: '#cce261', fontWeight: 700, marginBottom: 18}}>
          {String(index + 1).padStart(2, '0')}
        </div>
        <h1 style={{fontSize: 76, lineHeight: 0.98, margin: 0, letterSpacing: 0}}>{scene.title}</h1>
        <p style={{fontSize: 30, lineHeight: 1.32, marginTop: 28, color: '#ecf0e8'}}>{scene.narration}</p>
      </div>
    </AbsoluteFill>
  );
}

function MediaAsset({url, type}: {url: string; type: string}) {
  if (type === 'video') {
    return <Video src={url} muted loop style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
  }

  return <Img src={url} style={{width: '100%', height: '100%', objectFit: 'cover'}} />;
}

function GeneratedBackdrop({index}: {index: number}) {
  const palettes = [
    ['#184d43', '#d6e4c7'],
    ['#2f3d4a', '#cce261'],
    ['#312f2a', '#c8d8d0'],
    ['#28423c', '#f0e8cf']
  ];
  const [a, b] = palettes[index % palettes.length];

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 70% 30%, ${b}, transparent 32%), linear-gradient(135deg, ${a}, #101312)`,
        filter: 'saturate(0.9)'
      }}
    />
  );
}

function AttributionLayer({manifest}: {manifest: TimelineManifest}) {
  if (manifest.attributions.length === 0) {
    return null;
  }

  return (
    <div
      style={{
        position: 'absolute',
        right: 36,
        bottom: 28,
        maxWidth: 680,
        textAlign: 'right',
        color: 'rgba(255,255,255,0.68)',
        fontSize: 18
      }}
    >
      Photos and videos provided by Pexels. {manifest.attributions.slice(0, 3).join(' · ')}
    </div>
  );
}
