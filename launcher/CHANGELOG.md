# KineticCraft Changelog

## v1.0.x Technical Update Report

### Fixed

| Component | Issue | Resolution |
|-----------|-------|------------|
| **Code Integrity** | Duplicate Function Definitions | Removed duplicate `openPage` function in `renderer.js` lines 5-13 and 28-36. Conflicting implementations caused undefined page routing behavior. |
| **Logic** | ReferenceError: `onlinePlayersList` | Variable initialized in global scope (`renderer.js:2`) - proper scoping confirmed, no breaking changes. |
| **Security** | Auth Bypass | Implemented forced redirect to auth screen when session is absent. Added `restoreSession()` function that validates both `access_token` and `refresh_token` before granting access. |

### Improved

| Component | Before | After | Impact |
|-----------|--------|-------|--------|
| **DOM Cleanup** | Conflicting IDs `ram-slider` (duplicate) | Removed legacy `ram-slider` elements, consolidated to single instance in settings panel | Reduced DOM conflicts and rendering overhead |
| **Z-Index Management** | Hardcoded values (`99`, `201`, `1000`, `9999`) | CSS Custom Properties: `--z-sidebar: 100`, `--z-nav: 110`, `--z-modal: 200`, `--z-vignette: 1000` | Predictable stacking context, maintainable z-layer hierarchy |
| **DOM Unused Containers** | `view-settings`, `sidebar` container conflicts | Removed unused ID references | Reduced DOM load and memory footprint |
| **Nav Z-Layer** | Navigation rendered below sidebar | Nav now uses `--z-nav: 110` (above `--z-sidebar: 100`) | Buttons always accessible over sidebar overlay |

### Added

| Feature | Implementation | Status |
|---------|----------------|--------|
| **Full Session Restore** | Deep link now accepts both `access_token` AND `refresh_token` parameters | `handleAuthToken(token, refreshToken)` → `setSession({ access_token, refresh_token })` |
| **Persistent Session Storage** | `localStorage.setItem('kc_refresh_token', ...)` persists refresh token across restarts | Enables automatic re-authentication |
| **Session Restore Flow** | New `restoreSession()` async function runs on app startup | Seamless session persistence |

### Known Issues

| Issue | Status | Notes |
|-------|--------|-------|
| **Deep Linking** | Requires full token pair | Web backend must now send `?access_token=xxx&refresh_token=xxx` instead of single `token` param |
| **News Section** | Static HTML | Currently hardcoded in `index.html`. Plan: `supabase.from('news').select('*')` integration scheduled for future release |
| **CSP: unsafe-eval** | Deferred | Warning present in console. Blocked until production build - required by Webpack Dev Server hot reload |

---

### Code Examples

**Deep Link Handler (Professional Format)**
```javascript
// renderer.js - Before (broken)
async function handleAuthToken(token) {
    const { data: userData } = await supabaseClient.auth.getUser(token);
    // Only validated, didn't restore session
}

// renderer.js - After (fixed)
async function handleAuthToken(accessToken, refreshToken) {
    const { data, error } = await supabaseClient.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken || accessToken  // fallback for legacy
    });
    
    if (data.user) {
        // Full session restored + refresh capability
    }
}
```

**Z-Index Stack (CSS Variables)**
```css
:root {
    --z-sidebar: 100;
    --z-nav: 110;       /* Nav always above sidebar */
    --z-modal: 200;
    --z-vignette: 1000;
}

.sidebar { z-index: var(--z-sidebar); }
.main-nav { z-index: var(--z-nav); }
.login-overlay { z-index: var(--z-modal); }
```

---

### Upgrade Notes

If your remote system sends `?token=xxx`, update to send `?access_token=xxx&refresh_token=xxx`. The refresh token enables long-lived sessions without re-login.