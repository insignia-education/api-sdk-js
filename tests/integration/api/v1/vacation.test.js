import {
    api,
    loginAdmin,
    loginCustomer,
    logout,
} from '../../../helpers.js';

describe('api/v1/vacation', () => {
    afterAll(async () => {
        // Leave the shared API with no admin override, so the config's dates apply again.
        await loginAdmin();
        await api.vacation.clear();
        await logout();
    });

    test.each(['get', 'set', 'clear'])('%s | requires authentication', async (method) => {
        await logout();
        await expect(api.vacation[method]()).rejects.toMatchObject({ status: 401 });
    });

    test.each(['get', 'set', 'clear'])('%s | forbidden below admin', async (method) => {
        await loginCustomer();
        await expect(api.vacation[method]()).rejects.toMatchObject({ status: 403 });
    });

    test('set | admin sets the dates and get reads them back', async () => {
        await loginAdmin();
        const state = await api.vacation.set({ startsAt: '2026-12-14', endsAt: '2027-01-10' });
        expect(state).toMatchObject({ starts_at: '2026-12-14', ends_at: '2027-01-10', source: 'admin' });

        const read = await api.vacation.get();
        expect(read).toMatchObject({ starts_at: '2026-12-14', ends_at: '2027-01-10', source: 'admin' });
        expect(typeof read.active).toBe('boolean');
    });

    test('set | a single-day vacation is allowed', async () => {
        await loginAdmin();
        const state = await api.vacation.set({ startsAt: '2027-02-01', endsAt: '2027-02-01' });
        expect(state).toMatchObject({ starts_at: '2027-02-01', ends_at: '2027-02-01' });
    });

    test('set | admin turns the Telegram lock on and off, and left out it keeps its value', async () => {
        await loginAdmin();
        const dates = { startsAt: '2027-03-01', endsAt: '2027-03-02' };
        let state = await api.vacation.set({ ...dates, lockTelegram: true, telegramExcludeChatIds: [-1001] });
        expect(state).toMatchObject({ lock_telegram: true, telegram_exclude_chat_ids: ['-1001'] });

        state = await api.vacation.set(dates);
        expect(state).toMatchObject({ lock_telegram: true, telegram_exclude_chat_ids: ['-1001'] });

        state = await api.vacation.set({ ...dates, lockTelegram: false, telegramExcludeChatIds: null });
        expect(state).toMatchObject({ lock_telegram: false, telegram_exclude_chat_ids: [] });
        expect(Array.isArray(state.telegram_locked_chat_ids)).toBe(true);
    });

    test.each([
        ['a non-boolean lock', { lockTelegram: 'yes' }, 'lock_telegram'],
        ['a positive group id', { telegramExcludeChatIds: [1001] }, 'telegram_exclude_chat_ids.0'],
    ])('set | %s is rejected', async (_label, options, field) => {
        await loginAdmin();
        await expect(api.vacation.set({ startsAt: '2027-03-01', endsAt: '2027-03-02', ...options })).rejects.toMatchObject({
            status: 422,
            data: { errors: { [field]: expect.any(Array) } },
        });
    });

    test('clear | turns vacation mode off', async () => {
        await loginAdmin();
        const state = await api.vacation.clear();
        expect(state).toMatchObject({ starts_at: null, ends_at: null, active: false, source: 'admin' });
    });

    test.each([
        ['missing start', { endsAt: '2027-01-10' }, 'starts_at'],
        ['missing end', { startsAt: '2026-12-14' }, 'ends_at'],
        ['malformed start', { startsAt: '14/12/2026', endsAt: '2027-01-10' }, 'starts_at'],
        ['malformed end', { startsAt: '2026-12-14', endsAt: 'january' }, 'ends_at'],
        ['end before start', { startsAt: '2027-01-10', endsAt: '2026-12-14' }, 'ends_at'],
    ])('set | %s is rejected', async (_label, dates, field) => {
        await loginAdmin();
        await expect(api.vacation.set(dates)).rejects.toMatchObject({
            status: 422,
            data: { errors: { [field]: expect.any(Array) } },
        });
    });
});
