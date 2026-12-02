import Courses from '../../src/api/v1/Courses.js';

describe('Courses.syllabus', () => {
    test('reads the public outline of a course', async () => {
        const outline = [{ id: 1, title: 'Week 1', order: 0, lessons: [{ id: 9, title: 'Greetings', order: 0, duration: null }] }];
        const client = { get: jest.fn().mockResolvedValue(outline) };
        await expect(new Courses(client).syllabus(5)).resolves.toEqual(outline);
        expect(client.get).toHaveBeenCalledWith('/courses/5/syllabus');
    });

    test('passes a 404 for a missing or disabled course through', async () => {
        const client = { get: jest.fn().mockRejectedValue(Object.assign(new Error('HTTP 404'), { status: 404 })) };
        await expect(new Courses(client).syllabus(999)).rejects.toMatchObject({ status: 404 });
    });
});
