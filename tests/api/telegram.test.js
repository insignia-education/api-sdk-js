import Telegram from '../../src/api/v1/Telegram.js';

describe('Telegram class group lock', () => {
    test('groupsLockPreview() sends the filters as query arrays, and nothing by default', async () => {
        const client = { get: jest.fn().mockResolvedValue([]) };
        const telegram = new Telegram(client);

        await telegram.groupsLockPreview();
        expect(client.get).toHaveBeenCalledWith('/telegram/groups/lock-preview');

        await telegram.groupsLockPreview({ chatIds: [-1, -2], excludeChatIds: [-3] });
        expect(client.get).toHaveBeenCalledWith(
            '/telegram/groups/lock-preview?chat_ids%5B%5D=-1&chat_ids%5B%5D=-2&exclude_chat_ids%5B%5D=-3'
        );
    });

    test('lockGroups() and unlockGroups() post only the filters given', async () => {
        const client = { post: jest.fn().mockResolvedValue([]) };
        const telegram = new Telegram(client);

        await telegram.lockGroups();
        expect(client.post).toHaveBeenCalledWith('/telegram/groups/lock', {});

        await telegram.lockGroups({ excludeChatIds: [-3] });
        expect(client.post).toHaveBeenCalledWith('/telegram/groups/lock', { exclude_chat_ids: [-3] });

        await telegram.unlockGroups({ chatIds: [-1] });
        expect(client.post).toHaveBeenCalledWith('/telegram/groups/unlock', { chat_ids: [-1] });
    });
});
