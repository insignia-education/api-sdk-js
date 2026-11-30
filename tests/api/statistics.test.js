import InsigniaApiV1 from '../../src/api/v1/index.js';
import Statistics from '../../src/api/v1/Statistics.js';

describe('Statistics', () => {
    test('getPublic reads the public totals', async () => {
        const totals = { students: 10, active_students: null, completed_courses: 3 };
        const client = { get: jest.fn().mockResolvedValue(totals) };
        await expect(new Statistics(client).getPublic()).resolves.toEqual(totals);
        expect(client.get).toHaveBeenCalledWith('/statistics/public');
    });

    test('is registered on the v1 client', () => {
        expect(new InsigniaApiV1('http://localhost').statistics).toBeInstanceOf(Statistics);
    });
});
