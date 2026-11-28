import { id } from './id';
import hpCurrentPrior from './hangingProtocols/hpCurrentPrior';
import { getPerfSnapshot, installPerfTelemetry, markStudyOpen } from './perf/perfTelemetry';
import getLayoutTemplateModule from './layout/LeniewerLayout';
import { installLeniewerTheme } from './theme/leniewerTheme';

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
