/**
 * The announcement bar of the website and of the dashboard. As written: { id, message: { es, en, pt }, link_label,
 * link_url, on_site, on_dashboard, enabled, starts_at, ends_at }. As shown: { id, message, link: { url, label } | null }.
 */
export default class SiteAlerts {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /** What the visitor has to see now. place: 'site' | 'dashboard'. A session, if there is one, leaves out what they closed. */
    visible(place, lang) { return this.#client.get('/site-alerts', { place, lang }); }
    /** action: 'snooze' (a day) | 'close' (for good). Resolves to { saved }: false without a session, for the browser to remember it. */
    answer(id, action)   { return this.#client.post(`/site-alerts/${id}/answer`, { action }); }

    // Staff
    getAll()             { return this.#client.get('/admin/site-alerts'); }
    create(data)         { return this.#client.put('/admin/site-alerts', data); }
    edit(id, data)       { return this.#client.patch(`/admin/site-alerts/${id}`, data); }
    delete(id)           { return this.#client.del(`/admin/site-alerts/${id}`); }
}
