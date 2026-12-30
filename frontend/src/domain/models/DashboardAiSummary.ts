export interface DashboardAiSummary {
  summary: string;
  scope: {
    periodId: string | null;
    periodName: string;
    rangeStart: string | null;
    rangeEnd: string | null;
    unitId: string | null;
    unitName: string;
    enrollmentStatus: string;
    participantCount: number;
  };
  sources: {
    participants: { id: string; label: string; unitName: string }[];
    projects: { id: string; title: string; unitName: string }[];
  };
}

export interface DashboardAiChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface GenerateDashboardAiSummaryInput {
  periodId: string | null;
  unitId: string | null;
  enrollmentStatus: string;
  question?: string;
  history?: DashboardAiChatMessage[];
}
