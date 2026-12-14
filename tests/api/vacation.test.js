import Vacation from '../../src/api/v1/Vacation.js';

describe('Vacation', () => {
    test('get() reads the vacation', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        await new Vacation(client).get();
        expect(client.get).toHaveBeenCalledWith('/vacation');
    });

    test('set() patches the dates in the API field names', async () => {
        const client = { patch: jest.fn().mockResolvedValue({}) };
        await new Vacation(client).set({ startsAt: '2026-12-14', endsAt: '2027-01-10' });
        expect(client.patch).toHaveBeenCalledWith('/vacation', { starts_at: '2026-12-14', ends_at: '2027-01-10' });
    });

    test('set() with nothing sends undefined dates, so the API answers 422', async () => {
        const client = { patch: jest.fn().mockResolvedValue({}) };
        await new Vacation(client).set();
        expect(client.patch).toHaveBeenCalledWith('/vacation', { starts_at: undefined, ends_at: undefined });
    });

    test('clear() deletes the vacation', async () => {
        const client = { del: jest.fn().mockResolvedValue({}) };
        await new Vacation(client).clear();
        expect(client.del).toHaveBeenCalledWith('/vacation');
    });
});
