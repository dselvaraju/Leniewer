import React from 'react';
import { Problem } from './StudyProblems';

/** Keeps a fault while drawing inside the part that failed, in Leniewer's words. */
export class ScreenBoundary extends React.Component<{ part: 'screen' | 'viewport'; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error(`Leniewer: a ${this.props.part} could not be drawn`, error);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.part === 'viewport' ? (
      <Problem kind="fault" title="This view could not be drawn" text="Nothing here can be read." onRetry={() => this.setState({ failed: false })} />
    ) : (
      <div className="bg-background text-foreground relative h-screen">
        <Problem kind="fault" title="This screen could not be drawn" text="Reload the page to go on." onRetry={() => window.location.reload()} />
      </div>
    );
  }
}

const wrapped = new WeakMap<object, React.ComponentType<any>>();

/** The same wrapper for the same component every time, so that nothing is mounted anew. */
export function guardedViewport(Component: any): React.ComponentType<any> {
  if (!wrapped.has(Component)) {
    wrapped.set(Component, (props: any) => (
      <ScreenBoundary part="viewport">
        <Component {...props} />
      </ScreenBoundary>
    ));
  }
  return wrapped.get(Component)!;
}

export const guardedScreen = (Component: any) =>
  function GuardedScreen(props: any) {
    return (
      <ScreenBoundary part="screen">
        <Component {...props} />
      </ScreenBoundary>
    );
  };
