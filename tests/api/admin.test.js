import Admin from '../../src/api/v1/Admin.js';

describe('Admin quizzesUngraded', () => {
    test('passes course/search/pagination filters through', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };
        const admin = new Admin(client);

        await expect(admin.quizzesUngraded({ courseId: 5, search: 'jane', page: 2, perPage: 10 }))
            .resolves.toEqual({ data: [] });
        expect(client.get).toHaveBeenCalledWith('/admin/quizzes/ungraded', {
            course_id: 5, search: 'jane', page: 2, per_page: 10,
        });
    });

    test('omits optional filters when not given', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };
        const admin = new Admin(client);

        await admin.quizzesUngraded();
        expect(client.get).toHaveBeenCalledWith('/admin/quizzes/ungraded', {
            course_id: undefined, search: undefined, page: undefined, per_page: undefined,
        });
    });
});

describe('Admin courseDates', () => {
    test('passes the from/to range and pagination through', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };
        const admin = new Admin(client);

        await admin.courseDates({ page: 1, perPage: 500, from: '2026-01-01', to: '2026-03-31' });
        expect(client.get).toHaveBeenCalledWith('/admin/courses/current-dates', {
            page: 1, per_page: 500, from: '2026-01-01', to: '2026-03-31',
        });
    });

    test('omits the range when not given', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };
        const admin = new Admin(client);

        await admin.courseDates();
        expect(client.get).toHaveBeenCalledWith('/admin/courses/current-dates', {
            page: undefined, per_page: undefined, from: undefined, to: undefined,
        });
    });
});

describe('Admin GitHub pull request methods', () => {
    test('fetches pull request review context', async () => {
        const client = { get: jest.fn().mockResolvedValue({ number: 104 }) };
        const admin = new Admin(client);

        await expect(admin.actionsPullRequest('api', 104)).resolves.toEqual({ number: 104 });
        expect(client.get).toHaveBeenCalledWith('/admin/actions/api/pulls/104');
    });

    test('merges the exact reviewed SHA with the selected method', async () => {
        const client = { post: jest.fn().mockResolvedValue({ merged: true }) };
        const admin = new Admin(client);
        const sha = 'a'.repeat(40);

        await expect(admin.actionsMergePullRequest('api', 104, { sha, mergeMethod: 'squash' }))
            .resolves.toEqual({ merged: true });
        expect(client.post).toHaveBeenCalledWith('/admin/actions/api/pulls/104/merge', {
            sha,
            merge_method: 'squash',
        });
    });
});

describe('Admin reportsOpenAiUsage', () => {
    test('passes date filters through', async () => {
        const client = { get: jest.fn().mockResolvedValue({ available: true }) };
        const admin = new Admin(client);

        await expect(admin.reportsOpenAiUsage({ fromDate: '2026-09-01', toDate: '2026-09-24' }))
            .resolves.toEqual({ available: true });
        expect(client.get).toHaveBeenCalledWith('/admin/reports/openai-usage', {
            from_date: '2026-09-01',
            to_date: '2026-09-24',
        });
    });

    test('supports the API defaults when dates are omitted', async () => {
        const client = { get: jest.fn().mockResolvedValue({ available: false }) };
        const admin = new Admin(client);

        await admin.reportsOpenAiUsage();

        expect(client.get).toHaveBeenCalledWith('/admin/reports/openai-usage', {
            from_date: undefined,
            to_date: undefined,
        });
    });
});

describe('Admin student demographics statistics', () => {
    test.each([
        ['statisticsStudentsByCourse', '/admin/statistics/students-by-course'],
        ['statisticsStudentsByBirthCountry', '/admin/statistics/students-by-birth-country'],
        ['statisticsStudentsByCurrentCountry', '/admin/statistics/students-by-current-country'],
        ['statisticsStudentsByAgeGroup', '/admin/statistics/students-by-age-group'],
        ['statisticsCourseRatings', '/admin/statistics/course-ratings'],
    ])('%s GETs %s', async (method, path) => {
        const client = { get: jest.fn().mockResolvedValue([]) };

        await expect(new Admin(client)[method]()).resolves.toEqual([]);
        expect(client.get).toHaveBeenCalledWith(path);
    });
});

describe('Admin sales report', () => {
    test('reportsSales passes the filters, status and pagination', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };

        await new Admin(client).reportsSales({
            fromDate: '2026-10-01', toDate: '2026-10-07', courseId: 1, sellerId: 2, paymentMethodId: 3, currencyId: 4,
            status: 'pending', page: 2, perPage: 10,
        });

        expect(client.get).toHaveBeenCalledWith('/admin/reports/sales', {
            from_date: '2026-10-01', to_date: '2026-10-07',
            course_id: 1, seller_id: 2, payment_method_id: 3, currency_id: 4,
            status: 'pending',
            page: 2, per_page: 10,
        });
    });

    test('reportsSales leaves status out when not given, so the API defaults to approved', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };

        await new Admin(client).reportsSales();

        expect(client.get.mock.calls[0][1].status).toBeUndefined();
    });

    test('reportsSalesExportUrl carries the status into the download link', () => {
        const url = new Admin({ baseUrl: 'https://api.test/api/v1' })
            .reportsSalesExportUrl({ fromDate: '2026-10-01', toDate: '2026-10-07', status: 'rejected', format: 'xlsx' });

        expect(url).toContain('/admin/reports/sales/export');
        expect(url).toContain('status=rejected');
        expect(url).toContain('format=xlsx');
    });

    test('reportsSalesExportUrl leaves status out when not given', () => {
        const url = new Admin({ baseUrl: 'https://api.test/api/v1' }).reportsSalesExportUrl({ fromDate: '2026-10-01' });

        expect(url).not.toContain('status=');
    });
});

