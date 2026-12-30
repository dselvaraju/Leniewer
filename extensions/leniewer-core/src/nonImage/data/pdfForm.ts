/** The parts of a form field that say whether its value can be seen (as the PDF library reports them). */
export type FormField = {
  id: string;
  rect?: number[];
  subtype?: string;
  fieldType?: string | null;
  fieldValue?: unknown;
  defaultFieldValue?: unknown;
  hasAppearance?: boolean;
  /** The words in the stored picture of a text field. */
  textContent?: string[];
  hidden?: boolean;
  fieldFlags?: number;
  exportValue?: string;
  buttonValue?: string | null;
  pushButton?: boolean;
};

const PASSWORD = 1 << 13;
const filled = (v: unknown): boolean => (Array.isArray(v) ? v.some(filled) : typeof v === 'string' && v.trim() !== '');

/**
 * A form field's value is stored apart from its picture, and some software
 * writes only the value. `draw`: no picture, but it can be drawn from the
 * value. `tell`: it cannot, or it may be no more than the form's default, so
 * the reader has to know that something may be missing.
 */
export function fieldNeeds(f: FormField): 'fine' | 'draw' | 'tell' {
  if (f.subtype !== 'Widget' || f.hidden || f.pushButton || !filled(f.fieldValue)) return 'fine';
  if (f.fieldType === 'Btn') {
    // A button that has a picture also has a name for its pressed state.
    return f.fieldValue !== 'Off' && !f.exportValue && !f.buttonValue ? 'tell' : 'fine';
  }
  const pictured = f.hasAppearance && (f.fieldType !== 'Tx' || filled(f.textContent));
  if (pictured) return 'fine';
  if ((f.fieldFlags ?? 0) & PASSWORD || String(f.fieldValue) === String(f.defaultFieldValue)) return 'tell';
  return 'draw';
}

/** Hands over what can be drawn of a page's form. Returns those fields, and whether other values may be missing. */
export function prepareForm(doc: any, fields: FormField[]): { drawn: FormField[]; missing: boolean } {
  let missing = false;
  const drawn: FormField[] = [];
  fields.forEach(f => {
    const need = fieldNeeds(f);
    if (need === 'tell') missing = true;
    // Given a value to show, the library draws the field itself.
    if (need === 'draw') {
      const value = f.fieldType === 'Ch' && (f as any).combo ? [f.fieldValue].flat()[0] : f.fieldValue;
      doc.annotationStorage.setValue(f.id, { value });
      drawn.push(f);
    }
  });
  return { drawn, missing };
}

/** Whether a drawn field came out blank, as it does when its font is missing: one colour all over. */
export function cameOutBlank(ctx: CanvasRenderingContext2D, viewport: any, field: FormField): boolean {
  const [x0, y0, x1, y1] = viewport.convertToViewportRectangle(field.rect);
  const [w, h] = [Math.abs(x1 - x0) - 4, Math.abs(y1 - y0) - 4]; // without the border
  if (w < 1 || h < 1) return true;
  const { data } = ctx.getImageData(Math.min(x0, x1) + 2, Math.min(y0, y1) + 2, w, h);
  for (let i = 4; i < data.length; i += 4) {
    if (data[i] !== data[0] || data[i + 1] !== data[1] || data[i + 2] !== data[2]) return false;
  }
  return true;
}

/** Forms in the XFA format carry a placeholder page in place of their content. */
export async function isXfaOnly(doc: any): Promise<boolean> {
  const { info } = await doc.getMetadata();
  return !!info?.IsXFAPresent && !info?.IsAcroFormPresent;
}
