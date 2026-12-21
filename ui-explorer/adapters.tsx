import type { ReactNode } from 'react';
import type { GeoState } from '@/pages/xpot/types';

const unavailableGeo = {
  geoState: {} as GeoState,
  setGeoState: (_next: unknown) => {},
  loadCurrentLocation: async (): Promise<GeoState | undefined> => undefined,
  permission: 'denied' as const,
  isLocating: false,
  hasLocation: false,
  setLiveTracking: (_next: unknown) => {},
};

export function useGeoContext() {
  return unavailableGeo;
}

export function GeoProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function isolateBrowserEffects() {
  window.open = () => null;
  navigator.sendBeacon = () => false;
  // The native app's fallback also uses document.execCommand for copying.
  const exec = document.execCommand.bind(document);
  document.execCommand = (command, showUI, value) =>
    ['copy', 'cut', 'paste'].includes(command.toLowerCase()) ? false : exec(command, showUI, value);

  // Guard the preview even when it is opened directly instead of in an iframe.
  for (const key of ['clipboard', 'geolocation', 'serial', 'usb']) {
    Object.defineProperty(navigator, key, { value: undefined, configurable: true });
  }
  Object.defineProperty(window, 'NDEFReader', { value: undefined, configurable: true });
  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia = async () => { throw new Error('Media capture is disabled in UI Explorer.'); };
  }

  document.addEventListener('submit', (event) => event.preventDefault(), true);
  const anchorOf = (event: Event) =>
    event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  // Wouter handles clicks on its local links first, using the memory router.
  document.addEventListener('click', (event) => {
    const anchor = anchorOf(event);
    if (anchor && (anchor.origin !== location.origin || anchor.target || anchor.hasAttribute('download'))) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  for (const type of ['click', 'auxclick', 'contextmenu']) {
    document.addEventListener(type, (event) => {
      if (anchorOf(event)) event.preventDefault();
    });
  }
}
