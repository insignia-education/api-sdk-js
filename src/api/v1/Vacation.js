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
     */
    set({ startsAt, endsAt } = {}) {
        return this.#client.patch('/vacation', { starts_at: startsAt, ends_at: endsAt });
    }

    /** Admin-only: turn vacation mode off, even inside the API config's default range. */
    clear() { return this.#client.del('/vacation'); }
}
