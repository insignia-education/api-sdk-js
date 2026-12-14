export default class Telegram {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /** Admin-only: whether the shared Telegram account used for group creation is logged in. */
    status() { return this.#client.get('/telegram/status'); }

    /** Admin-only: starts (or continues) a QR-code login. May return { needs_password: true } if the account has 2FA — call password() next. */
    qrLogin() { return this.#client.post('/telegram/qr-login'); }

    /** Admin-only: completes a QR login that's waiting on the account's cloud (2FA) password. */
    password(password) { return this.#client.post('/telegram/password', { password }); }

    /** Admin-only: current webhook registration for the main bot (account linking + notifications). */
    webhookStatus() { return this.#client.get('/telegram/webhook'); }

    /** Admin-only: (re)registers this API's /webhooks/telegram endpoint with Telegram. Idempotent. */
    setWebhook() { return this.#client.post('/telegram/webhook'); }

    /**
     * Admin-only: the class groups a lock would touch, one row per group: by default the groups of
     * the course dates running now. `chatIds` replaces that set with exactly those groups and
     * `excludeChatIds` leaves groups out (both negative Telegram chat ids).
     */
    groupsLockPreview({ chatIds = null, excludeChatIds = null } = {}) {
        const qs = new URLSearchParams();
        (chatIds ?? []).forEach(id => qs.append('chat_ids[]', id));
        (excludeChatIds ?? []).forEach(id => qs.append('exclude_chat_ids[]', id));
        const query = qs.toString();
        return this.#client.get('/telegram/groups/lock-preview' + (query ? '?' + query : ''));
    }

    /** Admin-only: locks the groups so only admins can post, saving their member permissions. Same filters as groupsLockPreview(). */
    lockGroups({ chatIds = null, excludeChatIds = null } = {}) {
        return this.#client.post('/telegram/groups/lock', groupFilters(chatIds, excludeChatIds));
    }

    /** Admin-only: restores the saved member permissions of every locked group, or only `chatIds`. */
    unlockGroups({ chatIds = null, excludeChatIds = null } = {}) {
        return this.#client.post('/telegram/groups/unlock', groupFilters(chatIds, excludeChatIds));
    }
}

function groupFilters(chatIds, excludeChatIds) {
    const body = {};
    if (chatIds) body.chat_ids = chatIds;
    if (excludeChatIds) body.exclude_chat_ids = excludeChatIds;
    return body;
}
