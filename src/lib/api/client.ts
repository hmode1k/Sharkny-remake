// The one place that decides which API implementation the UI uses.
// Components never import mock.ts or supabase.ts directly: they call getApi() (usually through hooks).
import type { SharknyApi } from './index';
import { mockApi } from './mock';

export function getApi(): SharknyApi {
  // The real implementation (supabase.ts) will be chosen here when NEXT_PUBLIC_USE_MOCKS=false.
  return mockApi;
}
