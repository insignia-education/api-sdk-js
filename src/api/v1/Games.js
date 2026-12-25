export default class Games {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /**
     * With no id: paginated list of the games the authenticated user hosts or plays in
     * (admins get every game). Pass search/page/perPage to filter and page it.
     * Write methods (create/edit/delete/restore) are teacher+ and, except for admins, host-only.
     */
    get(id = null, { search = null, page = null, perPage = null } = {}) {
        if (id) return this.#client.get(`/games/${id}`);
        return this.#client.get('/games', { search, page, per_page: perPage ?? 15 });
    }
    /** `data`: `{ title, type }` — type is `kahoot` or `jeopardy`. The creator becomes the host. */
    create(data)    { return this.#client.put('/games', data); }
    /** `data`: `{ title?, status?, allow_guests? }` — `allow_guests` lets non-logged users join through the share link; status is `draft`, `lobby`, `in_progress` or `finished`. A `kahoot` game only gets in progress through start(); moving a played game back to `lobby` clears its answers and scores. */
    edit(id, data)  { return this.#client.patch(`/games/${id}`, data); }
    delete(id)      { return this.#client.del(`/games/${id}`); }
    /** Undoes delete() — brings a soft-deleted game back. */
    restore(id)     { return this.#client.post(`/games/${id}/restore`); }

    /** Host and players of a game. */
    players(id)     { return this.#client.get(`/games/${id}/players`); }
    /** Takes a seat as a player — only while the game's status is `lobby`. */
    join(id)        { return this.#client.post(`/games/${id}/join`); }
    /** Host/admin only; hosts themselves can't be removed. By user id, so accounts only: removeSeat() also takes guests. */
    removePlayer(id, userId) { return this.#client.del(`/games/${id}/players/${userId}`); }

    /** Host/admin: takes any player out, guests included, by the seat's `id` in players() or state().players. Answers with the state, like the live-play actions. */
    removeSeat(id, playerId) { return this.#client.del(`/games/${id}/seats/${playerId}`); }

    /**
     * Live play (`kahoot` games). Screens poll `state` (about every 2s) and draw what it says; every action below
     * answers with that same state: `{ status, phase, is_host, question, question_number, question_count,
     * opens_in_ms, closes_in_ms, player_count, answer_count, option_counts, players, leaderboard, me }`.
     * `phase` is `question`, `reveal` or null; the correct option, `option_counts` and `leaderboard` only come once revealed.
     * `state` (not the actions) adds `share_token`, the link's token, and `join_code` for the logged-in host or player.
     */
    state(id)       { return this.#client.get(`/games/${id}/state`); }
    /** Host/admin: lobby -> first question. */
    start(id)       { return this.#client.post(`/games/${id}/start`); }
    /** Host/admin: closes the current question before its time is up. */
    reveal(id)      { return this.#client.post(`/games/${id}/reveal`); }
    /** Host/admin: from the reveal to the next question, or to the end after the last one. */
    next(id)        { return this.#client.post(`/games/${id}/next`); }
    /** Host/admin: ends the game now. */
    finish(id)      { return this.#client.post(`/games/${id}/finish`); }
    /** Player: one answer per question; `option` is the index in `question.options`. */
    answer(id, questionId, option) { return this.#client.post(`/games/${id}/answer`, { question_id: questionId, option }); }

    /** Host/admin only. Issues a new share token — the old link stops working; anyone already seated keeps their seat. */
    regenerateShare(id) { return this.#client.post(`/games/${id}/share/regenerate`); }

    /**
     * Public (no login): the game behind a typed `join_code`, as shared(token).get() plus its `share_token`.
     * A game only has a code while its status is `lobby` or `in_progress`; the host/admin sees it on get(id) and state(id).
     */
    findByCode(code) { return this.#client.get(`/games/code/${encodeURIComponent(code)}`); }

    /**
     * Share-link endpoints, keyed by the `share_token` only the host/admin sees on get(id).
     * `get` is public (no login): `{ id, title, type, status, allow_guests }`. `join` is for a logged-in
     * user. `guestJoin(name)` seats a non-logged user (host must have enabled `allow_guests`) and returns
     * a `guest_token`, which the other guest methods need: `guestState` and `guestAnswer` play the game (same state as
     * state()/answer()), `guestQuestions` lists the enabled questions once the game is over.
     */
    shared(token) {
        const client = this.#client;
        const base = `/games/shared/${token}`;
        return {
            get:            ()           => client.get(base),
            join:           ()           => client.post(`${base}/join`),
            guestJoin:      (name)       => client.post(`${base}/guest`, { name }),
            guestQuestions: (guestToken) => client.get(`${base}/questions`, { guest_token: guestToken }),
            guestState:     (guestToken) => client.get(`${base}/state`, { guest_token: guestToken }),
            guestAnswer:    (guestToken, questionId, option) => client.post(`${base}/answer`, { guest_token: guestToken, question_id: questionId, option }),
        };
    }

    /**
     * Hosts/admins get every question (answers included); players only the enabled ones,
     * without answers, and for a `kahoot` game only once it is finished. Kahoot data: `{ question, options: [{ text, is_correct }], points?, time_limit? }`;
     * Jeopardy data: `{ question, category, answer, points? }`. `enabled` toggles a question on/off.
     */
    questions(gameId) {
        const client = this.#client;
        const base = `/games/${gameId}/questions`;
        return {
            get:    ()          => client.get(base),
            create: (data)      => client.put(base, data),
            edit:   (id, data)  => client.patch(`${base}/${id}`, data),
            delete: (id)        => client.del(`${base}/${id}`),
            /** Undoes delete() — brings a soft-deleted question back. */
            restore: (id)       => client.post(`${base}/${id}/restore`),
        };
    }
}
