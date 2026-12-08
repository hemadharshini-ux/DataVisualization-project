
let students = [];
let charts = {};

function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = "";
    let quoted = false;

    text = text.replace(/^\uFEFF/, "");

    for (let i = 0; i < text.length; i++) {
        const c = text[i];

        if (c === '"') {
            if (quoted && text[i + 1] === '"') {
                field += '"';
                i++;
            } else {
                quoted = !quoted;
            }
        } else if (c === "," && !quoted) {
            row.push(field.trim());
            field = "";
        } else if ((c === "\n" || c === "\r") && !quoted) {
            if (c === "\r" && text[i + 1] === "\n") i++;
            row.push(field.trim());
            if (row.some(v => v !== "")) rows.push(row);
            row = [];
            field = "";
        } else {
            field += c;
        }
    }

    row.push(field.trim());
    if (row.some(v => v !== "")) rows.push(row);

    if (rows.length < 2) return [];

    const headers = rows[0];

    return rows.slice(1).map(values => {
        const item = {};
        headers.forEach((header, index) => {
            item[header] = values[index] || "";
        });
        return item;
    });
}

function number(value) {
    const result = Number(value);
    return Number.isFinite(result) ? result : 0;
}

function average(values) {
    return values.length
        ? values.reduce((a, b) => a + b, 0) / values.length
        : 0;
}

async function loadSample() {
    try {
        const response = await fetch("data/dataset.csv");
        if (!response.ok) throw new Error("Dataset not found");

        students = parseCSV(await response.text());
        updateDashboard();

        document.getElementById("status").textContent =
            "Sample dataset loaded successfully!";
    } catch (error) {
        document.getElementById("status").textContent =
            "Could not load sample dataset. Please upload a CSV file.";
    }
}

function updateDashboard() {
    if (!students.length) return;

    const marks = students.map(s => number(s.Marks));
    const attendance = students.map(s => number(s.Attendance));

    document.getElementById("totalStudents").textContent =
        students.length;

    document.getElementById("averageMarks").textContent =
        average(marks).toFixed(1);

    document.getElementById("highestMarks").textContent =
        Math.max(...marks);

    document.getElementById("averageAttendance").textContent =
        average(attendance).toFixed(1) + "%";

    renderCharts();
}

function drawChart(id, type, labels, data, title) {
    if (charts[id]) charts[id].destroy();

    charts[id] = new Chart(document.getElementById(id), {
        type: type,
        data: {
            labels: labels,
            datasets: [{
                label: title,
                data: data,
                backgroundColor: [
                    "#7542bd", "#a477e8", "#c5a1ff",
                    "#e0caff", "#56318d", "#8c6ac5",
                    "#b18ae6", "#d7c2fa"
                ],
                borderColor: "#7542bd",
                borderWidth: 2,
                borderRadius: 5
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: type !== "bar" }
            }
        }
    });
}

function renderCharts() {
    const names = students.map(s => s.Student);
    const marks = students.map(s => number(s.Marks));

    drawChart("marksChart", "bar", names, marks, "Marks");

    const departments = {};

    students.forEach(s => {
        departments[s.Department] =
            (departments[s.Department] || 0) + 1;
    });

    drawChart(
        "departmentChart",
        "pie",
        Object.keys(departments),
        Object.values(departments),
        "Students"
    );

    if (charts.studyChart) charts.studyChart.destroy();

    charts.studyChart = new Chart(
        document.getElementById("studyChart"),
        {
            type: "scatter",
            data: {
                datasets: [{
                    label: "Study Hours vs Marks",
                    data: students.map(s => ({
                        x: number(s.Study_Hours),
                        y: number(s.Marks)
                    })),
                    backgroundColor: "#7542bd"
                }]
            },
            options: {
                responsive: true,
                scales: {
                    x: { title: { display: true, text: "Study Hours" } },
                    y: { title: { display: true, text: "Marks" } }
                }
            }
        }
    );

    const attendance = students.map(s => number(s.Attendance));

    const groups = {
        "Below 80%": attendance.filter(v => v < 80).length,
        "80–89%": attendance.filter(v => v >= 80 && v < 90).length,
        "90–100%": attendance.filter(v => v >= 90).length
    };

    drawChart(
        "attendanceChart",
        "doughnut",
        Object.keys(groups),
        Object.values(groups),
        "Students"
    );
}

document.getElementById("csvFile").addEventListener("change", event => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = e => {
        const result = parseCSV(e.target.result);
        const required = [
            "Student", "Department", "Gender",
            "Study_Hours", "Attendance", "Marks"
        ];

        if (!result.length || !required.every(key => key in result[0])) {
            document.getElementById("status").textContent =
                "Invalid CSV. Please use the required column names.";
            return;
        }

        students = result;
        updateDashboard();

        document.getElementById("status").textContent =
            "Your CSV dataset uploaded successfully!";
    };

    reader.readAsText(file);
});

loadSample();
