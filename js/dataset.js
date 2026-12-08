
let dataset = [];
let headers = [];
let currentCSV = "";

async function loadSampleDataset() {
    try {
        const response = await fetch("data/dataset.csv");

        if (!response.ok) {
            throw new Error("Sample dataset not found");
        }

        currentCSV = await response.text();
        processDataset(currentCSV);

        document.getElementById("datasetStatus").textContent =
            "Sample dataset loaded successfully!";
    } catch (error) {
        document.getElementById("datasetStatus").textContent =
            "Unable to load sample dataset. Upload a CSV file.";
    }
}

function parseDatasetCSV(text) {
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

    return rows;
}

function processDataset(csv) {
    const rows = parseDatasetCSV(csv);

    if (rows.length < 2) {
        throw new Error("Dataset is empty");
    }

    headers = rows[0];

    dataset = rows.slice(1).map(values => {
        const item = {};

        headers.forEach((header, index) => {
            item[header] = values[index] || "";
        });

        return item;
    });

    updateDataset();
}

function updateDataset() {
    document.getElementById("totalRecords").textContent =
        dataset.length;

    document.getElementById("totalColumns").textContent =
        headers.length;

    let missing = 0;

    dataset.forEach(record => {
        headers.forEach(header => {
            if (!record[header].trim()) missing++;
        });
    });

    document.getElementById("missingValues").textContent = missing;

    document.getElementById("datasetSize").textContent =
        (new Blob([currentCSV]).size / 1024).toFixed(2) + " KB";

    renderTable(dataset);
}

function renderTable(records) {
    const head = document.getElementById("tableHead");
    const body = document.getElementById("tableBody");

    head.innerHTML = "";
    body.innerHTML = "";

    const headerRow = document.createElement("tr");

    headers.forEach(header => {
        const th = document.createElement("th");
        th.textContent = header;
        headerRow.appendChild(th);
    });

    head.appendChild(headerRow);

    records.forEach(record => {
        const tr = document.createElement("tr");

        headers.forEach(header => {
            const td = document.createElement("td");
            td.textContent = record[header];
            tr.appendChild(td);
        });

        body.appendChild(tr);
    });

    document.getElementById("recordCount").textContent =
        "Showing " + records.length + " of " + dataset.length + " records";
}

document.getElementById("csvFile").addEventListener("change", event => {
    const file = event.target.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = e => {
        try {
            currentCSV = e.target.result;
            processDataset(currentCSV);

            document.getElementById("datasetStatus").textContent =
                "Your dataset was uploaded successfully!";
        } catch (error) {
            document.getElementById("datasetStatus").textContent =
                "Invalid CSV file: " + error.message;
        }
    };

    reader.readAsText(file);
});

document.getElementById("loadSample").addEventListener(
    "click", loadSampleDataset
);

document.getElementById("searchInput").addEventListener("input", event => {
    const query = event.target.value.toLowerCase();

    const filtered = dataset.filter(record =>
        headers.some(header =>
            String(record[header]).toLowerCase().includes(query)
        )
    );

    renderTable(filtered);
});

document.getElementById("downloadBtn").addEventListener("click", () => {
    if (!currentCSV) return;

    const blob = new Blob([currentCSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "student_dataset.csv";
    link.click();

    URL.revokeObjectURL(url);
});

loadSampleDataset();

