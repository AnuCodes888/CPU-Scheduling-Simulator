let processes = [];

// A. Add a new process
function addProcess() {
    let pid = document.getElementById("pid").value;
    let arrival = Number(document.getElementById("arrival").value);
    let burst = Number(document.getElementById("burst").value);
    let priority = Number(document.getElementById("priority").value);

    if (pid === "" || document.getElementById("arrival").value === "" ||
        document.getElementById("burst").value === "" ||
        document.getElementById("priority").value === "") {
        alert("Please fill all process details.");
        return;
    }

    if (arrival < 0 || burst <= 0 || priority <= 0) {
        alert("Arrival time must be 0 or more. Burst time and priority must be positive.");
        return;
    }

    if (processes.some(p => p.pid === pid)) {
        alert("Process ID already exists.");
        return;
    }

    processes.push({ pid, arrival, burst, priority });
    displayProcesses();

    document.getElementById("pid").value = "";
    document.getElementById("arrival").value = "";
    document.getElementById("burst").value = "";
    document.getElementById("priority").value = "";
}

// Display process table
function displayProcesses() {
    let table = document.getElementById("processTable");
    table.innerHTML = "";

    processes.forEach((p, index) => {
        table.innerHTML += `
            <tr>
                <td>${p.pid}</td>
                <td>${p.arrival}</td>
                <td>${p.burst}</td>
                <td>${p.priority}</td>
                <td>
                    <button class="delete-btn" onclick="deleteProcess(${index})">
                        Delete
                    </button>
                </td>
            </tr>`;
    });

    document.getElementById("totalProcesses").textContent = processes.length;
}

// A. Delete a process
function deleteProcess(index) {
    processes.splice(index, 1);
    displayProcesses();

    document.getElementById("gantt").innerHTML =
        '<p class="empty-message">Calculate to view Gantt chart.</p>';

    document.getElementById("results").innerHTML =
        '<p class="empty-message">Calculate to view results.</p>';
}

// B. Reset all data
function resetAll() {
    processes = [];
    displayProcesses();

    document.getElementById("gantt").innerHTML =
        '<p class="empty-message">Your Gantt chart will appear here.</p>';

    document.getElementById("results").innerHTML =
        '<p class="empty-message">Calculate an algorithm to view results.</p>';

    document.getElementById("pid").value = "";
    document.getElementById("arrival").value = "";
    document.getElementById("burst").value = "";
    document.getElementById("priority").value = "";
    document.getElementById("quantum").value = "";
}

// C. Show/hide Time Quantum
function toggleQuantum() {
    let algorithm = document.getElementById("algorithm").value;

    document.getElementById("quantumGroup").style.display =
        algorithm === "rr" ? "block" : "none";
}

// Calculate selected scheduling algorithm
function calculate() {
    if (processes.length === 0) {
        alert("Please add at least one process.");
        return;
    }

    let algorithm = document.getElementById("algorithm").value;
    let result;

    if (algorithm === "fcfs") {
        result = fcfs();
    }
    else if (algorithm === "sjf") {
        result = sjf();
    }
    else if (algorithm === "priority") {
        result = priorityScheduling();
    }
    else if (algorithm === "rr") {
        let quantum = Number(document.getElementById("quantum").value);

        if (!Number.isInteger(quantum) || quantum <= 0) {
            alert("Please enter a valid positive Time Quantum.");
            return;
        }

        result = roundRobin(quantum);
    }

    displayResults(result);
}

// FCFS Scheduling
function fcfs() {
    let list = [...processes].sort((a, b) =>
        a.arrival - b.arrival
    );

    let time = 0;
    let gantt = [];
    let results = [];

    list.forEach(p => {
        if (time < p.arrival) {
            gantt.push({
                pid: "Idle",
                start: time,
                end: p.arrival
            });
            time = p.arrival;
        }

        let start = time;
        time += p.burst;

        gantt.push({
            pid: p.pid,
            start: start,
            end: time
        });

        results.push({
            pid: p.pid,
            ct: time,
            tat: time - p.arrival,
            wt: time - p.arrival - p.burst
        });
    });

    return { gantt, results };
}

