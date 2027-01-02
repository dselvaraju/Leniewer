import { pictureKey } from '../keyImages/frames';
import { drawImage, isImageOf } from '../rendering/drawImage';
import { PictureQueue, Shown } from '../ui/pictureQueue';

/** A stored image, or one frame of it. */
export type ImageRef = { studyUid: string; sopInstanceUid: string; frameNumber?: number; imageId: string };

/** After the film strip's; the panes' images have a queue of their own, which the engine serves first. */
const BEHIND = 10;

/** Pictures of the images that findings are on, drawn here. Two at a time, and for as long as the study is open. */
class FindingPictures extends PictureQueue<ImageRef> {
  constructor() {
    super(2, 200);
  }

  keyOf({ studyUid, sopInstanceUid, frameNumber }: ImageRef) {
    return `${studyUid}/${pictureKey(sopInstanceUid, frameNumber)}`;
  }

  protected async draw({ imageId, sopInstanceUid }: ImageRef): Promise<Shown> {
    const check = () => {
      if (!isImageOf(imageId, sopInstanceUid)) throw new Error('another image');
    };
    check();
    const canvas = await drawImage(imageId, { renderingEngineId: 'leniewer-findings', priority: BEHIND });
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve));
    if (!blob) throw new Error('not drawn');
    check();
    return { kind: 'shown', url: URL.createObjectURL(blob) };
  }

  protected reasonOf() {
    return 'Image not loaded';
  }
}

let pictures = new FindingPictures();
export const findingPictures = () => pictures;

/** The study is closed: its pictures go, and one still on its way is thrown away. */
export function dropFindingPictures() {
  pictures.dispose();
  pictures = new FindingPictures();
}
