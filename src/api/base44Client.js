import { createClient } from '@base44/sdk';
import { appParams } from '@/lib/app-params';
import { isLocalMode, localClient } from '@/lib/localBackend';

const { appId, token, functionsVersion, appBaseUrl } = appParams;

// No Base44 app id: run fully in the browser on the local backend.
export const base44 = isLocalMode
  ? localClient
  : createClient({
      appId,
      token,
      functionsVersion,
      serverUrl: '',
      appBaseUrl,
    });
