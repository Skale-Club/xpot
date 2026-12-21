import { Component, useEffect, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { Router } from 'wouter';
import { memoryLocation } from 'wouter/memory-location';
import { I18nProvider } from '@/i18n';
import { AppBackground } from '@/components/xpot/AppBackground';
import { createPreviewClient, mockPreviewFetch, previewState } from './fixture-data';
import { isolateBrowserEffects } from './adapters';
import '@/index.css';

declare global {
  interface Window {
    __UI_EXPLORER_READY__?: boolean;
    __UI_EXPLORER_ERROR__?: string;
  }
}

function recordFailure(error: unknown) {
  window.__UI_EXPLORER_READY__ = false;
  window.__UI_EXPLORER_ERROR__ = error instanceof Error ? error.message : String(error);
}

function Failure({ error }: { error: Error }) {
  recordFailure(error);
  return (
    <section className="preview-error" role="alert">
      <h1>Fixture failed</h1>
      <p>{error.message}</p>
    </section>
  );
}

class PreviewBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    return error ? <Failure error={error} /> : this.props.children;
  }
}

function Ready() {
  useEffect(() => {
    let mounted = true;
    void document.fonts.ready.then(() => {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (mounted && !window.__UI_EXPLORER_ERROR__) window.__UI_EXPLORER_READY__ = true;
      }));
    });
    return () => { mounted = false; };
  }, []);
  return null;
}

async function mount() {
  const root = createRoot(document.getElementById('app')!);
  window.__UI_EXPLORER_READY__ = false;
  window.addEventListener('error', (event) => recordFailure(event.error ?? event.message));
  window.addEventListener('unhandledrejection', (event) => recordFailure(event.reason));
  const params = new URLSearchParams(window.location.search);
  const scenario = params.get('scenario');
  const name = params.get('name');
  const preview = previewState(scenario);

  try {
    window.fetch = mockPreviewFetch(preview);
    isolateBrowserEffects();
    const { componentFixtures, screenFixtures } = await import('./fixtures');
    const fixtureName = scenario ?? name ?? '';
    const registry = scenario ? screenFixtures : componentFixtures;
    if (!Object.hasOwn(registry, fixtureName)) throw new Error(`Unknown fixture: ${fixtureName || '(missing name)'}`);
    const Fixture: ComponentType = registry[fixtureName];
    const memory = memoryLocation({ path: preview.path });

    root.render(
      <PreviewBoundary>
        <I18nProvider>
          <QueryClientProvider client={createPreviewClient(preview)}>
            <Router hook={memory.hook} searchHook={memory.searchHook}>
              <AppBackground>
                <header className="preview-header">{scenario ? 'Screen preview · fictional data' : 'Component fixture · fictional data'}</header>
                <Fixture />
                <Ready />
              </AppBackground>
            </Router>
          </QueryClientProvider>
        </I18nProvider>
      </PreviewBoundary>
    );
  } catch (error) {
    root.render(<Failure error={error instanceof Error ? error : new Error(String(error))} />);
  }
}

void mount();
