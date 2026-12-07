export type WeekLog = { className: string; concise: boolean; phrase: boolean; notes: string };
export type Check = { id: string; person: string; ranLonger: boolean; notes: string };
export type Presentation = { id: string; date: string; className: string; partner: string; planned: number | null; estimate: number | null; estimator: string; notes: string };
export type Reason = { id: string; quarter: string; person: string; follow: string; hesitate: string; theme: string };
export type State = { weeks: Record<string, WeekLog>; checks: Check[]; presentations: Presentation[]; reasons: Reason[] };
export type Summary = {
  weeksLogged: number; weeksConcise: number; checksDone: number; checksNoDifference: number;
  shares: { date: string; estimate: number }[]; inRange: number;
  peopleAsked: number; themesAtThree: number; updatedAt: string | null;
};
export const EMPTY: State = { weeks: {}, checks: [], presentations: [], reasons: [] };
export const WINTER_WEEKS = ["2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25", "2027-02-01", "2027-02-08", "2027-02-15", "2027-02-22", "2027-03-01", "2027-03-08"];
