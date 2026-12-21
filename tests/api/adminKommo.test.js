import Admin from '../../src/api/v1/Admin.js';

describe('Admin kommoReport', () => {
    test('passes the range and sends refresh as 1', async () => {
        const client = { get: jest.fn().mockResolvedValue({ available: true }) };

        await expect(new Admin(client).kommoReport({ fromDate: '2026-10-01', toDate: '2026-10-28', refresh: true }))
            .resolves.toEqual({ available: true });
        expect(client.get).toHaveBeenCalledWith('/admin/kommo/report', {
            from_date: '2026-10-01', to_date: '2026-10-28', refresh: 1,
        });
    });

    test('omits everything when not given', async () => {
        const client = { get: jest.fn().mockResolvedValue({ available: false }) };

        await new Admin(client).kommoReport();
        expect(client.get).toHaveBeenCalledWith('/admin/kommo/report', {
            from_date: undefined, to_date: undefined, refresh: undefined,
        });
    });

    test('surfaces the API error', async () => {
        const client = { get: jest.fn().mockRejectedValue({ status: 403 }) };

        await expect(new Admin(client).kommoReport()).rejects.toEqual({ status: 403 });
    });
});
