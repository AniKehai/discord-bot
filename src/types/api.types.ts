export interface Site {
    key: string;
    displayName: string;
    domains: string[];
}

export interface SitesResponse {
    sites: Site[];
}

export interface TierPromotion {
    discordId: string;
    seconds: number;
}
export interface WatchTimeMember {
    discordId: string;
    allTimeWatchSeconds: number;
}

export interface WatchTimeResponse {
    members: WatchTimeMember[];
}

export interface ReconcileResponse {
    success: boolean;
    updated: number;
}

export interface MemberSyncPayload {
    discordId: string;
    isGuildMember: boolean;
    username?: string;
    globalName?: string | null;
    avatarHash?: string | null;
}

export interface UserPeriodStat {
    periodKey: string;
    watchSeconds: number;
    rank: number | null;
}

export interface UserStatsData {
    user: {
        discordId: string;
        username: string;
        globalName: string | null;
        avatarUrl: string | null;
    };
    isGuildMember: boolean;
    leaderboardOptIn: boolean;
    stats: {
        daily: UserPeriodStat;
        weekly: UserPeriodStat;
        monthly: UserPeriodStat;
        allTime: UserPeriodStat;
    };
}

export interface LeaderboardEntry {
    discordId: string;
    username: string;
    globalName: string | null;
    avatarHash: string | null;
    watchSeconds: number;
    rank: number;
}

export interface LeaderboardResponse {
    period: string;
    periodKey: string;
    entries: LeaderboardEntry[];
}

export type ApiResult<T> =
    | { ok: true; data: T }
    | { ok: false; error: string; status: number };
