import { type APIRole, REST, Routes } from "discord.js";
import { env } from "../src/config/env";
import { DAYS_WATCHED_TIERS } from "../src/config/tiers";

const rest = new REST({ version: "10" }).setToken(env.DISCORD_BOT_TOKEN);

const existingRoles = (await rest.get(
    Routes.guildRoles(env.DISCORD_GUILD_ID),
)) as APIRole[];

const rolesById = new Map<string, APIRole>(
    existingRoles.map((role) => [role.id, role]),
);
const rolesByName = new Map<string, APIRole>(
    existingRoles.map((role) => [role.name.toLowerCase(), role]),
);

console.log(`Verifying ${DAYS_WATCHED_TIERS.length} tier roles...\n`);

for (const tier of DAYS_WATCHED_TIERS) {
    const matched =
        (tier.roleId !== null ? rolesById.get(tier.roleId) : undefined) ??
        rolesByName.get(tier.roleName.toLowerCase());

    if (matched) {
        console.log(
            `[OK]      ${tier.roleName.padEnd(14)} -> ${matched.id} (${tier.minDays}d)`,
        );
        continue;
    }

    const created = (await rest.post(Routes.guildRoles(env.DISCORD_GUILD_ID), {
        body: {
            name: tier.roleName,
            color: tier.color,
            hoist: false,
            mentionable: false,
        },
    })) as APIRole;

    console.log(
        `[CREATED] ${tier.roleName.padEnd(14)} -> ${created.id} (${tier.minDays}d)`,
    );
}

console.log(
    "\nReminder: Keep the bot's role above all 16 tier roles in Server Settings -> Roles.",
);
