/** Where an image stands in its series, from 1; frames count as images. */
export function imagePosition(instances: any[] = [], sopInstanceUid?: string, frame = 1): number | undefined {
  let before = 0;
  for (const i of instances) {
    const frames = Math.max(1, Number(i?.NumberOfFrames) || 1);
    if (i?.SOPInstanceUID === sopInstanceUid) return before + Math.min(Math.max(1, frame), frames);
    before += frames;
  }
  return undefined;
}
