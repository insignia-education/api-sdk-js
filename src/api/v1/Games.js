export default class Games {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /**
     * With no id: paginated list of the games the authenticated user hosts or plays in, plus the ones waiting for
     * players in their courses (admins get every game); `joined` says whether they have a seat.
     * Pass search/courseDateId/page/perPage to filter and page it.
     * Write methods (create/edit/delete/restore) are teacher+ and, except for admins, host-only.
     */
    get(id = null, { search = null, courseDateId = null, page = null, perPage = null } = {}) {
        if (id) return this.#client.get(`/games/${id}`);
        return this.#client.get('/games', { search, course_date_id: courseDateId, page, per_page: perPage ?? 15 });
    }
    /** `data`: `{ title, type }` — type is `kahoot` or `jeopardy`. The creator becomes the host. */
    create(data)    { return this.#client.put('/games', data); }
    /** `data`: `{ title?, status?, allow_guests?, teams?, course_date_id? }` — `allow_guests` lets non-logged users join through the share link; status is `draft`, `lobby`, `in_progress` or `finished`. `teams` is 0 (none) or 2-6, not while in progress; `course_date_id` puts the game in front of that group's students and takes its teacher or an admin. A game only gets in progress through start(); moving a played game back to `lobby` clears its answers and scores. */
    edit(id, data)  { return this.#client.patch(`/games/${id}`, data); }
    delete(id)      { return this.#client.del(`/games/${id}`); }
    /** Undoes delete() — brings a soft-deleted game back. */
    restore(id)     { return this.#client.post(`/games/${id}/restore`); }
    /** Host/admin: a draft with the same questions and settings, without players or course. Pass `title` to rename the copy. */
    duplicate(id, { title = null } = {}) { return this.#client.post(`/games/${id}/duplicate`, { title }); }
    /** Host/admin: results of each time the game was played to the end, newest first: `[{ created_at, player_count, leaderboard, teams, questions: [{ question, category, answer_count, correct_count }] }]`. */
    runs(id)        { return this.#client.get(`/games/${id}/runs`); }

    /** Host and players of a game. */
    players(id)     { return this.#client.get(`/games/${id}/players`); }
    /** Takes a seat as a player — only while the game's status is `lobby`. */
    join(id)        { return this.#client.post(`/games/${id}/join`); }
    /** Host/admin only; hosts themselves can't be removed. By user id, so accounts only: removeSeat() also takes guests. */
    removePlayer(id, userId) { return this.#client.del(`/games/${id}/players/${userId}`); }

    /** Host/admin: takes any player out, guests included, by the seat's `id` in players() or state().players. Answers with the state, like the live-play actions. */
    removeSeat(id, playerId) { return this.#client.del(`/games/${id}/seats/${playerId}`); }

    /**
     * Live play. Screens poll `state` (about every 2s) and draw what it says; every action below
     * answers with that same state: `{ status, phase, is_host, question, question_number, question_count,
     * opens_in_ms, closes_in_ms, player_count, answer_count, option_counts, players, leaderboard, team_count, teams, me }`.
     * `phase` is `question`, `reveal` or null; the correct option, `option_counts` and `leaderboard` only come once revealed.
     * A `jeopardy` game goes start -> `board` (phase null) -> pick -> `question` -> buzz -> `buzzed` -> judge -> `reveal` -> next -> board,
     * and adds `board: [{ category, questions: [{ id, points, played }] }]`, `buzzed`, `attempts` and `me.can_buzz`.
     * `state` (not the actions) adds `share_token`, the link's token, and `join_code` for the logged-in host or player.
     */
    state(id)       { return this.#client.get(`/games/${id}/state`); }
    /** Host/admin: lobby -> first question, or the board. */
    start(id)       { return this.#client.post(`/games/${id}/start`); }
    /** Host/admin: closes the current question before its time is up. */
    reveal(id)      { return this.#client.post(`/games/${id}/reveal`); }
    /** Host/admin: from the reveal to the next question (or the board), or to the end after the last one. */
    next(id)        { return this.#client.post(`/games/${id}/next`); }
    /** Host/admin: ends the game now. */
    finish(id)      { return this.#client.post(`/games/${id}/finish`); }
    /** Host/admin, `jeopardy`: puts a clue of the board on. */
    pick(id, questionId) { return this.#client.post(`/games/${id}/pick`, { question_id: questionId }); }
    /** Host/admin, `jeopardy`: whether the buzzed player got it right. A miss costs the points and opens the buzzer for the rest. */
    judge(id, correct) { return this.#client.post(`/games/${id}/judge`, { correct }); }
    /** Host/admin: moves a player to another team (1 to the game's `teams`) before it starts. */
    moveSeat(id, playerId, team) { return this.#client.patch(`/games/${id}/seats/${playerId}`, { team }); }
    /** Player, `jeopardy`: the first press answers. A late one isn't an error: the state's `buzzed` says who won. */
    buzz(id)        { return this.#client.post(`/games/${id}/buzz`); }
    /** Player, `kahoot`: one answer per question; `option` is the index in `question.options`. */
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
     * a `guest_token`, which the other guest methods need: `guestState`, `guestAnswer` and `guestBuzz` play the game (same state as
     * state()/answer()/buzz()), `guestQuestions` lists the enabled questions once the game is over.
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
            guestBuzz:      (guestToken) => client.post(`${base}/buzz`, { guest_token: guestToken }),
        };
    }

    /** Teacher+: quizzes whose questions the user may copy into a game (never exams), up to 20: `[{ id, title, questions_count }]`. */
    importableQuizzes(search = null) { return this.#client.get('/games/quizzes/importable', { search }); }

    /**
     * Hosts/admins get every question (answers included); players only the enabled ones,
     * without answers, once the game is finished. They come in the order they are played. Kahoot data: `{ question, options: [{ text, is_correct }], points?, time_limit? }`;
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
            /** `ids`: every question of the game in its new order. 409 if one was added or deleted meanwhile. */
            reorder: (ids)      => client.patch(`${base}/order`, { ids }),
            /** Copies the multiple-choice questions of one of importableQuizzes(): `{ imported: [...], skipped }`. `kahoot` only. */
            import:  (quizId)   => client.post(`${base}/import`, { quiz_id: quizId }),
            /** Has an AI write and add them; review before playing. `data`: `{ topic, count (1-20), language (es|en|pt) }`. 20 calls an hour. */
            generate: (data)    => client.post(`${base}/generate`, data),
        };
    }
}
