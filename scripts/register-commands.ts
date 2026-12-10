import { REST, Routes } from "discord.js";
import { commands } from "../src/commands";
import { env } from "../src/config/env";

const rest = new REST({ version: "10" }).setToken(env.DISCORD_BOT_TOKEN);
const payload = commands.map((command) => command.data.toJSON());

console.log(`Registering ${payload.length} guild command(s)...`);

await rest.put(
    Routes.applicationGuildCommands(
        env.DISCORD_APPLICATION_ID,
        env.DISCORD_GUILD_ID,
    ),
    { body: payload },
);

for (const command of commands) {
    console.log(`  /${command.data.name}`);
}

console.log("Done!");
