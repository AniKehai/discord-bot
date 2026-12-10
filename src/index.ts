import { Client, GatewayIntentBits, Partials } from "discord.js";
import { env } from "./config/env";
import { stopCronJobs } from "./cron";
import { registerEvents } from "./events";

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
    partials: [Partials.GuildMember],
});

registerEvents(client);

async function shutdown(signal: string): Promise<void> {
    console.log(`Received ${signal}, shutting down...`);
    stopCronJobs();
    await client.destroy();
    process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));

await client.login(env.DISCORD_BOT_TOKEN);
