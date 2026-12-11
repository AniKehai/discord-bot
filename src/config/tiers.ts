export interface TierConfig {
    minDays: number;
    roleName: string;
    color: number;
    roleId: string | null;
}

export const DAYS_WATCHED_TIERS: readonly TierConfig[] = [
    {
        minDays: 0,
        roleName: "Villager",
        color: 11050897,
        roleId: "1579587725567328317",
    },
    {
        minDays: 1,
        roleName: "Peasant",
        color: 12753761,
        roleId: "1579587728360865957",
    },
    {
        minDays: 2,
        roleName: "Squire",
        color: 6857589,
        roleId: "1579587730592104621",
    },
    {
        minDays: 3,
        roleName: "Scout",
        color: 3050350,
        roleId: "1579587733326659616",
    },
    {
        minDays: 5,
        roleName: "Mercenary",
        color: 12086069,
        roleId: "1579587736317468846",
    },
    {
        minDays: 8,
        roleName: "Warrior",
        color: 5997745,
        roleId: "1579587738385129583",
    },
    {
        minDays: 12,
        roleName: "Knight",
        color: 3895029,
        roleId: "1579587741057024254",
    },
    {
        minDays: 20,
        roleName: "Spellblade",
        color: 6185166,
        roleId: "1579587743741386825",
    },
    {
        minDays: 35,
        roleName: "Shadow Rogue",
        color: 7166330,
        roleId: "1579587745922293942",
    },
    {
        minDays: 55,
        roleName: "Paladin",
        color: 15124327,
        roleId: "1579587748421959800",
    },
    {
        minDays: 80,
        roleName: "Necromancer",
        color: 1482885,
        roleId: "1579587750720704583",
    },
    {
        minDays: 110,
        roleName: "Archmage",
        color: 9060348,
        roleId: "1579587752859668663",
    },
    {
        minDays: 150,
        roleName: "Warlord",
        color: 13183530,
        roleId: "1579587755959259196",
    },
    {
        minDays: 200,
        roleName: "Demon King",
        color: 10228824,
        roleId: "1579587758383571054",
    },
    {
        minDays: 250,
        roleName: "Ascendant",
        color: 7532509,
        roleId: "1579587762317697054",
    },
    {
        minDays: 300,
        roleName: "Overlord",
        color: 16752412,
        roleId: "1580886302239363103",
    },
] as const;

export function getTierForDays(days: number): TierConfig | null {
    let matchedTier: TierConfig | null = null;
    for (const tier of DAYS_WATCHED_TIERS) {
        if (days >= tier.minDays) {
            matchedTier = tier;
        } else {
            break;
        }
    }
    return matchedTier;
}

export function getNextTier(days: number): TierConfig | null {
    for (const tier of DAYS_WATCHED_TIERS) {
        if (days < tier.minDays) {
            return tier;
        }
    }
    return null;
}

export const TIER_ROLE_NAMES: readonly string[] = DAYS_WATCHED_TIERS.map(
    (tier) => tier.roleName,
);
