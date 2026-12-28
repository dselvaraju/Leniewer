import { getShouldUseCPURendering } from '@cornerstonejs/core';
import { OpenProblem } from './data/problem';

let webgl: boolean | undefined;

function hasWebgl() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    // Browsers allow only a few of these at a time.
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

/** Without graphics acceleration the engine draws nothing: every image stays black. */
export function canDrawImages(): boolean {
  webgl ??= hasWebgl();
  return webgl && !getShouldUseCPURendering();
}

export const noGraphics = () =>
  new OpenProblem(
    'unsupported',
    'This browser or computer can’t draw images, because graphics acceleration is off.',
    'Turn on graphics (hardware) acceleration in the browser’s settings and restart the browser. If that does not help, use another computer or ask your IT support.'
  );