describe('Admin sales-by-seller report', () => {
    test('reportsSalesBySeller passes date range and pagination', async () => {
        const client = { get: jest.fn().mockResolvedValue({ data: [] }) };

        await new Admin(client).reportsSalesBySeller({ fromDate: '2026-10-01', toDate: '2026-10-16', page: 2, perPage: 10 });

        expect(client.get).toHaveBeenCalledWith('/admin/reports/sales-by-seller', {
            from_date: '2026-10-01', to_date: '2026-10-16', page: 2, per_page: 10,
        });
    });

    test('reportsSalesBySellerExportUrl builds the download link', () => {
        const url = new Admin({ baseUrl: 'https://api.test/api/v1' })
            .reportsSalesBySellerExportUrl({ fromDate: '2026-10-01', toDate: '2026-10-16', format: 'xlsx' });

        expect(url).toContain('/admin/reports/sales-by-seller/export');
        expect(url).toContain('format=xlsx');
        expect(url).toContain('from_date=2026-10-01');
    });
});

describe('Admin searchConsoleReport', () => {
    test('passes the dimension, range, brand filter and limit through', async () => {
        const client = { get: jest.fn().mockResolvedValue({ available: true }) };
        const admin = new Admin(client);

        await expect(admin.searchConsoleReport({
            dimension: 'query', fromDate: '2026-10-01', toDate: '2026-10-28', brand: 'exclude', limit: 50,
        })).resolves.toEqual({ available: true });
        expect(client.get).toHaveBeenCalledWith('/admin/search-console/report', {
            dimension: 'query', from_date: '2026-10-01', to_date: '2026-10-28', brand: 'exclude', limit: 50, refresh: undefined,
        });
    });

    test('sends refresh=1 only when asked to bypass the daily cache', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        const admin = new Admin(client);

        await admin.searchConsoleReport({ dimension: 'page', refresh: true });
        expect(client.get).toHaveBeenCalledWith('/admin/search-console/report', expect.objectContaining({ dimension: 'page', refresh: 1 }));
    });

    test('omits optional params when not given', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        const admin = new Admin(client);

        await admin.searchConsoleReport({ dimension: 'date' });
        expect(client.get).toHaveBeenCalledWith('/admin/search-console/report', {
            dimension: 'date', from_date: undefined, to_date: undefined, brand: undefined, limit: undefined, refresh: undefined,
        });
    });
});

describe('Admin analyticsReport', () => {
    test('passes the dimension, range and limit through', async () => {
        const client = { get: jest.fn().mockResolvedValue({ available: true }) };
        const admin = new Admin(client);

        await expect(admin.analyticsReport({
            dimension: 'channel', fromDate: '2026-10-01', toDate: '2026-10-28', limit: 50,
        })).resolves.toEqual({ available: true });
        expect(client.get).toHaveBeenCalledWith('/admin/analytics/report', {
            dimension: 'channel', from_date: '2026-10-01', to_date: '2026-10-28', limit: 50, refresh: undefined,
        });
    });

    test('sends refresh=1 only when asked to bypass the daily cache', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        const admin = new Admin(client);

        await admin.analyticsReport({ dimension: 'page', refresh: true });
        expect(client.get).toHaveBeenCalledWith('/admin/analytics/report', expect.objectContaining({ dimension: 'page', refresh: 1 }));
    });

    test('omits optional params when not given', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        const admin = new Admin(client);

        await admin.analyticsReport({ dimension: 'date' });
        expect(client.get).toHaveBeenCalledWith('/admin/analytics/report', {
            dimension: 'date', from_date: undefined, to_date: undefined, limit: undefined, refresh: undefined,
        });
    });
});

describe('Admin lapsed-students report', () => {
    test('stats and list hit the report routes with snake_case filters', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        const admin = new Admin(client);

        await admin.reportsLapsedStudentsStats();
        expect(client.get).toHaveBeenCalledWith('/admin/reports/lapsed-students/stats');

        await admin.reportsLapsedStudents({ category: '365+', courseId: 3, search: 'ana', page: 2, perPage: 50 });
        expect(client.get).toHaveBeenCalledWith('/admin/reports/lapsed-students', {
            category: '365+', course_id: 3, search: 'ana', page: 2, per_page: 50,
        });
    });

    test('export url carries the filters and format', () => {
        const admin = new Admin({ baseUrl: 'https://api.test/api/v1' });

        const url = admin.reportsLapsedStudentsExportUrl({ category: '0-30', format: 'xlsx' });
        expect(url).toContain('/admin/reports/lapsed-students/export');
        expect(url).toContain('category=0-30');
        expect(url).toContain('format=xlsx');
    });
});

describe('Admin active-students report', () => {
    test('stats and list hit the report routes with snake_case filters', async () => {
        const client = { get: jest.fn().mockResolvedValue({}) };
        const admin = new Admin(client);

        await admin.reportsActiveStudentsStats();
        expect(client.get).toHaveBeenCalledWith('/admin/reports/active-students/stats');

        await admin.reportsActiveStudents({ category: '0-7', courseId: 3, search: 'ana', page: 2, perPage: 50 });
        expect(client.get).toHaveBeenCalledWith('/admin/reports/active-students', {
            category: '0-7', course_id: 3, search: 'ana', page: 2, per_page: 50,
        });
    });

    test('export url carries the filters and format', () => {
        const admin = new Admin({ baseUrl: 'https://api.test/api/v1' });

        const url = admin.reportsActiveStudentsExportUrl({ category: '8-14', format: 'xlsx' });
        expect(url).toContain('/admin/reports/active-students/export');
        expect(url).toContain('category=8-14');
        expect(url).toContain('format=xlsx');
    });
});
