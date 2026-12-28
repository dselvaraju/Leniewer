import { breastLaterality, breastView } from '../hangingProtocols/attributes';

/** A mammogram by its view, "R CC". */
export const viewName = (instance: any): string => {
  const of = { instance, SeriesDescription: instance.SeriesDescription };
  return [breastLaterality(of), breastView(of)].filter(Boolean).join(' ');
};
