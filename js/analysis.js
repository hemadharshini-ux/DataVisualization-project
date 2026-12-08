
let analysisData = [];
let analysisCharts = {};

async function loadAnalysisData() {
    try {
        const response = await fetch("data/dataset.csv");

        if (!response.ok) {
            throw new Error("Dataset not found");
        }

        const csv = await response.text();
        analysisData = parseAnalysisCSV(csv);

        if (!analysisData.length) {
            throw new Error("Dataset is empty");
        }

        updateAnalysis();

        document.getElementById("analysisStatus").textContent =
            "Analysis completed successfully!";
    } catch (error) {
        document.getElementById("analysisStatus").textContent =
            "Unable to load sample dataset: " + error.message;
    }
}

function parseAnalysisCSV(text) {
    const lines = text.trim().split(/\r?\n/);
    const headers = lines[0].split(",").map(h => h.trim());

    return lines.slice(1).filter(line => line.trim()).map(line => {
        const values = line.split(",");
        const item = {};

        headers.forEach((header, index) => {
            item[header] = values[index]?.trim() || "";
        });

        return item;
    });
}

function getValues(column) {
    return analysisData
        .map(s => Number(s[column]))
        .filter(Number.isFinite);
}

function mean(values) {
    return values.reduce((a, b) => a + b, 0) / values.length;
}

function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    return sorted.length % 2
        ? sorted[mid]
        : (sorted[mid - 1] + sorted[mid]) / 2;
}

function standardDeviation(values) {
    const avg = mean(values);
    const variance = mean(values.map(v => (v - avg) ** 2));
    return Math.sqrt(variance);
}

function updateAnalysis() {
    const marks = getValues("Marks");
    const attendance = getValues("Attendance");
    const hours = getValues("Study_Hours");

    document.getElementById("meanMarks").textContent =
        mean(marks).toFixed(2);

    document.getElementById("medianMarks").textContent =
        median(marks).toFixed(2);

    document.getElementById("minMarks").textContent =
        Math.min(...marks);

    document.getElementById("maxMarks").textContent =
        Math.max(...marks);

    renderStatistics(marks, attendance, hours);
    renderAnalysisCharts(marks, attendance, hours);
    generateInsights(marks, attendance, hours);
}

function renderStatistics(marks, attendance, hours) {
    const metrics = [
        ["Mean", mean],
        ["Median", median],
        ["Minimum", values => Math.min(...values)],
        ["Maximum", values => Math.max(...values)],
        ["Standard Deviation", standardDeviation]
    ];

    const columns = [marks, attendance, hours];
    const body = document.getElementById("statisticsBody");

    body.innerHTML = "";

    metrics.forEach(([name, calculation]) => {
        const row = document.createElement("tr");

        const metricCell = document.createElement("td");
        metricCell.textContent = name;
        row.appendChild(metricCell);

        columns.forEach(values => {
            const cell = document.createElement("td");
            cell.textContent = calculation(values).toFixed(2);
            row.appendChild(cell);
        });

        body.appendChild(row);
    });
}

function drawAnalysisChart(id, type, labels, values, title) {
    if (analysisCharts[id]) {
        analysisCharts[id].destroy();
    }

    analysisCharts[id] = new Chart(
        document.getElementById(id),
        {
            type: type,
            data: {
                labels: labels,
                datasets: [{
                    label: title,
                    data: values,
                    backgroundColor: "#a477e8",
                    borderColor: "#7542bd",
                    borderWidth: 2,
                    borderRadius: 5,
                    tension: 0.3
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: type !== "bar" }
                }
            }
        }
    );
}

function renderAnalysisCharts(marks, attendance, hours) {

    // Marks histogram
    const bins = {
        "50–59": 0,
        "60–69": 0,
        "70–79": 0,
        "80–89": 0,
        "90–100": 0
    };

    marks.forEach(mark => {
        if (mark >= 50 && mark < 60) bins["50–59"]++;
        else if (mark < 70 && mark >= 60) bins["60–69"]++;
        else if (mark < 80 && mark >= 70) bins["70–79"]++;
        else if (mark < 90 && mark >= 80) bins["80–89"]++;
        else if (mark >= 90 && mark <= 100) bins["90–100"]++;
    });

    drawAnalysisChart(
        "histogramChart",
        "bar",
        Object.keys(bins),
        Object.values(bins),
        "Number of Students"
    );

    // Attendance vs marks
    if (analysisCharts.attendanceMarksChart) {
        analysisCharts.attendanceMarksChart.destroy();
    }

    analysisCharts.attendanceMarksChart = new Chart(
        document.getElementById("attendanceMarksChart"),
        {
            type: "scatter",
            data: {
                datasets: [{
                    label: "Attendance vs Marks",
                    data: analysisData.map(s => ({
                        x: Number(s.Attendance),
                        y: Number(s.Marks)
                    })).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y)),
                    backgroundColor: "#7542bd"
                }]
            },
            options: {
                responsive: true,
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: "Attendance (%)"
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: "Marks"
                        }
                    }
                }
            }
        }
    );

    // Department average marks
    const departments = {};

    analysisData.forEach(s => {
        const department = s.Department;
        if (!departments[department]) departments[department] = [];
        departments[department].push(Number(s.Marks));
    });

    const departmentNames = Object.keys(departments);
    const departmentAverages = departmentNames.map(name =>
        mean(departments[name])
    );

    drawAnalysisChart(
        "departmentMarksChart",
        "bar",
        departmentNames,
        departmentAverages,
        "Average Marks"
    );

    // Study hours distribution
    const hourGroups = {};

    hours.forEach(hour => {
        const label = hour + " Hours";
        hourGroups[label] = (hourGroups[label] || 0) + 1;
    });

    drawAnalysisChart(
        "studyHoursChart",
        "bar",
        Object.keys(hourGroups),
        Object.values(hourGroups),
        "Number of Students"
    );
}

function generateInsights(marks, attendance, hours) {
    const insights = [];

    const avgMarks = mean(marks);
    const avgAttendance = mean(attendance);
    const avgHours = mean(hours);

    const topStudent = analysisData.reduce((best, current) =>
        Number(current.Marks) > Number(best.Marks) ? current : best
    );

    insights.push(
        "Average student marks are " + avgMarks.toFixed(2) + "."
    );

    insights.push(
        "Average attendance is " + avgAttendance.toFixed(2) + "%."
    );

    insights.push(
        "Students study an average of " + avgHours.toFixed(2) + " hours."
    );

    insights.push(
        topStudent.Student + " achieved the highest marks of " +
        topStudent.Marks + "."
    );

    const list = document.getElementById("insightsList");
    list.innerHTML = "";

    insights.forEach(insight => {
        const li = document.createElement("li");
        li.textContent = insight;
        list.appendChild(li);
    });
}

loadAnalysisData();
