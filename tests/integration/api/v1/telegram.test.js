import {
    api,
    loginAdmin,
    loginCustomer,
    logout,
} from '../../../helpers.js';

describe('api/v1/telegram', () => {
    test('webhookStatus | requires authentication', async () => {
        await expect(api.telegram.webhookStatus()).rejects.toMatchObject({ status: 401 });
    });

    test('webhookStatus | forbidden below admin', async () => {
        await loginCustomer();
        await expect(api.telegram.webhookStatus()).rejects.toMatchObject({ status: 403 });
    });

    test('webhookStatus | reachable by admin', async () => {
        await loginAdmin();
        await api.telegram.webhookStatus()
            .then(response => {
                expect(typeof response).toBe('object');
            });
    });

    test('setWebhook | requires authentication', async () => {
        // The previous test logs in as admin on this same shared `api` client — without
        // logging out first this would actually be authenticated, reaching the real
        // Telegram call (and its 500) instead of the 401 below.
        await logout();
        await expect(api.telegram.setWebhook()).rejects.toMatchObject({ status: 401 });
    });

    test('setWebhook | forbidden below admin', async () => {
        await loginCustomer();
        await expect(api.telegram.setWebhook()).rejects.toMatchObject({ status: 403 });
    });

    describe('class group lock', () => {
        const CHAT = -9000000000001;

        test.each(['groupsLockPreview', 'lockGroups', 'unlockGroups'])('%s | requires authentication', async (method) => {
            await logout();
            await expect(api.telegram[method]()).rejects.toMatchObject({ status: 401 });
        });

        test.each(['groupsLockPreview', 'lockGroups', 'unlockGroups'])('%s | forbidden below admin', async (method) => {
            await loginCustomer();
            await expect(api.telegram[method]()).rejects.toMatchObject({ status: 403 });
        });

        test('groupsLockPreview | admin gets exactly the asked groups', async () => {
            await loginAdmin();
            const groups = await api.telegram.groupsLockPreview({ chatIds: [CHAT] });
            expect(groups).toHaveLength(1);
            expect(groups[0]).toMatchObject({ chat_id: String(CHAT), locked: false, course_date_ids: [] });
        });

        test('groupsLockPreview | excluded groups are left out', async () => {
            await loginAdmin();
            const groups = await api.telegram.groupsLockPreview({ chatIds: [CHAT, CHAT - 1], excludeChatIds: [CHAT] });
            expect(groups.map(g => g.chat_id)).toEqual([String(CHAT - 1)]);
        });

        test.each([
            [{ chatIds: [123] }],
            [{ chatIds: ['abc'] }],
            [{ excludeChatIds: [0] }],
        ])('lockGroups and unlockGroups | wrong chat ids are rejected %j', async (filters) => {
            await loginAdmin();
            await expect(api.telegram.lockGroups(filters)).rejects.toMatchObject({ status: 422 });
            await expect(api.telegram.unlockGroups(filters)).rejects.toMatchObject({ status: 422 });
        });

        test('groupsLockPreview | wrong chat ids are rejected', async () => {
            await loginAdmin();
            await expect(api.telegram.groupsLockPreview({ chatIds: ['abc'] })).rejects.toMatchObject({ status: 422 });
        });
    });
});
