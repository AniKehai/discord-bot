import { z } from "zod";

const envSchema = z.object({
    TIER_WEBHOOK_SECRET: z.string().trim().optional(),
    DISCORD_BOT_TOKEN: z
        .string()
        .trim()
        .min(1, "DISCORD_BOT_TOKEN is required"),
    DISCORD_APPLICATION_ID: z
        .string()
        .trim()
        .min(1, "DISCORD_APPLICATION_ID is required"),
    DISCORD_GUILD_ID: z.string().trim().min(1, "DISCORD_GUILD_ID is required"),
    API_BASE_URL: z.url().nonempty({ error: "API_BASE_URL is required" }),
    BOT_API_KEY: z.string().trim().min(1, "BOT_API_KEY is required"),
    DAILY_LEADERBOARD_CHANNEL_ID: z
        .string()
        .trim()
        .min(1, "DAILY_LEADERBOARD_CHANNEL_ID is required"),
    WEEKLY_LEADERBOARD_CHANNEL_ID: z
        .string()
        .trim()
        .min(1, "WEEKLY_LEADERBOARD_CHANNEL_ID is required"),
    LEVELUP_CHANNEL_ID: z
        .string()
        .trim()
        .min(1, "LEVELUP_CHANNEL_ID is required"),
    WELCOME_CHANNEL_ID: z
        .string()
        .trim()
        .min(1, "WELCOME_CHANNEL_ID is required"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
    const tree = z.treeifyError(parsed.error);

    if (tree.properties) {
        for (const [key, field] of Object.entries(tree.properties)) {
            if (field?.errors.length) {
                console.error(`=> ${key}: ${field.errors.join(", ")}`);
            }
        }
    }

    process.exit(1);
}

export const env = parsed.data;
