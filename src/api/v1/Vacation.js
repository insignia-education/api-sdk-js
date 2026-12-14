export default class Vacation {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /**
     * Admin-only: the school vacation that pauses Zoom meeting creation and session reminders.
     * Resolves to { starts_at, ends_at, active, source: 'admin' | 'config', updated_by, updated_at }.
     */
    get() { return this.#client.get('/vacation'); }

    /**
     * Admin-only: set the vacation dates (inclusive, Y-m-d). endsAt must be on or after startsAt.
     * Overrides the dates in the API's config until cleared.
     *
     * Optional: lockTelegram (boolean) also locks the class Telegram groups running during the vacation to admins
     * only, and unlocks the ones it locked when the vacation ends; telegramExcludeChatIds (negative group ids, or
     * null for none) are the groups it leaves open. Left out, each keeps its current value.
     * get() then also reports lock_telegram, telegram_exclude_chat_ids and telegram_locked_chat_ids.
     */
    set({ startsAt, endsAt, lockTelegram, telegramExcludeChatIds } = {}) {
        const body = { starts_at: startsAt, ends_at: endsAt };
        if (lockTelegram !== undefined) body.lock_telegram = lockTelegram;
        if (telegramExcludeChatIds !== undefined) body.telegram_exclude_chat_ids = telegramExcludeChatIds;
        return this.#client.patch('/vacation', body);
    }

    /** Admin-only: turn vacation mode off, even inside the API config's default range. */
    clear() { return this.#client.del('/vacation'); }
}
