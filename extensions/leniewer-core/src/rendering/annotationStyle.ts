import { ANNOTATION, FONT_MONO } from '../ui/tokens';

/**
 * Darkroom annotation style on images: measurements in warm yellow (readable
 * on any grey level and distinct from the Iris interface accent), the one
 * being edited or hovered in Iris, locked ones dimmed. Values in the mono
 * face. Replaces the engine's default yellow and green.
 */
export function installDarkroomAnnotationStyle(extensionManager) {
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
        colorLocked: '#8F8D88',
        textBoxColor: ANNOTATION.measurement,
        textBoxColorHighlighted: ANNOTATION.selected,
        textBoxColorSelected: ANNOTATION.selected,
        textBoxColorLocked: '#8F8D88',
        textBoxFontFamily: FONT_MONO,
        textBoxFontSize: '14px',
        lineWidth: '1.5',
        shadow: true,
        textBoxShadow: true,
      },
    });
  } catch {
    // Engine layout changed; images keep the engine's annotation colours.
  }
}
