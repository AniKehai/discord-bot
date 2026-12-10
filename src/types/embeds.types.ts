export interface UserStatsEmbedData {
    discordId: string;
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
    isGuildMember: boolean;
    leaderboardOptIn: boolean;
    dailyWatchSeconds: number;
    weeklyWatchSeconds: number;
    monthlyWatchSeconds: number;
    allTimeWatchSeconds: number;
    dailyRank: number | null;
    weeklyRank: number | null;
    monthlyRank: number | null;
    allTimeRank: number | null;
}

export interface RankEmbedData {
    discordId: string;
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
    allTimeWatchSeconds: number;
    allTimeRank: number | null;
    level: number;
    exp: number;
    expInCurrentLevel: number;
    expToNextLevel: number;
}

export interface LeaderboardEmbedEntry {
    rank: number;
    discordId: string;
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
    watchSeconds: number;
}

export interface SiteEmbedData {
    key: string;
    displayName: string;
    domains: string[];
}
