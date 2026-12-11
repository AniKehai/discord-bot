import { resolve } from "node:path";
import { type APIRole, REST, Routes } from "discord.js";
import { env } from "../src/config/env";
import { DAYS_WATCHED_TIERS } from "../src/config/tiers";

const rest = new REST({ version: "10" }).setToken(env.DISCORD_BOT_TOKEN);

async function fetchGuildRoles(): Promise<APIRole[]> {
    return (await rest.get(
        Routes.guildRoles(env.DISCORD_GUILD_ID),
    )) as APIRole[];
}

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function syncTierIdsFile(
    updates: ReadonlyMap<string, string>,
): Promise<void> {
    if (updates.size === 0) {
        return;
    }

    const tiersPath = resolve(import.meta.dir, "../src/config/tiers.ts");
    let content = await Bun.file(tiersPath).text();

    for (const [roleName, newId] of updates) {
        const escaped = escapeRegExp(roleName);
        const forwardPattern = new RegExp(
            `(\\{[^{}]*?roleName:\\s*"${escaped}"[^{}]*?roleId:\\s*)(?:"[^"]*"|null)`,
            "s",
        );
        const reversePattern = new RegExp(
            `(\\{[^{}]*?roleId:\\s*)(?:"[^"]*"|null)([^{}]*?roleName:\\s*"${escaped}")`,
            "s",
        );

        if (forwardPattern.test(content)) {
            content = content.replace(forwardPattern, `$1"${newId}"`);
        } else if (reversePattern.test(content)) {
            content = content.replace(reversePattern, `$1"${newId}"$2`);
        }
    }

    await Bun.write(tiersPath, content);
    console.log(
        `\n[SYNCED]  Updated ${updates.size} role ID(s) in src/config/tiers.ts.`,
    );
}

const initialRoles = await fetchGuildRoles();
const rolesById = new Map<string, APIRole>(
    initialRoles.map((role) => [role.id, role]),
);
const rolesByName = new Map<string, APIRole>(
    initialRoles.map((role) => [role.name.toLowerCase(), role]),
);

console.log(`Verifying ${DAYS_WATCHED_TIERS.length} tier roles...\n`);

const resolvedIds: string[] = [];
const idUpdates = new Map<string, string>();

for (const tier of DAYS_WATCHED_TIERS) {
    const configuredId: string | null = tier.roleId;
    const matched =
        (configuredId ? rolesById.get(configuredId) : undefined) ??
        rolesByName.get(tier.roleName.toLowerCase());

    if (matched) {
        resolvedIds.push(matched.id);
        if (configuredId !== matched.id) {
            idUpdates.set(tier.roleName, matched.id);
        }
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

    resolvedIds.push(created.id);
    idUpdates.set(tier.roleName, created.id);
    console.log(
        `[CREATED] ${tier.roleName.padEnd(14)} -> ${created.id} (${tier.minDays}d)`,
    );
}

await syncTierIdsFile(idUpdates);

const latestRoles = await fetchGuildRoles();
const latestById = new Map<string, APIRole>(
    latestRoles.map((role) => [role.id, role]),
);

const orderedTierRoles: APIRole[] = [];
for (const id of resolvedIds) {
    const role = latestById.get(id);
    if (!role) {
        throw new Error(`Resolved role ${id} was not found after fetch.`);
    }
    orderedTierRoles.push(role);
}

let isSorted = true;
for (let i = 0; i < orderedTierRoles.length - 1; i++) {
    const lowerTier = orderedTierRoles[i];
    const higherTier = orderedTierRoles[i + 1];
    if (
        !lowerTier ||
        !higherTier ||
        higherTier.position <= lowerTier.position
    ) {
        isSorted = false;
        break;
    }
}

if (isSorted) {
    console.log(
        "\n[ORDER]   Roles are already ordered: Overlord (top) -> Villager (bottom).",
    );
} else {
    const botUser = (await rest.get(Routes.user())) as { id: string };
    const botMember = (await rest.get(
        Routes.guildMember(env.DISCORD_GUILD_ID, botUser.id),
    )) as { roles: string[] };

    const botMaxPosition = botMember.roles.reduce((maxPos, roleId) => {
        const pos = latestById.get(roleId)?.position ?? 0;
        return Math.max(maxPos, pos);
    }, 0);

    const anchorPosition = Math.max(
        1,
        Math.min(...orderedTierRoles.map((role) => role.position)),
    );
    const highestTargetPosition = anchorPosition + orderedTierRoles.length - 1;

    if (highestTargetPosition >= botMaxPosition) {
        throw new Error(
            `Bot role position (${botMaxPosition}) must be higher than ${highestTargetPosition}. Move the AniKehai bot role above Overlord in Server Settings -> Roles and re-run.`,
        );
    }

    const positionPayload = orderedTierRoles.map((role, index) => ({
        id: role.id,
        position: anchorPosition + index,
    }));

    await rest.patch(Routes.guildRoles(env.DISCORD_GUILD_ID), {
        body: positionPayload,
    });

    console.log(
        `\n[SORTED]  Reordered ${orderedTierRoles.length} roles (positions ${anchorPosition}..${highestTargetPosition}): Overlord (top) -> Villager (bottom).`,
    );
}
