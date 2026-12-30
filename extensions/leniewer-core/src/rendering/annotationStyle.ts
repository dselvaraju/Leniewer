import { ANNOTATION, FONT_ID, ON_IMAGE } from '../ui/tokens';

/**
 * Measurements on images: yellow, the one being edited or hovered white. The
 * black edge that keeps both readable on white anatomy is in componentCss
 * (.svg-layer). Replaces the engine's default yellow and green.
 */
export function installAnnotationStyle(extensionManager) {
  try {
    const utilities = extensionManager.getModuleEntry('@ohif/extension-cornerstone.utilityModule.common');
    const { cornerstoneTools } = utilities.exports.getCornerstoneLibraries();
    const style = cornerstoneTools.annotation.config.style;
    const current = style.getDefaultToolStyles()?.global ?? {};
    style.setDefaultToolStyles({
      global: {
        ...current,
        color: ANNOTATION.measurement,
        colorHighlighted: ANNOTATION.selected,
        colorSelected: ANNOTATION.selected,
        colorLocked: ON_IMAGE.textMid,
        textBoxColor: ANNOTATION.measurement,
        textBoxColorHighlighted: ANNOTATION.selected,
        textBoxColorSelected: ANNOTATION.selected,
        textBoxColorLocked: ON_IMAGE.textMid,
        textBoxFontFamily: FONT_ID,
        textBoxFontSize: '14px',
        textBoxBackground: 'rgb(0 0 0 / .8)',
        textBoxBorderRadius: 7,
        textBoxMargin: 4,
        lineWidth: '2',
        lineWidthHighlighted: '2.5',
        lineWidthSelected: '2.5',
        shadow: false,
        textBoxShadow: false,
      },
    });
  } catch {
    // Engine layout changed; images keep the engine's annotation colours.
  }
}
