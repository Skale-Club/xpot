import { QueryClient, type QueryFunctionContext } from '@tanstack/react-query';
import { PRINT_PREVIEW_CATALOG_PATH } from '@shared/printProduction';
import { teamPeriodSince, type TeamActivityResponse } from '@shared/teamActivity';
import type { TagListItem } from '@shared/tagsApi';
import type { DashboardResponse, EnrichedSalesVisit, SalesLead, XpotMeResponse } from '@/pages/xpot/types';

type Screen = 'visits' | 'tags-pieces' | 'admin-overview';
type State = 'populated' | 'empty' | 'loading';
export type PreviewState = { screen: Screen | null; state: State; path: string };

export function previewState(scenario: string | null): PreviewState {
  const state = scenario?.endsWith('-empty') ? 'empty' : scenario?.endsWith('-loading') ? 'loading' : 'populated';
  const screen = scenario?.replace(/-(empty|loading)$/, '');
  if (screen === 'visits') return { screen, state, path: '/dashboard/history' };
  if (screen === 'tags-pieces') return { screen, state, path: '/tags/pieces' };
  if (screen === 'admin-overview') return { screen, state, path: '/admin/work/overview' };
  return { screen: null, state, path: '/ui-explorer/preview.html' };
}

const sampleDate = new Date('2026-11-18T14:30:00Z');
const someone = { id: 31, displayName: 'Avery Rivera' };
const people = [someone, { id: 32, displayName: 'Taylor Cooper' }];
const shops = ['North Alder Café', 'Juniper Barber Studio', 'Maple Row Dental'];

function viewer(isAdmin: boolean): XpotMeResponse {
  return {
    user: { id: 'fixture-user', email: 'avery@example.com', firstName: 'Avery', lastName: 'Rivera', isAdmin },
    rep: { ...someone, role: isAdmin ? 'admin' : 'rep', modules: ['visits', 'tags'], isActive: true },
    organizations: [
      { id: 11, name: 'Harbor Field Team', slug: 'fixture-team', isActive: true, membershipRole: 'member' },
    ],
    activeVisit: null,
  };
}

function lead(index: number): SalesLead {
  return {
    id: 51 + index,
    organizationId: 11,
    name: shops[index],
    legalName: null,
    website: null,
    phone: null,
    email: null,
    industry: null,
    socialUrls: [],
    photos: [],
    source: 'manual',
    status: 'active',
    ownerRepId: someone.id,
    territoryName: null,
    ghlContactId: null,
    ghlCompanyId: null,
    lastVisitAt: sampleDate,
    nextVisitDueAt: null,
    notes: null,
    xphereRef: null,
    googlePlaceId: null,
    createdAt: sampleDate,
    updatedAt: sampleDate,
  };
}

const visitStatuses = ['sale_made', 'follow_up', 'completed'] as const;
export const visits: EnrichedSalesVisit[] = visitStatuses.map((status, index) => {
  const checkedInAt = new Date(sampleDate.getTime() - index * 86_400_000);
  const durationSeconds = 1080 + index * 300;
  return {
    id: 71 + index,
    repId: someone.id,
    leadId: 51 + index,
    lead: lead(index),
    locationId: null,
    status,
    scheduledAt: checkedInAt,
    checkedInAt,
    checkedOutAt: new Date(checkedInAt.getTime() + durationSeconds * 1000),
    expiredAt: null,
    durationSeconds,
    checkInLat: null,
    checkInLng: null,
    checkOutLat: null,
    checkOutLng: null,
    distanceFromTargetMeters: index === 1 ? null : 17,
    gpsAccuracyMeters: index === 1 ? null : 13,
    validationStatus: index === 1 ? 'manual_override' : 'valid',
    manualOverrideReason: index === 1 ? 'Met at the rear entrance.' : null,
    source: 'mobile',
    createdAt: checkedInAt,
    updatedAt: checkedInAt,
    visitSales: index === 0 ? { transactions: 1, pieces: 2, totalCents: 9500 } : undefined,
  };
});

const tagStates = [
  { status: 'active', nfcStatus: 'programmed', productType: 'small_stand', face: 'google_review' },
  { status: 'assigned', nfcStatus: 'not_programmed', productType: 'small_sign', face: 'instagram' },
  { status: 'inventory', nfcStatus: 'not_programmed', productType: 'small_plate', face: 'none' },
] as const;

const tags: TagListItem[] = tagStates.map((item, index) => ({
  ...item,
  id: 'fixture-piece-' + index,
  publicCode: ['XP-DEMO-01', 'XP-DEMO-02', 'XP-DEMO-03'][index],
  serialNumber: 101 + index,
  salesProductId: null,
  acquisitionCostCents: null,
  ownFace: null,
  stockStatus: 'with_rep',
  ownershipType: 'consignment',
  custodianRepId: someone.id,
  internalUseNote: null,
  label: index < 2 ? shops[index] : 'Counter plate',
  destinationType: index < 2 ? item.face : null,
  destinationUrl: null,
  leadId: index < 2 ? 51 + index : null,
  leadName: index < 2 ? shops[index] : null,
  organizationId: 11,
  repId: someone.id,
  repName: someone.displayName,
  kitId: null,
  kitCode: null,
  batchId: null,
  batchCode: null,
  qrInteractions: index === 0 ? 23 : 0,
  nfcInteractions: index === 0 ? 11 : 0,
  lastInteractionAt: index === 0 ? sampleDate.toISOString() : null,
  activatedAt: index === 0 ? sampleDate.toISOString() : null,
  soldAt: index === 0 ? sampleDate.toISOString() : null,
  saleId: index === 0 ? 81 : null,
  soldPriceCents: index === 0 ? 9500 : null,
  printJobStatus: null,
  lastInventoryScanAt: null,
  createdAt: sampleDate.toISOString(),
}));

