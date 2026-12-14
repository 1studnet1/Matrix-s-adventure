import { DEFAULT_ROLE_SKINS, ROLE_SKINS, Role, RoleSkinsMap } from '../shared/types';

const STORAGE_KEY = 'dmr_role_skins_v1';

export function loadRoleSkins(): RoleSkinsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ROLE_SKINS };
    const parsed = JSON.parse(raw) as Partial<Record<Role, unknown>>;
    const result: RoleSkinsMap = { ...DEFAULT_ROLE_SKINS };
    for (const role of ['MINER', 'ENGINEER', 'KNIGHT'] as Role[]) {
      const candidate = parsed[role];
      if (
        typeof candidate === 'string' &&
        ROLE_SKINS[role].some((s) => s.id === candidate)
      ) {
        result[role] = candidate;
      }
    }
    return result;
  } catch {
    return { ...DEFAULT_ROLE_SKINS };
  }
}

export function saveRoleSkins(skins: RoleSkinsMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(skins));
  } catch {
    // ignore storage errors
  }
}
