export const ENROLLMENT_STATUSES = [
  'planned',
  'active',
  'completed',
  'cancelled',
] as const;
export const PROJECT_STATUSES = [
  'planned',
  'in_progress',
  'in_review',
  'completed',
  'on_hold',
  'cancelled',
] as const;
export const MILESTONE_STATUSES = [
  'planned',
  'in_progress',
  'in_review',
  'completed',
  'overdue',
  'cancelled',
] as const;

export type EnrollmentStatus = (typeof ENROLLMENT_STATUSES)[number];
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export interface SummaryEnrollmentFact {
  id: string;
  status: EnrollmentStatus;
}

export interface SummaryProjectFact {
  id: string;
  status: ProjectStatus;
  memberEnrollmentIds: string[];
  milestones: { status: MilestoneStatus; assigneeEnrollmentId?: string }[];
}

function countStatuses<T extends string>(
  values: T[],
  allowed: readonly T[]
): Record<T, number> {
  return Object.fromEntries(
    allowed.map((status) => [
      status,
      values.filter((value) => value === status).length,
    ])
  ) as Record<T, number>;
}

export function buildAnonymizedSummaryFacts(
  enrollments: SummaryEnrollmentFact[],
  allProjects: SummaryProjectFact[],
  period: { startDate: string | null; endDate: string | null }
) {
  const enrollmentIds = new Set(enrollments.map(({ id }) => id));
  const projects = allProjects.filter((project) =>
    project.memberEnrollmentIds.some((id) => enrollmentIds.has(id))
  );
  const visibleMilestoneStatuses = projects.flatMap((project) =>
    project.milestones
      .filter(
        (milestone) =>
          !milestone.assigneeEnrollmentId ||
          enrollmentIds.has(milestone.assigneeEnrollmentId)
      )
      .map(({ status }) => status)
  );

  return {
    period,
    participants: {
      total: enrollments.length,
      byStatus: countStatuses(
        enrollments.map(({ status }) => status),
        ENROLLMENT_STATUSES
      ),
    },
    projects: {
      total: projects.length,
      byStatus: countStatuses(
        projects.map(({ status }) => status),
        PROJECT_STATUSES
      ),
      visibleMemberships: projects.reduce(
        (total, project) =>
          total +
          project.memberEnrollmentIds.filter((id) => enrollmentIds.has(id)).length,
        0
      ),
      milestoneStatuses: countStatuses(
        visibleMilestoneStatuses,
        MILESTONE_STATUSES
      ),
    },
  };
}

export function resolveInternalChatEndpoint(
  endpointValue: string,
  allowedHosts: string[]
): string | null {
  try {
    const endpoint = new URL(endpointValue);
    const host = endpoint.hostname.toLowerCase();
    const localHttp =
      endpoint.protocol === 'http:' &&
      (host === 'localhost' || host === '127.0.0.1');
    if (
      (endpoint.protocol !== 'https:' && !localHttp) ||
      endpoint.username ||
      endpoint.password ||
      endpoint.search ||
      endpoint.hash ||
      !endpoint.pathname.endsWith('/chat/completions') ||
      !allowedHosts.some((allowedHost) => allowedHost.toLowerCase() === host)
    ) {
      return null;
    }
    return endpoint.toString();
  } catch {
    return null;
  }
}

export function formatUpstreamAiError(
  status: number,
  rawBody: string
): string {
  let detail = '';
  try {
    const parsed = JSON.parse(rawBody) as unknown;
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    if (
      typeof first === 'object' &&
      first !== null &&
      'error' in first &&
      typeof (first as { error?: unknown }).error === 'object' &&
      (first as { error?: unknown }).error !== null
    ) {
      const msg = ((first as { error: { message?: unknown } }).error).message;
      if (typeof msg === 'string' && msg.trim()) {
        detail = msg.trim().slice(0, 220);
      }
    }
  } catch {
    // ignore non-JSON body
  }

  if (status === 401 || status === 403) {
    return `Autentikasi AI ditolak (${status}). Periksa AI_API_KEY di Supabase Secrets.${detail ? ` (${detail})` : ''}`;
  }
  if (status === 429) {
    return `Batas kuota atau rate limit AI tercapai (${status}). Tunggu sebentar lalu coba lagi.${detail ? ` (${detail})` : ''}`;
  }
  if (status === 400 || status === 404) {
    return `Konfigurasi model atau endpoint AI tidak valid (${status}).${detail ? ` (${detail})` : ''}`;
  }
  return `Layanan AI mengembalikan status ${status}.${detail ? ` (${detail})` : ''}`;
}
