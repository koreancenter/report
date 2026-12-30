/**
 * Centralized Report M localStorage key registry (`reportm_*`)
 * with safe, idempotent one-time migration from legacy prefixes
 * (`atelier_*`, `slideos_*`, `report_m_*`, `retro_*`).
 */

export const REPORTM_STORAGE_KEYS = {
  STUDIO_THEME: 'reportm_studio_theme',
  SLIDE_MARKDOWN: 'reportm_slide_markdown',
  SLIDE_TITLE: 'reportm_slide_title',
  SLIDE_THEME_ID: 'reportm_slide_theme_id',
  SLIDE_ACCENT_COLOR: 'reportm_slide_accent_color',
  SLIDE_TRANSITION_DURATION: 'reportm_slide_transition_duration',
  SLIDE_FONT_SET: 'reportm_slide_font_set',
  SLIDE_FONT_SCALE: 'reportm_slide_font_scale',
  EDGE_TO_EDGE: 'reportm_edge_to_edge',
  UI_FONT_SCALE: 'reportm_ui_font_scale',
  FLOATING_PANEL_POS: 'reportm_floating_panel_pos',
  FLOATING_PANEL_SIZE: 'reportm_floating_panel_size',
  FLOATING_PANEL_MINIMIZED: 'reportm_floating_panel_minimized',
  PANEL_DOCK_MODE: 'reportm_panel_dock_mode',
  DETACHED_PANELS: 'reportm_detached_panels_v1',
  WELCOME_COMPLETED: 'reportm_welcome_completed',
  HAS_SEEN_ONBOARDING: 'reportm_has_seen_onboarding',
  CUSTOM_THEMES: 'reportm_custom_themes',
  DECK_LIBRARY: 'reportm_deck_library_v1',
  DECK_LIBRARY_V2_JSON: 'reportm_deck_library_v2_json',
  ACTIVE_DECK_ID: 'reportm_active_deck_id_v1',
  VIEWER_ORIENTATION: 'reportm_viewer_orientation',
  MISSION_SECURITY_CONFIG: 'reportm_mission_security_config',
  USER_GALLERY_FALLBACK: 'reportm_user_gallery_fallback',
  VAULT_PIN_HASH: 'reportm_vault_pin_hash',
  VAULT_PIN_SALT: 'reportm_vault_pin_salt',
  VAULT_IS_LOCKED: 'reportm_vault_is_locked',
  VAULT_IS_LOGGED_OUT: 'reportm_vault_logged_out',
  VAULT_AUTO_LOCK: 'reportm_vault_auto_lock',
  VAULT_CIPHERTEXT: 'reportm_vault_ciphertext',
  VAULT_IV: 'reportm_vault_iv',
  LOCAL_ACCOUNT_PROFILE: 'reportm_local_account_profile',
} as const;

const LEGACY_TO_CANONICAL_ENTRIES: readonly (readonly [string, string])[] = [
  ['atelier_slide_markdown', REPORTM_STORAGE_KEYS.SLIDE_MARKDOWN],
  ['retro_slide_markdown', REPORTM_STORAGE_KEYS.SLIDE_MARKDOWN],
  ['atelier_slide_title', REPORTM_STORAGE_KEYS.SLIDE_TITLE],
  ['atelier_slide_theme_id', REPORTM_STORAGE_KEYS.SLIDE_THEME_ID],
  ['atelier_slide_accent_color', REPORTM_STORAGE_KEYS.SLIDE_ACCENT_COLOR],
  ['atelier_slide_transition_duration', REPORTM_STORAGE_KEYS.SLIDE_TRANSITION_DURATION],
  ['atelier_slide_font_set', REPORTM_STORAGE_KEYS.SLIDE_FONT_SET],
  ['atelier_edge_to_edge', REPORTM_STORAGE_KEYS.EDGE_TO_EDGE],
  ['slideos_ui_font_scale', REPORTM_STORAGE_KEYS.UI_FONT_SCALE],
  ['slideos_floating_panel_pos', REPORTM_STORAGE_KEYS.FLOATING_PANEL_POS],
  ['slideos_floating_panel_size', REPORTM_STORAGE_KEYS.FLOATING_PANEL_SIZE],
  ['slideos_floating_panel_minimized', REPORTM_STORAGE_KEYS.FLOATING_PANEL_MINIMIZED],
  ['slideos_panel_dock_mode', REPORTM_STORAGE_KEYS.PANEL_DOCK_MODE],
  ['slideos_detached_panels_v1', REPORTM_STORAGE_KEYS.DETACHED_PANELS],
  ['slideos_welcome_completed', REPORTM_STORAGE_KEYS.WELCOME_COMPLETED],
  ['atelier_has_seen_onboarding', REPORTM_STORAGE_KEYS.HAS_SEEN_ONBOARDING],
  ['atelier_custom_themes', REPORTM_STORAGE_KEYS.CUSTOM_THEMES],
  ['report_m_deck_library_v1', REPORTM_STORAGE_KEYS.DECK_LIBRARY],
  ['report_m_active_deck_id_v1', REPORTM_STORAGE_KEYS.ACTIVE_DECK_ID],
  ['slideos_mission_security_config', REPORTM_STORAGE_KEYS.MISSION_SECURITY_CONFIG],
  ['slideos_user_gallery_fallback', REPORTM_STORAGE_KEYS.USER_GALLERY_FALLBACK],
  ['atelier_vault_pin_hash', REPORTM_STORAGE_KEYS.VAULT_PIN_HASH],
  ['atelier_vault_pin_salt', REPORTM_STORAGE_KEYS.VAULT_PIN_SALT],
  ['atelier_vault_is_locked', REPORTM_STORAGE_KEYS.VAULT_IS_LOCKED],
  ['atelier_vault_logged_out', REPORTM_STORAGE_KEYS.VAULT_IS_LOGGED_OUT],
  ['atelier_vault_auto_lock', REPORTM_STORAGE_KEYS.VAULT_AUTO_LOCK],
  ['atelier_vault_ciphertext', REPORTM_STORAGE_KEYS.VAULT_CIPHERTEXT],
  ['atelier_vault_iv', REPORTM_STORAGE_KEYS.VAULT_IV],
  ['atelier_local_account_profile', REPORTM_STORAGE_KEYS.LOCAL_ACCOUNT_PROFILE],
];

/**
 * Migrates any existing legacy localStorage entries to canonical `reportm_*` keys
 * without overwriting newer data. Safe to call repeatedly.
 */
export function migrateLegacyStorageKeys(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    for (const [legacyKey, canonicalKey] of LEGACY_TO_CANONICAL_ENTRIES) {
      const legacyVal = window.localStorage.getItem(legacyKey);
      if (legacyVal !== null) {
        if (window.localStorage.getItem(canonicalKey) === null) {
          window.localStorage.setItem(canonicalKey, legacyVal);
        }
        window.localStorage.removeItem(legacyKey);
      }
    }
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}
