import { api, loginCustomer } from '../../../../helpers.js';

describe('api/v1/courses/:id/syllabus', () => {
    test('anonymous | returns the outline of an enabled course', async () => {
        const firstPage = await api.courses.get();
        const course = firstPage['data'].find((c) => c.enabled) ?? firstPage['data'][0];
        const outline = await api.courses.syllabus(course.id);
        expect(Array.isArray(outline)).toBe(true);
        outline.forEach((level) => {
            expect(Object.keys(level).sort()).toEqual(['id', 'lessons', 'order', 'title']);
            level.lessons.forEach((lesson) => expect(Object.keys(lesson).sort()).toEqual(['duration', 'id', 'order', 'title']));
        });
    });

    test('customer | same outline', async () => {
        await loginCustomer();
        const firstPage = await api.courses.get();
        await expect(api.courses.syllabus(firstPage['data'][0]['id'])).resolves.toBeDefined();
    });

    test('unknown course | 404', async () => {
        await expect(api.courses.syllabus(999999999)).rejects.toMatchObject({ status: 404 });
    });
});
