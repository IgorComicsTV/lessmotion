import type {CalculateMetadataFunction} from 'remotion';
import {Composition} from 'remotion';
import {LessMotionComposition} from './LessMotionComposition';
import sampleProps from './sample-props.json';
import type {TimelineManifest} from '../src/lib/timeline';

type LessMotionProps = {
  manifest: TimelineManifest;
};

const calculateMetadata: CalculateMetadataFunction<LessMotionProps> = ({props}) => {
  return {
    durationInFrames: Math.max(1, props.manifest.totalFrames),
    fps: props.manifest.fps,
    width: props.manifest.width,
    height: props.manifest.height
  };
};

export function Root() {
  return (
    <Composition
      id="LessMotion"
      component={LessMotionComposition}
      durationInFrames={sampleProps.manifest.totalFrames}
      fps={sampleProps.manifest.fps}
      width={sampleProps.manifest.width}
      height={sampleProps.manifest.height}
      defaultProps={sampleProps}
      calculateMetadata={calculateMetadata}
    />
  );
}