// SJF Non-Preemptive Scheduling
function sjf() {

    // Create a fresh copy of processes for every calculation
    let list = processes.map(p => ({ ...p, done: false }));

    let time = 0;
    let completed = 0;
    let gantt = [];
    let results = [];

    while (completed < list.length) {
        let available = list.filter(p =>
            !p.done && p.arrival <= time
        );

        if (available.length === 0) {
            let next = Math.min(...list.filter(p => !p.done).map(p => p.arrival));

            gantt.push({
                pid: "Idle",
                start: time,
                end: next
            });

            time = next;
            continue;
        }

        available.sort((a, b) =>
            a.burst - b.burst || a.arrival - b.arrival
        );

        let p = available[0];
        let start = time;

        time += p.burst;
        p.done = true;
        completed++;

        gantt.push({
            pid: p.pid,
            start: start,
            end: time
        });

        results.push({
            pid: p.pid,
            ct: time,
            tat: time - p.arrival,
            wt: time - p.arrival - p.burst
        });
    }

    return { gantt, results };
}

// Priority Non-Preemptive Scheduling
// Smaller priority number means higher priority
function priorityScheduling() {

    // Create a fresh copy of processes for every calculation
    let list = processes.map(p => ({ ...p, done: false }));

    let time = 0;
    let completed = 0;
    let gantt = [];
    let results = [];

    while (completed < list.length) {
        let available = list.filter(p =>
            !p.done && p.arrival <= time
        );

        if (available.length === 0) {
            let next = Math.min(...list.filter(p => !p.done).map(p => p.arrival));

            gantt.push({
                pid: "Idle",
                start: time,
                end: next
            });

            time = next;
            continue;
        }

        available.sort((a, b) =>
            a.priority - b.priority || a.arrival - b.arrival
        );

        let p = available[0];
        let start = time;

        time += p.burst;
        p.done = true;
        completed++;

        gantt.push({
            pid: p.pid,
            start: start,
            end: time
        });

        results.push({
            pid: p.pid,
            ct: time,
            tat: time - p.arrival,
            wt: time - p.arrival - p.burst
        });
    }

    return { gantt, results };
}

// Round Robin Scheduling
function roundRobin(quantum) {
    let list = processes.map(p => ({
        ...p,
        remaining: p.burst
    }));

    list.sort((a, b) => a.arrival - b.arrival);

    let time = 0;
    let completed = 0;
    let index = 0;
    let queue = [];
    let gantt = [];
    let results = [];

    while (completed < list.length) {

        while (index < list.length && list[index].arrival <= time) {
            queue.push(list[index]);
            index++;
        }

        if (queue.length === 0) {
            let next = list[index].arrival;

            gantt.push({
                pid: "Idle",
                start: time,
                end: next
            });

            time = next;
            continue;
        }

        let p = queue.shift();
        let start = time;
        let execution = Math.min(quantum, p.remaining);

        time += execution;
        p.remaining -= execution;

        gantt.push({
            pid: p.pid,
            start: start,
            end: time
        });

        while (index < list.length && list[index].arrival <= time) {
            queue.push(list[index]);
            index++;
        }

        if (p.remaining > 0) {
            queue.push(p);
        } else {
            completed++;

            results.push({
                pid: p.pid,
                ct: time,
                tat: time - p.arrival,
                wt: time - p.arrival - p.burst
            });
        }
    }

    return { gantt, results };
}

// Display Gantt Chart and Results
function displayResults(data) {
    let ganttHTML = "";

    data.gantt.forEach(g => {
        ganttHTML += `
            <div class="gantt-item">
                <div class="gantt-bar ${g.pid === "Idle" ? "idle" : ""}">
                    ${g.pid}
                </div>
                <div class="gantt-time">${g.start} - ${g.end}</div>
            </div>`;
    });

    document.getElementById("gantt").innerHTML = ganttHTML;

    let totalWT = 0;
    let totalTAT = 0;

    let resultsHTML = `
        <table>
            <tr>
                <th>Process</th>
                <th>Completion Time</th>
                <th>Turnaround Time</th>
                <th>Waiting Time</th>
            </tr>`;

    data.results.sort((a, b) => a.pid.localeCompare(b.pid));

    data.results.forEach(r => {
        totalWT += r.wt;
        totalTAT += r.tat;

        resultsHTML += `
            <tr>
                <td>${r.pid}</td>
                <td>${r.ct}</td>
                <td>${r.tat}</td>
                <td>${r.wt}</td>
            </tr>`;
    });

    resultsHTML += `
        </table>
        <div class="averages">
            <p><strong>Average Waiting Time:</strong>
            ${(totalWT / data.results.length).toFixed(2)}</p>

            <p><strong>Average Turnaround Time:</strong>
            ${(totalTAT / data.results.length).toFixed(2)}</p>
        </div>`;

    document.getElementById("results").innerHTML = resultsHTML;
}