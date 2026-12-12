export interface UserStatsEmbedData {
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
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
    username: string;
    globalName: string | null;
    avatarUrl: string | null;
    allTimeWatchSeconds: number;
    allTimeRank: number | null;
}
