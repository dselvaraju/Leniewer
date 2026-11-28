import { id } from './id';
import hpCurrentPrior from './hangingProtocols/hpCurrentPrior';
import { getPerfSnapshot, installPerfTelemetry, markStudyOpen } from './perf/perfTelemetry';
import getLayoutTemplateModule from './layout/LeniewerLayout';
import { installLeniewerTheme } from './theme/leniewerTheme';
import LeniewerWorklist from './worklist/LeniewerWorklist';

/**
 * Leniewer core extension.
 *
 * Everything Leniewer-specific lives in extensions like this one, so the pinned
 * OHIF submodule can be upgraded without merge conflicts.
 */
const leniewerCoreExtension = {
  id,

  preRegistration: () => {
    installLeniewerTheme();
    installPerfTelemetry();
  },

  getLayoutTemplateModule,

  /**
   * `worklist` replaces OHIF's study list with the Leniewer worklist at `/`.
   * Enable it from the app config: customizationService: ['@leniewer/extension-core.customizationModule.worklist']
   * together with showStudyList: false (which removes OHIF's own `/` route).
   */
  getCustomizationModule: () => [
    {
      name: 'worklist',
      value: {
        'routes.customRoutes': {
          routes: {
            $push: [{ path: '/', private: true, children: LeniewerWorklist }],
          },
        },
      },
    },
  ],

  getHangingProtocolModule: () => [
    {
      name: hpCurrentPrior.id,
      protocol: hpCurrentPrior,
    },
  ],

  getCommandsModule: () => ({
    actions: {
      leniewerMarkStudyOpen: () => markStudyOpen(),
      leniewerGetPerfSnapshot: () => getPerfSnapshot(),
    },
    definitions: {
      leniewerMarkStudyOpen: { commandFn: () => markStudyOpen() },
      leniewerGetPerfSnapshot: { commandFn: () => getPerfSnapshot() },
    },
    defaultContext: 'DEFAULT',
  }),
};

export default leniewerCoreExtension;
export { hpCurrentPrior, getPerfSnapshot, markStudyOpen };
