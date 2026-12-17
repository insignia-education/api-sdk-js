import Courses from '../../src/api/v1/Courses.js';

describe('Courses.weeklyBoard', () => {
    test('reads the board of the current week without a week', async () => {
        const board = { week_start: '2026-12-14', week_end: '2026-12-20', vacation: null, is_vacation_week: false, dates: [] };
        const client = { get: jest.fn().mockResolvedValue(board) };
        await expect(new Courses(client).weeklyBoard()).resolves.toEqual(board);
        expect(client.get).toHaveBeenCalledWith('/course-dates/weekly-board');
    });

    test('asks for the week holding the given day', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        await new Courses(client).weeklyBoard('2026-12-09');
        expect(client.get).toHaveBeenCalledWith('/course-dates/weekly-board?week=2026-12-09');
    });

    test('passes a 403 for a role that may not see it through', async () => {
        const client = { get: jest.fn().mockRejectedValue(Object.assign(new Error('HTTP 403'), { status: 403 })) };
        await expect(new Courses(client).weeklyBoard()).rejects.toMatchObject({ status: 403 });
    });
});

describe('Courses.schedule', () => {
    test('reads this year without a year', async () => {
        const schedule = { year: 2026, courses: [] };
        const client = { get: jest.fn().mockResolvedValue(schedule) };
        await expect(new Courses(client).schedule()).resolves.toEqual(schedule);
        expect(client.get).toHaveBeenCalledWith('/course-dates/schedule');
    });

    test('asks for the given year', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        await new Courses(client).schedule(2027);
        expect(client.get).toHaveBeenCalledWith('/course-dates/schedule?year=2027');
    });
});
