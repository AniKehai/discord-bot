export const EXP_PER_HOUR = 10;
export const SECONDS_PER_HOUR = 3600;
export const EXP_PER_SECOND = EXP_PER_HOUR / SECONDS_PER_HOUR;

export function calculateExp(watchSeconds: number): number {
    return Math.floor(watchSeconds / 360);
}

export function calculateLevel(exp: number): number {
    return Math.floor(Math.sqrt(exp / 10));
}

export function calculateExpForLevel(level: number): number {
    return level * level * 10;
}

export function calculateExpToNextLevel(exp: number): number {
    const currentLevel = calculateLevel(exp);
    const nextLevelExp = calculateExpForLevel(currentLevel + 1);
    return nextLevelExp - exp;
}

export interface ProgressInfo {
    exp: number;
    level: number;
    expInCurrentLevel: number;
    expToNextLevel: number;
    progressRatio: number;
}

export function getProgressInfo(watchSeconds: number): ProgressInfo {
    const exp = calculateExp(watchSeconds);
    const level = calculateLevel(exp);
    const currentLevelExp = calculateExpForLevel(level);
    const expInCurrentLevel = exp - currentLevelExp;
    const expToNextLevel = calculateExpToNextLevel(exp);
    const progressRatio =
        expToNextLevel > 0
            ? expInCurrentLevel / (expInCurrentLevel + expToNextLevel)
            : 1;

    return {
        exp,
        level,
        expInCurrentLevel,
        expToNextLevel,
        progressRatio,
    };
}

export function formatWatchTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
        return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
}

export function formatDaysWatched(seconds: number): string {
    const days = seconds / 86400;
    if (days >= 1) {
        return `${days.toFixed(1)} days`;
    }
    const hours = seconds / 3600;
    return `${hours.toFixed(1)} hours`;
}

const PROGRESS_BAR_LENGTH = 20;
const PROGRESS_FILLED = "█";
const PROGRESS_EMPTY = "░";

export function buildAsciiProgressBar(
    progressRatio: number,
    length: number = PROGRESS_BAR_LENGTH,
): string {
    const clampedRatio = Math.max(0, Math.min(1, progressRatio));
    const filledCount = Math.round(clampedRatio * length);
    const emptyCount = length - filledCount;

    return `${PROGRESS_FILLED.repeat(filledCount)}${PROGRESS_EMPTY.repeat(emptyCount)}`;
}

export function buildProgressBarWithStats(watchSeconds: number): string {
    const info = getProgressInfo(watchSeconds);
    const bar = buildAsciiProgressBar(info.progressRatio);
    const percent = Math.round(info.progressRatio * 100);

    return (
        `Level ${info.level} | ${bar} ${percent}% | ` +
        `${info.expInCurrentLevel}/${info.expInCurrentLevel + info.expToNextLevel} EXP | ` +
        `${formatWatchTime(watchSeconds)} watched`
    );
}