const dashboard: DashboardResponse = {
  metrics: {
    visitsToday: 0, completedVisitsToday: 0, remainingVisitsToday: 0, completedVisits: 0, activeVisit: null,
    openOpportunities: 0, pipelineValue: 0, pendingTasks: 0, tasksToday: 0, overdueTasks: 0, assignedLeads: 0,
  },
  visitActivityDaily: [],
  recentVisits: [],
  openOpportunities: [],
  pendingTasks: [],
  tasksToday: [],
  overdueTasks: [],
};

function activity(since: string, empty: boolean): TeamActivityResponse {
  const reps = empty ? [] : [
    { repId: 31, displayName: people[0].displayName, role: 'rep', visits: 8, finishedVisits: 7, locationExceptions: 1, salesCount: 3, salesTotalCents: 28500, lastActivityAt: sampleDate.toISOString() },
    { repId: 32, displayName: people[1].displayName, role: 'rep', visits: 4, finishedVisits: 4, locationExceptions: 0, salesCount: 1, salesTotalCents: 7500, lastActivityAt: sampleDate.toISOString() },
  ];
  return {
    since,
    metrics: {
      activeReps: reps.length, currency: 'USD', visits: empty ? 0 : 12, finishedVisits: empty ? 0 : 11,
      locationExceptions: empty ? 0 : 1, salesCount: empty ? 0 : 4, salesTotalCents: empty ? 0 : 36000,
      visitsInProgress: empty ? 0 : 1, openOpportunities: empty ? 0 : 5, pipelineValue: empty ? 0 : 1840,
      pendingTasks: empty ? 0 : 3,
    },
    reps,
  };
}

const previewCatalog = { models: [], batches: {} };
const wholesale = { code: null, url: null };

function loading(pathname: string, preview: PreviewState) {
  return preview.state === 'loading' && (
    (preview.screen === 'visits' && pathname === '/api/xpot/visits') ||
    (preview.screen === 'tags-pieces' && pathname === '/api/xpot/tags') ||
    (preview.screen === 'admin-overview' && pathname === '/api/xpot/team-results')
  );
}

function pending(signal?: AbortSignal | null): Promise<never> {
  return new Promise((_, reject) => {
    if (signal?.aborted) reject(signal.reason);
    else signal?.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
}

function readFixture(url: URL, preview: PreviewState): unknown {
  const { pathname, searchParams } = url;
  const empty = preview.state === 'empty';
  if (pathname === '/api/xpot/me') return viewer(preview.screen === 'admin-overview');
  if (pathname === '/api/xpot/dashboard') return dashboard;
  if (pathname === '/api/xpot/admin/reps') return people;
  if (pathname === '/api/xpot/visits') return empty ? [] : visits;
  if (pathname === '/api/xpot/team-results') return activity(searchParams.get('since') ?? '', empty);
  if (pathname === '/api/xpot/tags') {
    const leadId = searchParams.get('leadId');
    return empty ? [] : tags.filter((tag) => !leadId || String(tag.leadId) === leadId);
  }
  if (pathname === '/api/xpot/wholesale') return wholesale;
  if (pathname === PRINT_PREVIEW_CATALOG_PATH) return previewCatalog;
  if (/^\/api\/xpot\/visits\/(?:71|72|73)\/actions$/.test(pathname)) return [];
  return undefined;
}

export function mockPreviewFetch(preview: PreviewState): typeof fetch {
  return async (input, init) => {
    const pathname = input instanceof Request ? input.url : String(input);
    const method = init?.method ?? (input instanceof Request ? input.method : 'GET');
    const url = new URL(pathname, window.location.origin);
    if (method.toUpperCase() === 'GET' && url.origin === window.location.origin) {
      if (loading(url.pathname, preview)) return pending(init?.signal);
      const value = readFixture(url, preview);
      if (value !== undefined) return Response.json(value);
    }
    return Response.json({ message: 'This action is disabled in UI Explorer.' }, { status: 403 });
  };
}

export function createPreviewClient(preview: PreviewState) {
  const queryFn = async ({ queryKey, signal }: QueryFunctionContext) => {
    const url = new URL(queryKey.join('/'), window.location.origin);
    if (loading(url.pathname, preview)) return pending(signal);
    const value = readFixture(url, preview);
    if (value === undefined) throw new Error('This query is disabled in UI Explorer.');
    return value;
  };
  const client = new QueryClient({
    defaultOptions: {
      queries: { queryFn, staleTime: Infinity, retry: false, refetchOnMount: false, refetchOnReconnect: false, refetchOnWindowFocus: false },
      mutations: { retry: false },
    },
  });
  client.setQueryData(['/api/xpot/me'], viewer(preview.screen === 'admin-overview'));
  client.setQueryData(['/api/xpot/dashboard'], dashboard);
  client.setQueryData(['/api/xpot/wholesale'], wholesale);
  client.setQueryData(['print-preview-catalog'], previewCatalog);
  if (preview.state !== 'loading') {
    const empty = preview.state === 'empty';
    const since = teamPeriodSince('30').toISOString();
    client.setQueryData(['/api/xpot/visits'], empty ? [] : visits);
    client.setQueryData(['tags', 'list', null, null], empty ? [] : tags);
    client.setQueryData([`/api/xpot/team-results?since=${encodeURIComponent(since)}`], activity(since, empty));
  }
  return client;
}
