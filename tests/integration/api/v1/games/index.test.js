import {
    api,
    loginCustomer,
    loginAdmin,
    logout
} from '../../../../helpers.js';

describe('api/v1/games', () => {
    let gameId;

    afterAll(async () => {
        if (!gameId) return;
        await loginAdmin();
        await api.games.delete(gameId).catch(() => {});
    });

    test('create | unauthenticated is rejected', async () => {
        await logout().catch(() => {});
        await expect(api.games.create({ title: 'x', type: 'kahoot' })).rejects.toMatchObject({ status: 401 });
    });

    test('create | customer is rejected', async () => {
        await loginCustomer();
        await expect(api.games.create({ title: 'x', type: 'kahoot' })).rejects.toMatchObject({ status: 403 });
    });

    test('create | validation', async () => {
        await loginAdmin();
        await expect(api.games.create({ type: 'kahoot' })).rejects.toMatchObject({ status: 422 });
        await expect(api.games.create({ title: 'x' })).rejects.toMatchObject({ status: 422 });
        await expect(api.games.create({ title: 'x', type: 'bingo' })).rejects.toMatchObject({ status: 422 });
    });

    test('create, get, edit | admin', async () => {
        await loginAdmin();
        const game = await api.games.create({ title: 'SDK game', type: 'kahoot' });
        gameId = game.id;
        expect(game.status).toBe('draft');
        expect(game.type).toBe('kahoot');

        expect((await api.games.get(gameId)).id).toBe(gameId);
        expect((await api.games.edit(gameId, { status: 'lobby' })).status).toBe('lobby');
        await expect(api.games.edit(gameId, { status: 'paused' })).rejects.toMatchObject({ status: 422 });

        const players = await api.games.players(gameId);
        expect(players.map(p => p.role)).toEqual(['host']);
    });

    test('questions | create, disable, player view', async () => {
        await loginAdmin();
        const questions = api.games.questions(gameId);
        await expect(questions.create({ question: 'No options' })).rejects.toMatchObject({ status: 422 });

        const shown = await questions.create({
            question: 'Capital of France?',
            options: [{ text: 'Paris', is_correct: true }, { text: 'Rome', is_correct: false }],
        });
        const hidden = await questions.create({
            question: 'Disabled one',
            options: [{ text: 'A', is_correct: true }, { text: 'B', is_correct: false }],
            enabled: false,
        });
        expect((await questions.get()).length).toBe(2);
        expect((await questions.edit(hidden.id, { enabled: true })).enabled).toBe(true);
        await questions.edit(hidden.id, { enabled: false });

        await loginCustomer();
        await api.games.join(gameId);
        expect(await api.games.questions(gameId).get()).toEqual([]);   // nothing to read ahead before the game is over
        await loginAdmin();
        await api.games.edit(gameId, { status: 'finished' });
        await loginCustomer();
        const visible = await api.games.questions(gameId).get();
        expect(visible.map(q => q.id)).toEqual([shown.id]);
        expect(visible[0].answer).toBeUndefined();
        expect(visible[0].options[0].is_correct).toBeUndefined();
        await expect(api.games.questions(gameId).create({ question: 'x' })).rejects.toMatchObject({ status: 403 });
    });

    test('live play | host runs it, a guest and an account answer', async () => {
        await loginAdmin();
        const game = await api.games.create({ title: 'Live game', type: 'kahoot' });
        try {
            await expect(api.games.start(game.id)).rejects.toMatchObject({ status: 409 });
            await expect(api.games.edit(game.id, { status: 'in_progress' })).rejects.toMatchObject({ status: 409 });
            await api.games.questions(game.id).create({
                question: 'Capital of France?',
                options: [{ text: 'Paris', is_correct: true }, { text: 'Rome', is_correct: false }],
            });
            await api.games.edit(game.id, { status: 'lobby', allow_guests: true });

            await logout().catch(() => {});
            await expect(api.games.state(game.id)).rejects.toMatchObject({ status: 401 });
            const shared = api.games.shared(game.share_token);
            const { guest_token: guest } = await shared.guestJoin('Ana');
            expect((await shared.guestState(guest)).status).toBe('lobby');
            await expect(shared.guestState('wrong')).rejects.toMatchObject({ status: 403 });

            await loginCustomer();
            await expect(api.games.state(game.id)).rejects.toMatchObject({ status: 403 });
            await api.games.join(game.id);
            for (const action of ['start', 'reveal', 'next', 'finish']) {
                await expect(api.games[action](game.id)).rejects.toMatchObject({ status: 403 });
            }

            await loginAdmin();
            const started = await api.games.start(game.id);
            expect(started).toMatchObject({ status: 'in_progress', phase: 'question', is_host: true, player_count: 2 });
            await expect(api.games.next(game.id)).rejects.toMatchObject({ status: 409 });
            await new Promise((resolve) => setTimeout(resolve, started.opens_in_ms + 200));

            await loginCustomer();
            const mine = await api.games.answer(game.id, started.question.id, 1);
            expect(mine.me.answer).toEqual({ option: 1 });
            expect(mine.question.options[0].is_correct).toBeUndefined();
            await expect(api.games.answer(game.id, started.question.id, 0)).rejects.toMatchObject({ status: 409 });
            await expect(api.games.answer(game.id)).rejects.toMatchObject({ status: 422 });

            await logout().catch(() => {});
            const revealed = await shared.guestAnswer(guest, started.question.id, 0);
            expect(revealed).toMatchObject({ phase: 'reveal', option_counts: [1, 1], me: { rank: 1, answer: { is_correct: true } } });

            await loginAdmin();
            expect((await api.games.reveal(game.id)).phase).toBe('reveal');
            expect((await api.games.next(game.id)).status).toBe('finished');
            await expect(api.games.finish(game.id)).rejects.toMatchObject({ status: 409 });
        } finally {
            await loginAdmin();
            await api.games.delete(game.id).catch(() => {});
        }
    });

    test('join code and removing a guest', async () => {
        await loginAdmin();
        const game = await api.games.create({ title: 'Code game', type: 'kahoot' });
        try {
            expect(game.join_code).toBeNull();
            const { join_code: code } = await api.games.edit(game.id, { status: 'lobby', allow_guests: true });
            expect(code).toMatch(/^\d{6}$/);
            expect((await api.games.state(game.id)).join_code).toBe(code);

            await logout().catch(() => {});
            const found = await api.games.findByCode(code);
            expect(found).toMatchObject({ id: game.id, status: 'lobby', share_token: game.share_token });
            await expect(api.games.findByCode('nope')).rejects.toMatchObject({ status: 404 });
            const guest = await api.games.shared(found.share_token).guestJoin('Ana');
            await expect(api.games.removeSeat(game.id, guest.id)).rejects.toMatchObject({ status: 401 });

            await loginCustomer();
            await expect(api.games.removeSeat(game.id, guest.id)).rejects.toMatchObject({ status: 403 });

            await loginAdmin();
            expect((await api.games.players(game.id)).map(p => p.name)).toContain('Ana');
            expect((await api.games.removeSeat(game.id, guest.id)).player_count).toBe(0);
            await expect(api.games.removeSeat(game.id, guest.id)).rejects.toMatchObject({ status: 404 });
            await expect(api.games.shared(found.share_token).guestState(guest.guest_token)).rejects.toMatchObject({ status: 403 });

            await api.games.edit(game.id, { status: 'draft' });
            await expect(api.games.findByCode(code)).rejects.toMatchObject({ status: 404 });
        } finally {
            await loginAdmin();
            await api.games.delete(game.id).catch(() => {});
        }
    });

    test('board game | pick, buzz, judge, teams and results', async () => {
        await loginAdmin();
        const game = await api.games.create({ title: 'Board game', type: 'jeopardy' });
        try {
            const questions = api.games.questions(game.id);
            const easy = await questions.create({ question: 'Past of go', category: 'Verbs', answer: 'Went', points: 100 });
            const hard = await questions.create({ question: 'Past of lie', category: 'Verbs', answer: 'Lay', points: 200 });
            expect((await questions.reorder([hard.id, easy.id])).map(q => q.id)).toEqual([hard.id, easy.id]);
            await expect(questions.reorder([hard.id])).rejects.toMatchObject({ status: 409 });

            await api.games.edit(game.id, { status: 'lobby', allow_guests: true, teams: 2 });
            await logout().catch(() => {});
            const shared = api.games.shared(game.share_token);
            const ana = await shared.guestJoin('Ana');
            const leo = await shared.guestJoin('Leo');

            await loginAdmin();
            const seat = (await api.games.state(game.id)).players.find(p => p.id === leo.id);
            expect((await api.games.moveSeat(game.id, leo.id, seat.team)).players).toHaveLength(2);
            expect((await api.games.start(game.id)).board[0].questions).toHaveLength(2);
            expect((await api.games.pick(game.id, easy.id)).phase).toBe('question');
            await new Promise(resolve => setTimeout(resolve, 3200));
            expect((await shared.guestBuzz(ana.guest_token)).buzzed.id).toBe(ana.id);
            const missed = await api.games.judge(game.id, false);
            expect(missed.attempts[0]).toMatchObject({ name: 'Ana', points: -100 });
            await new Promise(resolve => setTimeout(resolve, 2700));
            await shared.guestBuzz(leo.guest_token);
            const right = await api.games.judge(game.id, true);
            expect(right).toMatchObject({ phase: 'reveal', question: { answer: 'Went' } });
            expect(right.teams[0].score).toBe(100);
            await expect(api.games.buzz(game.id)).rejects.toMatchObject({ status: 409 });

            await api.games.finish(game.id);
            const [run] = await api.games.runs(game.id);
            expect(run).toMatchObject({ player_count: 2, leaderboard: [{ name: 'Leo' }, { name: 'Ana' }] });

            const copy = await api.games.duplicate(game.id, { title: 'Copy' });
            expect(copy).toMatchObject({ title: 'Copy', status: 'draft' });
            expect(await api.games.questions(copy.id).get()).toHaveLength(2);
            await api.games.delete(copy.id);
        } finally {
            await loginAdmin();
            await api.games.delete(game.id).catch(() => {});
        }
    }, 30000);

    test('question sources | who may use them', async () => {
        await loginAdmin();
        const game = await api.games.create({ title: 'Sources', type: 'kahoot' });
        try {
            expect(Array.isArray(await api.games.importableQuizzes('no such quiz'))).toBe(true);
            await expect(api.games.questions(game.id).import(999999999)).rejects.toMatchObject({ status: 404 });
            await expect(api.games.questions(game.id).generate({ topic: '', count: 5, language: 'es' })).rejects.toMatchObject({ status: 422 });
            await loginCustomer();
            await expect(api.games.importableQuizzes()).rejects.toMatchObject({ status: 403 });
        } finally {
            await loginAdmin();
            await api.games.delete(game.id).catch(() => {});
        }
    });

    test('share link | public info, guests and logged-in join', async () => {
        await loginAdmin();
        const game = await api.games.create({ title: 'Shared game', type: 'jeopardy' });
        const other = game.id;
        try {
            expect(game.share_token).toBeDefined();
            await api.games.edit(other, { status: 'lobby' });

            await logout().catch(() => {});
            const info = await api.games.shared(game.share_token).get();
            expect(info.title).toBe('Shared game');
            expect(info.share_token).toBeUndefined();
            await expect(api.games.shared('nope').get()).rejects.toMatchObject({ status: 404 });
            await expect(api.games.shared(game.share_token).guestJoin('Ana')).rejects.toMatchObject({ status: 403 });

            await loginAdmin();
            await api.games.edit(other, { allow_guests: true });
            await logout().catch(() => {});
            const guest = await api.games.shared(game.share_token).guestJoin('Ana');
            expect(guest.guest_token).toBeDefined();
            await expect(api.games.shared(game.share_token).guestJoin('')).rejects.toMatchObject({ status: 422 });
            expect(await api.games.shared(game.share_token).guestQuestions(guest.guest_token)).toEqual([]);
            await expect(api.games.shared(game.share_token).guestQuestions('wrong')).rejects.toMatchObject({ status: 403 });

            await loginCustomer();
            expect((await api.games.shared(game.share_token).join()).role).toBe('player');
        } finally {
            await loginAdmin();
            await api.games.delete(other).catch(() => {});
        }
    });
});
