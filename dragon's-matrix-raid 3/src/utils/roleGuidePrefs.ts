import { Role } from '../shared/types';

export type SkipRoleGuidesMap = Record<Role, boolean>;

const STORAGE_KEY = 'dmr_skip_role_guides_v1';

export const DEFAULT_SKIP_ROLE_GUIDES: SkipRoleGuidesMap = {
  MINER: false,
  ENGINEER: false,
  KNIGHT: false,
};

export function loadSkipRoleGuides(): SkipRoleGuidesMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SKIP_ROLE_GUIDES };
    const parsed = JSON.parse(raw) as Partial<Record<Role, unknown>>;
    return {
      MINER: Boolean(parsed.MINER),
      ENGINEER: Boolean(parsed.ENGINEER),
      KNIGHT: Boolean(parsed.KNIGHT),
    };
  } catch {
    return { ...DEFAULT_SKIP_ROLE_GUIDES };
  }
}

export function saveSkipRoleGuides(map: SkipRoleGuidesMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}
