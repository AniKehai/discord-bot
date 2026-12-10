# AniKehai Discord Bot

Discord bot for [AniKehai](https://anikehai.com) — tracks anime watch time, ranks, and leaderboards.

## Features

- **Watch time tracking** — Syncs watch time from AniKehai via cron jobs
- **Rank system** — Level/XP progression based on watch time
- **Leaderboards** — Daily, weekly, monthly, and all-time rankings
- **Per-user stats** — Detailed watch time breakdown with privacy controls

## Commands

| Command                 | Description                                                       |
| ----------------------- | ----------------------------------------------------------------- |
| `/ping`                 | Check bot and Discord gateway latency                             |
| `/rank [user]`          | View your (or another user's) rank, level, and XP progress        |
| `/stats [user]`         | View detailed watch time stats (daily/weekly/monthly/all-time)    |
| `/leaderboard [period]` | View leaderboard — `daily`, `weekly`, `monthly` (default: weekly) |
| `/sites`                | List supported anime streaming sites                              |

[MIT LICENSE](/LICENSE)
