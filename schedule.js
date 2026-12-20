(() => {
    const calendarGrid = document.getElementById("calendar-grid");
    const monthHeading = document.getElementById("calendar-month");
    const previousButton = document.getElementById("calendar-previous");
    const nextButton = document.getElementById("calendar-next");
    const downloadButton = document.getElementById("calendar-download");

    const firstClassDate = "2026-08-24";
    const lastClassDate = "2026-12-03";
    const redefinedDate = "2026-12-01";
    const noClassDates = new Map([
        ["2026-09-07", "Labor Day — no classes"],
        ["2026-11-25", "Reading Day — no classes"],
        ["2026-11-26", "Thanksgiving Holiday — no classes"],
        ["2026-11-27", "Thanksgiving Holiday — no classes"],
        ["2026-12-04", "Reading Day — no classes"]
    ]);
    // Topics follow the 2025 syllabus and available Python p5 practicals by semester week.
    const weeklyTopics = [
        { lecture: "Parametric vs. implicit functions", lab: "Python p5 setup and coordinate frames" },
        { lecture: "Analytic geometry and implicit functions", lab: "Implicit functions and blobby shapes" },
        { lecture: "Working with images", lab: "Unreal setup and Blueprint scripting" },
        { lecture: "Image composition", lab: "Image masks, green screen, and bubble animation" },
        { lecture: "Image filtering and convolution", lab: "Unreal textures, materials and meshes" },
        { lecture: "Matrices and basic linear algebra", lab: "Convolution: blur, high-pass, and edge detection" },
        { lecture: "Linear transformations with matrices", lab: "Unreal shaders and lighting" },
        { lecture: "Affine transformations and homogeneous coordinates", lab: "Affine transforms: stars and planets" },
        { lecture: "Affine transformations and barycentric coordinates", lab: "Unreal character controller" },
        { lecture: "Interpolation across a surface", lab: "Triangle scan conversion and interpolated color" },
        { lecture: "2D points and vectors in homogeneous coordinates", lab: "Unreal animation" },
        { lecture: "Scene graphs and 3D transformations", lab: "3D robot-arm geometry and joint transformations" },
        { lecture: "Projection transformations", lab: "Unreal user interfaces" },
        { lecture: null, lab: "One-point perspective projection" },
        { lecture: "Data structures", lab: "Building a simple game in Unreal" }
    ];
    const calendarMarkers = [
        { date: firstClassDate, kind: "term", title: "First day of classes" },
        { date: "2026-09-07", kind: "holiday", title: noClassDates.get("2026-09-07") },
        { date: "2026-11-25", kind: "holiday", title: noClassDates.get("2026-11-25") },
        { date: "2026-11-26", kind: "holiday", title: noClassDates.get("2026-11-26") },
        { date: "2026-11-27", kind: "holiday", title: noClassDates.get("2026-11-27") },
        { date: redefinedDate, kind: "redefined", title: "Fall redefined day — attend Friday classes" },
        { date: lastClassDate, kind: "term", title: "Last day of classes" },
        { date: "2026-12-04", kind: "holiday", title: noClassDates.get("2026-12-04") }
    ];
    const weekdayMeetings = {
        1: [
            { label: "Lab 501", time: "10:20–11:10 AM", start: "10:20", end: "11:10", room: "ARCC 307" },
            { label: "Lecture", time: "3:00–3:50 PM", start: "15:00", end: "15:50", room: "" },
            { label: "Lab 502", time: "4:30–5:20 PM", start: "16:30", end: "17:20", room: "LAAH 242" }
        ],
        2: [
            { label: "Lab 504", time: "8:00–8:50 AM", start: "08:00", end: "08:50", room: "ARCC 307" },
            { label: "Lab 503", time: "3:00–3:50 PM", start: "15:00", end: "15:50", room: "ARCC 206C" }
        ],
        3: [
            { label: "Lab 501", time: "10:20–11:10 AM", start: "10:20", end: "11:10", room: "ARCC 307" },
            { label: "Lecture", time: "3:00–3:50 PM", start: "15:00", end: "15:50", room: "" },
            { label: "Lab 502", time: "4:30–5:20 PM", start: "16:30", end: "17:20", room: "LAAH 242" }
        ],
        4: [
            { label: "Lab 504", time: "8:00–8:50 AM", start: "08:00", end: "08:50", room: "ARCC 307" },
            { label: "Lab 503", time: "3:00–3:50 PM", start: "15:00", end: "15:50", room: "ARCC 206C" }
        ],
        5: [
            { label: "Lab 500", time: "9:10–10:50 AM", start: "09:10", end: "10:50", room: "ARCC 206C" }
        ]
    };

    const dateFromKey = (key) => {
        const [year, month, day] = key.split("-").map(Number);
        return new Date(Date.UTC(year, month - 1, day));
    };
    const dateKey = (date) => [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, "0"),
        String(date.getUTCDate()).padStart(2, "0")
    ].join("-");
    const nextDateKey = (key) => {
        const date = dateFromKey(key);
        date.setUTCDate(date.getUTCDate() + 1);
        return dateKey(date);
    };
    const monthNumber = (date) => date.getUTCFullYear() * 12 + date.getUTCMonth();
    const firstDate = dateFromKey(firstClassDate);
    const lastDate = dateFromKey(lastClassDate);
    const markerByDate = new Map(calendarMarkers.map((marker) => [marker.date, marker]));

    const classEvents = [];
    for (const date = new Date(firstDate); date <= lastDate; date.setUTCDate(date.getUTCDate() + 1)) {
        const key = dateKey(date);
        if (noClassDates.has(key)) continue;

        const weekday = key === redefinedDate ? 5 : date.getUTCDay();
        const weekIndex = Math.floor((date.getTime() - firstDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
        for (const meeting of weekdayMeetings[weekday] ?? []) {
            const topic = weeklyTopics[weekIndex]?.[meeting.label === "Lecture" ? "lecture" : "lab"] ?? null;
            classEvents.push({ ...meeting, date: key, topic, kind: key === redefinedDate ? "redefined" : "class" });
        }
    }

    const eventsByDate = new Map();
    for (const event of classEvents) {
        const events = eventsByDate.get(event.date) ?? [];
        events.push(event);
        eventsByDate.set(event.date, events);
    }

    function appendEvent(cell, event) {
        const element = document.createElement("div");
        element.className = `calendar-event calendar-event--${event.kind}`;

        if (event.label) {
            const title = document.createElement("span");
            title.className = "calendar-event__title";
            title.textContent = event.label;
            element.append(title);
        }

        if (event.time) {
            const time = document.createElement("span");
            time.className = "calendar-event__detail";
            time.textContent = event.time;
            element.append(time);
        }

        if (event.room) {
            const room = document.createElement("span");
            room.className = "calendar-event__detail";
            room.textContent = event.room;
            element.append(room);
        }

        if (event.topic) {
            const topic = document.createElement("span");
            topic.className = "calendar-event__topic";
            topic.textContent = event.topic;
            element.append(topic);
        }

        cell.append(element);
    }

    function renderMonth(year, month) {
        const monthStart = new Date(Date.UTC(year, month, 1));
        const startWeekday = monthStart.getUTCDay();
        const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        const weekCount = Math.ceil((startWeekday + daysInMonth) / 7);
        const rows = document.createDocumentFragment();

        monthHeading.textContent = monthStart.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
            timeZone: "UTC"
        });

        for (let week = 0; week < weekCount; week += 1) {
            const row = document.createElement("tr");
            for (let weekday = 0; weekday < 7; weekday += 1) {
                const dayNumber = week * 7 + weekday - startWeekday + 1;
                const cell = document.createElement("td");

                if (dayNumber < 1 || dayNumber > daysInMonth) {
                    cell.className = "calendar-day--offterm";
                    cell.setAttribute("aria-hidden", "true");
                    row.append(cell);
                    continue;
                }

                const key = dateKey(new Date(Date.UTC(year, month, dayNumber)));
                const marker = markerByDate.get(key);
                const noClassLabel = noClassDates.get(key);
                const meetings = eventsByDate.get(key) ?? [];
                cell.className = "calendar-day";
                if (noClassLabel) cell.classList.add("calendar-day--holiday");
                if (key < firstClassDate || key > lastClassDate) cell.classList.add("calendar-day--offterm");
                cell.dataset.date = key;

                const dayNumberElement = document.createElement("time");
                dayNumberElement.className = "calendar-day__number";
                dayNumberElement.dateTime = key;
                dayNumberElement.textContent = String(dayNumber);
                cell.append(dayNumberElement);

                if (marker) {
                    const markerElement = document.createElement("div");
                    markerElement.className = `calendar-day__marker calendar-day__marker--${marker.kind}`;
                    markerElement.textContent = marker.title;
                    cell.append(markerElement);
                }

                for (const meeting of meetings) appendEvent(cell, meeting);
                row.append(cell);
            }
            rows.append(row);
        }

        calendarGrid.replaceChildren(rows);
        previousButton.disabled = monthNumber(monthStart) <= monthNumber(firstDate);
        nextButton.disabled = monthNumber(monthStart) >= monthNumber(lastDate);
    }

    let activeMonth = dateFromKey(firstClassDate);

    previousButton.addEventListener("click", () => {
        activeMonth = new Date(Date.UTC(activeMonth.getUTCFullYear(), activeMonth.getUTCMonth() - 1, 1));
        renderMonth(activeMonth.getUTCFullYear(), activeMonth.getUTCMonth());
    });

    nextButton.addEventListener("click", () => {
        activeMonth = new Date(Date.UTC(activeMonth.getUTCFullYear(), activeMonth.getUTCMonth() + 1, 1));
        renderMonth(activeMonth.getUTCFullYear(), activeMonth.getUTCMonth());
    });

    function escapeIcsText(value) {
        return value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
    }

    function timedEventToIcs(event, stamp) {
        const section = event.label === "Lecture" ? "Lecture" : event.label;
        const meetingDescription = event.kind === "redefined"
            ? "Fall redefined day: attend Friday classes."
            : `${section} meeting in the Fall 2026 weekly schedule.`;
        const description = event.topic
            ? `${meetingDescription} Topic: ${event.topic}. Topics follow the 2025 syllabus and available Python p5 practical materials by semester week.`
            : meetingDescription;
        const uid = `vist272-${event.date}-${section.toLowerCase().replaceAll(" ", "-")}@calendar.local`;
        const lines = [
            "BEGIN:VEVENT",
            `UID:${uid}`,
            `DTSTAMP:${stamp}`,
            `DTSTART;TZID=America/Chicago:${event.date.replaceAll("-", "")}T${event.start.replace(":", "")}00`,
            `DTEND;TZID=America/Chicago:${event.date.replaceAll("-", "")}T${event.end.replace(":", "")}00`,
            `SUMMARY:${escapeIcsText(`VIST 272 ${section}`)}`,
            `DESCRIPTION:${escapeIcsText(description)}`
        ];
        if (event.room) lines.push(`LOCATION:${escapeIcsText(event.room)}`);
        lines.push("END:VEVENT");
        return lines.join("\r\n");
    }

    function allDayEventToIcs(marker, stamp) {
        return [
            "BEGIN:VEVENT",
            `UID:vist272-${marker.date}-${marker.kind}@calendar.local`,
            `DTSTAMP:${stamp}`,
            `DTSTART;VALUE=DATE:${marker.date.replaceAll("-", "")}`,
            `DTEND;VALUE=DATE:${nextDateKey(marker.date).replaceAll("-", "")}`,
            `SUMMARY:${escapeIcsText(marker.title.replace("—", "-"))}`,
            `DESCRIPTION:${escapeIcsText("TAMU Fall 2026 academic calendar date.")}`,
            "END:VEVENT"
        ].join("\r\n");
    }

    function downloadCalendar() {
        const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
        const timezone = [
            "BEGIN:VTIMEZONE",
            "TZID:America/Chicago",
            "BEGIN:DAYLIGHT",
            "TZOFFSETFROM:-0600",
            "TZOFFSETTO:-0500",
            "TZNAME:CDT",
            "DTSTART:19700308T020000",
            "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU",
            "END:DAYLIGHT",
            "BEGIN:STANDARD",
            "TZOFFSETFROM:-0500",
            "TZOFFSETTO:-0600",
            "TZNAME:CST",
            "DTSTART:19701101T020000",
            "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU",
            "END:STANDARD",
            "END:VTIMEZONE"
        ].join("\r\n");
        const events = [
            ...calendarMarkers.map((marker) => allDayEventToIcs(marker, stamp)),
            ...classEvents.map((event) => timedEventToIcs(event, stamp))
        ];
        const calendar = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Texas A&M University//VIST 272 Fall 2026//EN",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            timezone,
            ...events,
            "END:VCALENDAR"
        ].join("\r\n");
        const encoder = new TextEncoder();
        const foldedCalendar = calendar.split("\r\n").map((line) => {
            const parts = [];
            let part = "";
            let length = 0;
            for (const char of line) {
                const bytes = encoder.encode(char).length;
                if (length + bytes > 75) {
                    parts.push(part);
                    part = " ";
                    length = 1;
                }
                part += char;
                length += bytes;
            }
            parts.push(part);
            return parts.join("\r\n");
        }).join("\r\n");
        const file = new Blob([`${foldedCalendar}\r\n`], { type: "text/calendar;charset=utf-8" });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = "vist272-fall-2026.ics";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    downloadButton.addEventListener("click", downloadCalendar);
    renderMonth(activeMonth.getUTCFullYear(), activeMonth.getUTCMonth());
})();
