export default class Admin {
    #client;

    constructor(client) {
        this.#client = client;
    }

    /**
     * Paginated list of course_dates with their course and teacher. Defaults to those active
     * within today ±30 days; `from`/`to` (Y-m-d) override either bound so callers can reach
     * further back (e.g. the "Past" tab). A date matches when its span overlaps the range.
     */
    courseDates({ page, perPage, from, to } = {}) {
        return this.#client.get('/admin/courses/current-dates', { page, per_page: perPage, from, to });
    }

    /**
     * Platform-wide "needs teacher correction" queue — every quiz attempt still
     * awaiting a teacher's grade, across every course/teacher (unlike
     * TeacherDashboard's ungraded-quiz endpoints, which are scoped to one
     * teacher's own courses). Optional `courseId` narrows to one course,
     * `search` matches the student's name or email.
     */
    quizzesUngraded({ courseId, search, page, perPage } = {}) {
        return this.#client.get('/admin/quizzes/ungraded', {
            course_id: courseId, search, page, per_page: perPage,
        });
    }

    /** Date-range sales report: totals by status (pending/approved/rejected), and the same split by course, payment method, currency, owner and seller (`by_seller`: `[{ seller: { id|null, name, username }, pending, approved, rejected, total }]`). */
    statisticsSales({ fromDate, toDate } = {}) {
        return this.#client.get('/admin/statistics/sales', { from_date: fromDate, to_date: toDate });
    }

    /** Enrolled (non-teacher) students per course, biggest first — `[{ course_id, title, students }]`. Courses with no students are omitted. */
    statisticsStudentsByCourse() {
        return this.#client.get('/admin/statistics/students-by-course');
    }

    /** Enrolled students per birth country, biggest first — `[{ country_id, title, cod, students }]`. Students with no birth country set share one row with `country_id: null`. */
    statisticsStudentsByBirthCountry() {
        return this.#client.get('/admin/statistics/students-by-birth-country');
    }

    /** Same as statisticsStudentsByBirthCountry(), grouped by the students' current country instead. */
    statisticsStudentsByCurrentCountry() {
        return this.#client.get('/admin/statistics/students-by-current-country');
    }

    /** Enrolled students per age group (whole years as of today) — always all eight groups, in order, zero-filled: `[{ group: '0-17' | '18-24' | '25-34' | '35-44' | '45-54' | '55-64' | '65+' | 'unknown', students }]`. `unknown` = no birth date. */
    statisticsStudentsByAgeGroup() {
        return this.#client.get('/admin/statistics/students-by-age-group');
    }

    /** Average + count of the course survey ratings — `{ teacher, content, platform, ux, overall }`, each `{ average, count }` (`average` is `null` when nobody rated it). Counts are enrollments that answered that rating; `overall.average` spans every rating given and `overall.count` is enrollments with at least one. Teacher enrollments and deleted ones are excluded. `by_course` is `[{ course_id, title, teacher, content, platform, ux, overall }]` (same `{ average, count }` shape) for courses with at least one rating, best overall average first. */
    statisticsCourseRatings() {
        return this.#client.get('/admin/statistics/course-ratings');
    }

    /** Teachers ranked by average session rating (best first): `[{ teacher_id, name, teacher_average, clarity_average, correction_average, motivation_average, ratings }]` (`teacher_average` = mean of the three). `from`/`to` (`YYYY-MM-DD`, both optional) limit it to ratings made in that period; omit both for all time. Employee-only. */
    statisticsTeacherRatings({ from, to } = {}) {
        return this.#client.get('/admin/statistics/teacher-ratings', { from, to });
    }

    /** Claude (Anthropic) token usage/spend for a date range, plus account balance. Each half resolves `{ available: false }` (not an error) when its required config (admin key / account balance) isn't set. */
    statisticsClaudeUsage({ fromDate, toDate } = {}) {
        return this.#client.get('/admin/statistics/claude-usage', { from_date: fromDate, to_date: toDate });
    }

    /** AWS cost per service for a date range — `{ available, services: { [serviceName]: amount }, total, currency }`. Resolves `{ available: false }` (not an error) if the configured AWS credential isn't Cost-Explorer-scoped. */
    statisticsAwsCosts({ fromDate, toDate } = {}) {
        return this.#client.get('/admin/statistics/aws-costs', { from_date: fromDate, to_date: toDate });
    }

    /** Google Search Console performance grouped by one `dimension` ('date' | 'query' | 'page' | 'country' | 'device') — `{ available, site, dimension, from, to, brand, totals: { clicks, impressions, ctr, position }, rows: [{ key, clicks, impressions, ctr, position }] }`. `fromDate`/`toDate` are `YYYY-MM-DD` (default: the last 28 days ending 2 days ago, Search Console's data lag). `brand`: 'all' (default) | 'exclude' (queries NOT containing the brand term, i.e. non-brand search) | 'only'. `limit` 1-100 rows (default 25; ignored for 'date'). Cached by the API for the rest of the day — `refresh: true` bypasses that. Resolves `{ available: false }` (not an error) when Google isn't configured or can't be reached. Admin-only. */
    searchConsoleReport({ dimension, fromDate, toDate, brand, limit, refresh } = {}) {
        return this.#client.get('/admin/search-console/report', {
            dimension, from_date: fromDate, to_date: toDate, brand, limit, refresh: refresh ? 1 : undefined,
        });
    }

    /** Kommo CRM stats — `{ available, from, to, truncated, new_leads: { total, by_day: [{ date, count }] }, funnel: [{ id, name, stages: [{ id, name, count, value }] }], salespeople: [{ user_id, name, won, won_value, lost, lost_value }] }`. `fromDate`/`toDate` are `YYYY-MM-DD` (default: the last 28 days ending today). The funnel counts the leads created in the range by the stage they are in now; `salespeople` counts the leads closed in the range (`name` is null when the Kommo token can't list users). `truncated` is true when the range holds more leads than the API reads. Cached by the API for an hour — `refresh: true` bypasses that. Resolves `{ available: false }` (not an error) when Kommo isn't configured or can't be reached. Admin-only. */
    kommoReport({ fromDate, toDate, refresh } = {}) {
        return this.#client.get('/admin/kommo/report', {
            from_date: fromDate, to_date: toDate, refresh: refresh ? 1 : undefined,
        });
    }

    /** Google Analytics 4 traffic grouped by one `dimension` ('date' | 'channel' | 'source' | 'page' | 'landing_page' | 'country' | 'device') — `{ available, property, dimension, from, to, totals: { sessions, activeUsers, newUsers, engagementRate }, rows: [{ key, sessions, activeUsers, newUsers, engagementRate }] }` (`engagementRate` is 0-1). `fromDate`/`toDate` are `YYYY-MM-DD` (default: the last 28 days ending yesterday). `limit` 1-100 rows (default 25; ignored for 'date'). Only counts visitors who accepted cookies (the site loads GA after consent). Cached by the API for the rest of the day — `refresh: true` bypasses that. Resolves `{ available: false }` (not an error) when Google isn't configured or can't be reached. Admin-only. */
    analyticsReport({ dimension, fromDate, toDate, limit, refresh } = {}) {
        return this.#client.get('/admin/analytics/report', {
            dimension, from_date: fromDate, to_date: toDate, limit, refresh: refresh ? 1 : undefined,
        });
    }

    /** Both rotating PayPal accounts' real available balance, keyed "1"/"2". Each resolves `{ available: false }` (not an error) if that account's "Transaction Search" feature isn't enabled in PayPal's dashboard yet. */
    statisticsPaypalBalance({ currency } = {}) {
        return this.#client.get('/admin/statistics/paypal-balance', { currency });
    }

    /** Raw PayPal transaction list for a date range (max 31 days) against one account slot (1 or 2, default 1). Resolves `{ available: false }` the same way statisticsPaypalBalance() does when it can't be read. */
    statisticsPaypalTransactions({ fromDate, toDate, slot } = {}) {
        return this.#client.get('/admin/statistics/paypal-transactions', { from_date: fromDate, to_date: toDate, slot });
    }

    /** Direct download link for the same PayPal transaction list (format: 'csv' | 'xlsx') — open with <a href>, same convention as reportsSalesExportUrl(). Downloads a headers-only file rather than erroring if the account isn't available. */
    statisticsPaypalTransactionsExportUrl({ fromDate, toDate, slot, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/statistics/paypal-transactions/export', {
            from_date: fromDate, to_date: toDate, slot, format,
        });
    }

    /** Our wallet's live on-chain balance for every crypto asset/chain we accept payment in — [{ asset, chain, balance }]. Read straight from the chain, not a sum of recorded payments. */
    statisticsCryptoBalances() {
        return this.#client.get('/admin/statistics/crypto-balances');
    }

    /** Our Stripe account's current available/pending balance, broken down per currency. Resolves `{ available: false }` (not an error) if the account can't be read. */
    statisticsStripeBalance() {
        return this.#client.get('/admin/statistics/stripe-balance');
    }

    /** Raw Stripe balance-transaction list (charges, refunds, fees, payouts) for a date range. Resolves `{ available: false }` the same way statisticsStripeBalance() does. */
    statisticsStripeTransactions({ fromDate, toDate } = {}) {
        return this.#client.get('/admin/statistics/stripe-transactions', { from_date: fromDate, to_date: toDate });
    }

    /** Direct download link for the same Stripe transaction list (format: 'csv' | 'xlsx'). */
    statisticsStripeTransactionsExportUrl({ fromDate, toDate, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/statistics/stripe-transactions/export', {
            from_date: fromDate, to_date: toDate, format,
        });
    }

    /**
     * Our Binance holdings and recent money movement — distinct from
     * statisticsCryptoBalances()' on-chain wallet balance. Resolves
     * `{ available, spot, earn, transactions }`:
     * - `spot` — non-zero Spot balances `{ asset, free, locked }`.
     * - `earn` — Simple Earn positions `{ asset, amount, type }`. Read from the
     *   dedicated endpoints, not the `LD*` pseudo-assets in the Spot response
     *   (those lag and under-report), which are stripped from `spot`.
     * - `transactions` — deposits, withdrawals, Binance Pay and P2P trades over
     *   Binance's 90-day window, newest first:
     *   `{ type, at, asset, amount, network, counterparty, tx_id, fiat_amount,
     *   fiat_currency, unit_price, pay_method, completed }` where type is
     *   `deposit` | `withdrawal` | `pay-in` | `pay-out` | `p2p-buy` | `p2p-sell`.
     *   Only P2P trades carry a fiat leg (`fiat_amount`/`fiat_currency`/
     *   `unit_price`/`pay_method`); they're null for every other type.
     *   `counterparty` is the destination wallet on a withdrawal, the sender's
     *   wallet on a deposit (Binance itself only records our own receiving
     *   address, so this is resolved on-chain — null if the network/coin isn't
     *   one of the ones that lookup covers, e.g. an unmapped chain), and the
     *   other person on Pay/P2P. `tx_id` is set for on-chain movements only.
     *
     * Resolves `{ available: false }` if the proxy isn't configured or the call fails.
     */
    statisticsBinanceBalances() {
        return this.#client.get('/admin/statistics/binance-balances');
    }

    /**
     * Direct download link for the same `transactions` list (format: 'csv' |
     * 'xlsx') — no date-range params, unlike the PayPal/Stripe export links
     * above: Binance's own API already caps history at 90 days, so this
     * always exports the full set that's currently available.
     */
    statisticsBinanceTransactionsExportUrl({ format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/statistics/binance-transactions/export', { format });
    }

    /** Paginated sales-report rows for a date range, with optional course/seller/payment-method/currency filters. `status` is 'approved' (the API's default), 'pending' or 'rejected'. */
    reportsSales({ fromDate, toDate, courseId, sellerId, paymentMethodId, currencyId, status, page, perPage } = {}) {
        return this.#client.get('/admin/reports/sales', {
            from_date: fromDate, to_date: toDate,
            course_id: courseId, seller_id: sellerId, payment_method_id: paymentMethodId, currency_id: currencyId,
            status,
            page, per_page: perPage,
        });
    }

    /** Sellers with at least one attributed payment — options for the sales report's seller filter. */
    reportsSalesSellers() { return this.#client.get('/admin/reports/sales/sellers'); }

    /** Direct download link for the sales report (format: 'csv' | 'xlsx') — open with <a href>, not fetch (cookie-authenticated, same convention as Users.js's invoiceUrl). */
    reportsSalesExportUrl({ fromDate, toDate, courseId, sellerId, paymentMethodId, currencyId, status, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/reports/sales/export', {
            from_date: fromDate, to_date: toDate,
            course_id: courseId, seller_id: sellerId, payment_method_id: paymentMethodId, currency_id: currencyId,
            status,
            format,
        });
    }

    /** Paginated completed-courses report rows for a date range, with an optional course filter. */
    reportsCompletedCourses({ fromDate, toDate, courseId, page, perPage } = {}) {
        return this.#client.get('/admin/reports/completed-courses', {
            from_date: fromDate, to_date: toDate, course_id: courseId, page, per_page: perPage,
        });
    }

    /** Direct download link for the completed-courses report (format: 'csv' | 'xlsx'). */
    reportsCompletedCoursesExportUrl({ fromDate, toDate, courseId, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/reports/completed-courses/export', {
            from_date: fromDate, to_date: toDate, course_id: courseId, format,
        });
    }

    /** Students per "days since last verified payment" bucket (0-30, 31-90, 91-180, 181-365, 365+): { total, categories: [{ category, students, percent }] }. */
    reportsLapsedStudentsStats() { return this.#client.get('/admin/reports/lapsed-students/stats'); }

    /** Paginated lapsed-students lead list (contact data, last payment, days since, category). `category` is one of the stats buckets; `search` matches name/username/email/phone. */
    reportsLapsedStudents({ category, courseId, search, page, perPage } = {}) {
        return this.#client.get('/admin/reports/lapsed-students', {
            category, course_id: courseId, search, page, per_page: perPage,
        });
    }

    /** Direct download link for the lapsed-students report (format: 'csv' | 'xlsx'). */
    reportsLapsedStudentsExportUrl({ category, courseId, search, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/reports/lapsed-students/export', {
            category, course_id: courseId, search, format,
        });
    }

    /** Active students (last verified payment <= 90 days old AND activity in the last 30 days) per "days since last activity" bucket (0-7, 8-14, 15-30): { total, categories: [{ category, students, percent }] }. */
    reportsActiveStudentsStats() { return this.#client.get('/admin/reports/active-students/stats'); }

    /** Paginated active-students list (contact data, last activity, current course, last payment). `category` is one of the stats buckets; `search` matches name/username/email/phone. */
    reportsActiveStudents({ category, courseId, search, page, perPage } = {}) {
        return this.#client.get('/admin/reports/active-students', {
            category, course_id: courseId, search, page, per_page: perPage,
        });
    }

    /** Direct download link for the active-students report (format: 'csv' | 'xlsx'). */
    reportsActiveStudentsExportUrl({ category, courseId, search, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/reports/active-students/export', {
            category, course_id: courseId, search, format,
        });
    }

    /** Paginated per-teacher report for a date range: hours given, sessions given, absences (substituted out) and substitutions (covered for someone else). */
    reportsTeacherStats({ fromDate, toDate, page, perPage } = {}) {
        return this.#client.get('/admin/reports/teacher-stats', {
            from_date: fromDate, to_date: toDate, page, per_page: perPage,
        });
    }

    /** Direct download link for the teacher-stats report (format: 'csv' | 'xlsx'). */
    reportsTeacherStatsExportUrl({ fromDate, toDate, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/reports/teacher-stats/export', {
            from_date: fromDate, to_date: toDate, format,
        });
    }

    /** Paginated per-seller sales report for a date range: line count and base-currency amount per status (pending/approved/rejected) and in total, biggest first. Payments with no seller are one row with `seller_id: null`. */
    reportsSalesBySeller({ fromDate, toDate, page, perPage } = {}) {
        return this.#client.get('/admin/reports/sales-by-seller', {
            from_date: fromDate, to_date: toDate, page, per_page: perPage,
        });
    }

    /** Direct download link for the sales-by-seller report (format: 'csv' | 'xlsx'). */
    reportsSalesBySellerExportUrl({ fromDate, toDate, format = 'csv' } = {}) {
        return Admin.#buildUrl(this.#client.baseUrl, '/admin/reports/sales-by-seller/export', {
            from_date: fromDate, to_date: toDate, format,
        });
    }

    /** Organization-wide OpenAI completion usage, model breakdown and spend for a date range. Resolves `{ available: false }` when the API server has no valid OpenAI Admin API key. */
    reportsOpenAiUsage({ fromDate, toDate } = {}) {
        return this.#client.get('/admin/reports/openai-usage', {
            from_date: fromDate, to_date: toDate,
        });
    }

    /** Direct link to a repo's CI-generated test-coverage HTML report ('api.insigniaeducation.com' | 'dashboard.insigniaeducation.com' | 'insigniaeducation.com' | 'api-sdk-js' | 'mcp.insigniaeducation.com') — open with <a href>/<iframe src>, cookie-authenticated, not fetch. */
    coverageUrl(repo) {
        return `${this.#client.baseUrl}/admin/coverage/${repo}/`;
    }

    /**
     * Recent GitHub Actions workflow runs — plus each repo's currently open pull requests
     * (`pull_requests`, newest-updated first) — for every repo GithubActionsService covers
     * ('api', 'front', 'api-sdk-js'), newest first, `{ limit }` each (default 20, max 50).
     * Resolves `{ available: false }` (not an error) if the server has no GitHub token
     * configured, per repo — check `repos.<name>.available` separately rather than
     * assuming all three are up together.
     */
    actionsStatus({ limit } = {}) {
        return this.#client.get('/admin/actions/status', { limit });
    }

    /**
     * One repo's slice of actionsStatus() — `{ available, runs, pull_requests, ... }` — so the
     * dashboard can request every repo in parallel rather than waiting on the combined call.
     */
    actionsRepoStatus(repo, { limit } = {}) {
        return this.#client.get(`/admin/actions/${repo}/status`, { limit });
    }

    /**
     * One workflow run's jobs, each with its own steps — lets the dashboard show a run's
     * breakdown inline instead of linking out to GitHub. Resolves `{ available: false }`
     * the same way actionsStatus() does.
     */
    actionsJobs(repo, runId) {
        return this.#client.get(`/admin/actions/${repo}/runs/${runId}/jobs`);
    }

    /**
     * Re-runs one job. GitHub only allows this once the job has finished (queued/
     * in_progress 4xx). Resolves `{ success: false, message }` rather than throwing on
     * an unknown repo, missing token, or a failed GitHub request.
     */
    actionsRerunJob(repo, jobId) {
        return this.#client.post(`/admin/actions/${repo}/jobs/${jobId}/rerun`);
    }

    /** Full review context for one pull request: body, files, comments/reviews and checks. */
    actionsPullRequest(repo, pullNumber) {
        return this.#client.get(`/admin/actions/${repo}/pulls/${pullNumber}`);
    }

    /** Merge the exact reviewed head SHA using GitHub's merge, squash or rebase strategy. */
    actionsMergePullRequest(repo, pullNumber, { sha, mergeMethod }) {
        return this.#client.post(`/admin/actions/${repo}/pulls/${pullNumber}/merge`, {
            sha,
            merge_method: mergeMethod,
        });
    }

    static #buildUrl(baseUrl, path, params) {
        const qs = new URLSearchParams(
            Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
        ).toString();
        return `${baseUrl}${path}${qs ? `?${qs}` : ''}`;
    }
}
