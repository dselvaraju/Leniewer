import { id } from './id';
import longitudinalMode, {
  extensionDependencies as longitudinalDependencies,
  longitudinalInstance,
  longitudinalRoute,
  modeInstance as longitudinalModeInstance,
} from '@ohif/mode-longitudinal';

const LENIEWER_CORE = '@leniewer/extension-core';

export const extensionDependencies = {
  ...longitudinalDependencies,
  [LENIEWER_CORE]: '^0.1.0',
};

export const readingLayout = {
  ...longitudinalInstance,
  id: `${LENIEWER_CORE}.layoutTemplateModule.leniewerLayout`,
  props: {
    ...longitudinalInstance.props,
    leftPanelClosed: false,
    rightPanelClosed: true,
  },
};

export const readingRoute = {
  ...longitudinalRoute,
  path: 'reading',
  layoutInstance: readingLayout,
};

function onModeEnter(this: any, args: withAppTypes) {
  // Start the clock before the base mode sets up tool groups and viewports, so
  // firstImageMs covers everything the radiologist waits for.
  args.commandsManager.runCommand('leniewerMarkStudyOpen');
  longitudinalModeInstance.onModeEnter.call(this, args);
}

export const modeInstance = {
  ...longitudinalModeInstance,
  id,
  routeName: 'reading',
  displayName: 'Reading',
  extensions: extensionDependencies,
  routes: [readingRoute],
  // Our protocol first; OHIF's default protocol is the fallback.
  hangingProtocol: ['@leniewer/hp-current-prior', 'default'],
  onModeEnter,
};

const mode = {
  ...longitudinalMode,
  id,
  modeInstance,
  extensionDependencies,
};

export default mode;
