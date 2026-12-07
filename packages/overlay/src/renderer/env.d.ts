/// <reference types="vite/client" />

import type { OverlayApi } from '../main/preload';

declare global {
  interface Window {
    overlayApi: OverlayApi;
  }
}
