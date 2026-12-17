export default class Courses {
    #client;

    constructor(client) {
        this.#client = client;
    }

    getByCod(cod) { return this.#client.get(`/courses/cod/${cod}`); }
    /**
     * Teachers, sellers and staff: the weekly board of running courses for the week holding `week` (Y-m-d, any day;
     * this week when omitted): { week_start, week_end, vacation: {starts_at, ends_at}|null, is_vacation_week,
     * dates: [{ id, course_id, course: {id, title, cod}, teacher: {id, name}|null, starts_at, ends_at, max_students,
     * user_courses_count, week_number }] }. week_number is the week of that course (1 = the week it started);
     * weeks the school vacation covers are not counted.
     */
    weeklyBoard(week = null) {
        return this.#client.get(week ? `/course-dates/weekly-board?week=${encodeURIComponent(week)}` : '/course-dates/weekly-board');
    }
    /**
     * Teachers, sellers and staff: the year's dates per course, for the schedule ("cronograma") sent to students:
     * { year, courses: [{ course: {id, title, cod}, dates: [{ id, starts_at, ends_at }] }] } — dates that run at some
     * point in `year` (this year when omitted), courses sorted by title. Synced copies are left out.
     */
    schedule(year = null) {
        return this.#client.get(year ? `/course-dates/schedule?year=${encodeURIComponent(year)}` : '/course-dates/schedule');
    }
    /** Public: the course outline — enabled levels in order, each with its enabled lessons' { id, title, order, duration }. Nothing playable. */
    syllabus(id) { return this.#client.get(`/courses/${id}/syllabus`); }

    get(id = null, { page = 1, perPage = 15 } = {}) {
        if (id) return this.#client.get(`/courses/${id}`);
        const params = new URLSearchParams();
        if (page)    params.set('page', page);
        if (perPage) params.set('per_page', perPage);
        const qs = params.toString();
        return this.#client.get(qs ? `/courses?${qs}` : '/courses');
    }

    /**
     * Fetch all courses in a single unpaginated request (per_page=0).
     * `enabledOnly: true` forces disabled courses out of the result even for a
     * logged-in staff session — the default (employee sees everything, everyone
     * else sees only enabled) still applies when omitted. Use this on genuinely
     * public-facing pages (the /courses catalog, course detail pages) so staff
     * browsing the live site see exactly what a real visitor sees.
     */
    getAll({ enabledOnly = false } = {}) {
        const qs = enabledOnly ? '&enabled_only=1' : '';
        return this.#client.get(`/courses?per_page=0${qs}`);
    }
    /** Public: all course categories as [{ id, cod, title }] — what the course editor's category select (`category_id`) and the public /courses filter use. */
    categories() { return this.#client.get('/course-categories'); }
    /** Admin: creates a category. `data` = { cod (kebab-case, unique), title }. */
    createCategory(data) { return this.#client.put('/course-categories', data); }
    /** Admin: edits a category. `data` = { cod?, title? }. */
    editCategory(id, data) { return this.#client.patch(`/course-categories/${id}`, data); }
    /** Admin: deletes a category; rejected (422) while courses still use it. */
    deleteCategory(id) { return this.#client.del(`/course-categories/${id}`); }
    create(data)    { return this.#client.put('/courses', data); }
    edit(id, data)  { return this.#client.patch(`/courses/${id}`, data); }
    delete(id)      { return this.#client.del(`/courses/${id}`); }

    /** Replaces the full set of accepted-equivalent prerequisites (any ONE unlocks the course, not all of them) — e.g. english-5 accepting english-4, english-4-personal or english-4-semi. Pass [] to clear. */
    updatePrerequisites(id, prerequisiteIds) { return this.#client.patch(`/courses/${id}/prerequisites`, { prerequisite_ids: prerequisiteIds }); }

    /** Users enrolled on this course as a teacher (user_courses.teacher = 1). */
    teachers(courseId) { return this.#client.get(`/courses/${courseId}/teachers`); }

    /** Student-facing: this course's teachers who currently have open slots for the given session type — the booking wizard's "choose a teacher" step. */
    bookableTeachers(courseId, typeId) { return this.#client.get(`/courses/${courseId}/teachers/bookable`, { type_id: typeId }); }

    /** Student-facing: one of this course's teachers' open slots for the given session type, keyed by date ("Y-m-d") to a list of "H:i" start times. */
    teacherAvailability(courseId, teacherId, typeId) { return this.#client.get(`/courses/${courseId}/teachers/${teacherId}/availability`, { type_id: typeId }); }

    /** Customer-facing session-credit pricing (no commission fields) for self-checkout. */
    sessionsPricing(courseId) { return this.#client.get(`/courses/${courseId}/sessions/pricing`); }

    dates(courseId) {
        const base = `/courses/${courseId}/dates`;
        return {
            get:    (id = null) => id ? this.#client.get(`${base}/${id}`) : this.#client.get(base),
            /** Public dates list with enrollment counts, for the public course page. */
            getPublic: () => this.#client.get(`${base}/public`),
            /** Premiums offered on one date. `set(premiumIds)` replaces the whole set; only premiums of this course with a non-individual sessions item are accepted (422 `course_premiums.dates_not_allowed` / `premium_not_in_course`). */
            premiums: (dateId) => ({
                get: () => this.#client.get(`${base}/${dateId}/premiums`),
                set: (premiumIds) => this.#client.put(`${base}/${dateId}/premiums`, { premium_ids: premiumIds }),
            }),
            /** `data` may carry `children`: [{course_id, starts_at, ends_at}] — the reviewed follow-up dates (see childrenPreview()), created in the same call, linked to this date via parent_course_date_id, copying its teacher/config set/min+max students (no Telegram). */
            create: (data)      => this.#client.put(base, data),
            edit:   (id, data)  => this.#client.patch(`${base}/${id}`, data),
            delete: (id)        => this.#client.del(`${base}/${id}`),
            /** Read-only plan of the dates of every course that follows this one (courses.prerequisite chain): [{course_id, course_title, previous_course_id, starts_at, ends_at, existing_child_id}]. Each course lasts as long as the first date and starts the Monday after a week off. Nothing is saved. `parentId` marks courses that already have a child under that date. */
            childrenPreview: ({ starts_at, ends_at, parent_id = null }) => this.#client.post(`${base}/children-preview`, { starts_at, ends_at, parent_id }),
            /** Creates the reviewed follow-up dates ([{course_id, starts_at, ends_at, teacher_id?, config_set_id?, min_students?, max_students?}]) under an already-saved date; a setting a row leaves out is copied from that date (null clears it). Courses that already have a child of it are skipped. */
            createChildren: (id, children) => this.#client.post(`${base}/${id}/children`, { children }),
            /** Soft-deleted dates for this course, most recently deleted first — the "Deleted" tab, for undoing a mistaken delete(). */
            trashed: () => this.#client.get(`${base}/trashed`),
            /** Undoes delete() — brings a soft-deleted date back into the normal list. */
            restore: (id) => this.#client.post(`${base}/${id}/restore`),
            /** Create (or reuse) a Telegram group for this date. */
            createTelegramGroup: (id) => this.#client.post(`${base}/${id}/telegram-group`),
            /** Re-copy this date's telegram_link/telegram_id onto every UserCourse assigned to it. */
            syncTelegramToUsers: (id) => this.#client.post(`${base}/${id}/sync-user-courses`),
            /** Reconciles this date's sessions with its current teacher/config set: creates missing ones, reassigns the teacher on existing ones, deletes untouched ones that no longer match the schedule. Safe to re-run any time the config, date range or teacher changes. */
            syncSessions: (id) => this.#client.post(`${base}/${id}/sync-sessions`),
            /** Reconciles per-student attendance rows for this date's generated sessions against who's currently enrolled (UserCourse). Safe to re-run any time the roster changes. */
            syncAttendances: (id) => this.#client.post(`${base}/${id}/sync-attendances`),
            /** Sessions already generated for this date. */
            sessions: (id) => this.#client.get(`${base}/${id}/sessions`),
            /** Enrolled students (UserCourse rows, teacher rows excluded) assigned to this date. */
            students: (id) => this.#client.get(`${base}/${id}/students`),
            /** Create a Zoom meeting for one of this date's generated sessions. */
            generateZoomMeeting: (id, sessionId) => this.#client.post(`${base}/${id}/sessions/${sessionId}/zoom-meeting`),
            /** Create a Zoom meeting for every session in this date that doesn't have one yet. */
            generateZoomMeetings: (id) => this.#client.post(`${base}/${id}/sessions/zoom-meetings`),
        };
    }

    sessions(courseId) {
        const base = `/courses/${courseId}/sessions`;
        return {
            get:    (id = null) => id ? this.#client.get(`${base}/${id}`) : this.#client.get(base),
            create: (data)      => this.#client.put(base, data),
            edit:   (id, data)  => this.#client.patch(`${base}/${id}`, data),
            delete: (id)        => this.#client.del(`${base}/${id}`),
        };
    }

    premiums(courseId) {
        const client = this.#client;
        const base = `/courses/${courseId}/premiums`;
        return {
            get:    (id = null) => id ? client.get(`${base}/${id}`) : client.get(base),
            /** Public premiums list with items, for the public course page. */
            getPublic: () => client.get(`${base}/public`),
            create: (data)      => client.put(base, data),
            edit:   (id, data)  => client.patch(`${base}/${id}`, data),
            delete: (id)        => client.del(`${base}/${id}`),
            /** Dates one premium is offered on. `set(dateIds)` replaces the whole set; the premium must have a non-individual sessions item to take any (422 `course_premiums.dates_not_allowed` / `date_not_in_course`). */
            dates:  (premiumId) => ({
                get: () => client.get(`${base}/${premiumId}/dates`),
                set: (dateIds) => client.put(`${base}/${premiumId}/dates`, { date_ids: dateIds }),
            }),
            items:  (premiumId) => {
                const iBase = `${base}/${premiumId}/items`;
                return {
                    get:    (id = null) => id ? client.get(`${iBase}/${id}`) : client.get(iBase),
                    create: (data)      => client.put(iBase, data),
                    edit:   (id, data)  => client.patch(`${iBase}/${id}`, data),
                    delete: (id)        => client.del(`${iBase}/${id}`),
                };
            },
        };
    }

    levels(courseId) {
        const client = this.#client;
        const base = `/courses/${courseId}/levels`;
        return {
            get:    (id = null) => id ? client.get(`${base}/${id}`) : client.get(base),
            create: (data)      => client.put(base, data),
            edit:   (id, data)  => client.patch(`${base}/${id}`, data),
            delete: (id)        => client.del(`${base}/${id}`),
            lessons: (levelId) => {
                const lBase = `${base}/${levelId}/lessons`;
                return {
                    get:    (id = null) => id ? client.get(`${lBase}/${id}`) : client.get(lBase),
                    create: (data)      => client.put(lBase, data),
                    edit:   (id, data)  => client.patch(`${lBase}/${id}`, data),
                    delete: (id)        => client.del(`${lBase}/${id}`),
                    /** Player: the ad to show after this lesson in `language` (an iso from `languages.get()`) — `{ ad: null | { id, title, link, media: { type, url } } }`. Counts as one view. */
                    serveAd: (lessonId, language) => client.post(`${lBase}/${lessonId}/ad`, { language }),
                    /** Player: counts what the student did with a served ad — `event` is 'skip' or 'click' ("learn more"). */
                    trackAd: (lessonId, adId, event) => client.post(`${lBase}/${lessonId}/ad/${adId}/${event}`),
                    materials: (lessonId) => {
                        const mBase = `${lBase}/${lessonId}/materials`;
                        return {
                            get:    (id = null) => id ? client.get(`${mBase}/${id}`) : client.get(mBase),
                            create: (data)      => client.put(mBase, data),
                            edit:   (id, data)  => client.patch(`${mBase}/${id}`, data),
                            delete: (id)        => client.del(`${mBase}/${id}`),
                        };
                    },
                };
            },
        };
    }
}
