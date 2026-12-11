
const root = document.getElementById("app");
const type = root.dataset.type;

const configurations = {
    student: {
        key: "portfolio_students",
        title: "Student",
        fields: [
            ["roll", "Roll Number"],
            ["name", "Student Name"],
            ["course", "Course"],
            ["age", "Age"]
        ]
    },
    bank: {
        key: "portfolio_bank",
        title: "Account",
        fields: [
            ["account", "Account Number"],
            ["name", "Account Holder"]
        ]
    },
    library: {
        key: "portfolio_books",
        title: "Book",
        fields: [
            ["id", "Book ID"],
            ["name", "Book Name"],
            ["author", "Author"]
        ]
    }
};

const config = configurations[type];
let records = JSON.parse(
    localStorage.getItem(config.key) || "[]"
);

let transactions = JSON.parse(
    localStorage.getItem("portfolio_bank_transactions") || "[]"
);

function save() {
    localStorage.setItem(config.key, JSON.stringify(records));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function money(value) {
    return "₹" + Number(value).toFixed(2);
}

function render() {
    const extra = type === "bank"
        ? `<div class="grid">
             <div class="stat">Accounts<br><strong>${records.length}</strong></div>
             <div class="stat">Total Balance<br><strong>${money(records.reduce((s,r)=>s+r.balance,0))}</strong></div>
             <div class="stat">Transactions<br><strong>${transactions.length}</strong></div>
           </div>`
        : `<div class="stat">Total ${config.title}s<br><strong>${records.length}</strong></div>`;

    root.innerHTML = `
        ${extra}
        <div class="card">
            <h2>Add ${config.title}</h2>
            <form id="addForm">
                ${config.fields.map(([key,label]) => `
                    <label>${label}</label>
                    <input name="${key}" placeholder="Enter ${label}" required>
                `).join("")}
                <button type="submit">Add ${config.title}</button>
            </form>
        </div>

        ${type === "bank" ? bankActions() : ""}

        ${type === "library" ? `
            <input id="search" placeholder="Search books by name or author">
        ` : type === "student" ? `
            <input id="search" placeholder="Search students by name or roll number">
        ` : ""}

        <h2>${config.title} Records</h2>
        <div class="table-wrap">
            <table>
                <thead id="tableHead"></thead>
                <tbody id="tableBody"></tbody>
            </table>
        </div>

        ${type === "bank" ? transactionHistory() : ""}
    `;

    document.getElementById("addForm").addEventListener("submit", addRecord);

    if (type !== "bank") {
        document.getElementById("search").addEventListener("input", showRecords);
    }

    showRecords();
}

function addRecord(event) {
    event.preventDefault();

    const form = new FormData(event.target);
    const record = {};

    for (const [key] of config.fields) {
        record[key] = String(form.get(key)).trim();
    }

    if (records.some(r =>
        config.fields[0] && r[config.fields[0][0]] ===
        record[config.fields[0][0]]
    )) {
        alert("This ID already exists!");
        return;
    }

    if (type === "bank") {
        record.balance = 0;
    }

    if (type === "library") {
        record.status = "Available";
    }

    records.push(record);
    save();
    render();
}

function showRecords() {
    const head = document.getElementById("tableHead");
    const body = document.getElementById("tableBody");

    const columns = config.fields.map(field => field[1]);

    if (type === "bank") columns.push("Balance");
    if (type === "library") columns.push("Status");

    head.innerHTML = `
        <tr>
            ${columns.map(c => `<th>${c}</th>`).join("")}
            <th>Actions</th>
        </tr>
    `;

    const search = document.getElementById("search")?.value
        .toLowerCase() || "";

    const filtered = records.filter(record =>
        Object.values(record).some(value =>
            String(value).toLowerCase().includes(search)
        )
    );

    body.innerHTML = filtered.map(record => {
        const index = records.indexOf(record);

        return `
            <tr>
                ${config.fields.map(([key]) =>
                    `<td>${escapeHTML(record[key])}</td>`
                ).join("")}

                ${type === "bank"
                    ? `<td>${money(record.balance)}</td>` : ""}

                ${type === "library"
                    ? `<td>${escapeHTML(record.status)}</td>` : ""}

                <td>
                    ${type === "bank" ? `
                        <button onclick="bankTransaction(${index},'deposit')">Deposit</button>
                        <button onclick="bankTransaction(${index},'withdraw')">Withdraw</button>
                    ` : ""}

                    ${type === "library" ? `
                        <button onclick="changeBook(${index})">
                            ${record.status === "Available" ? "Issue" : "Return"}
                        </button>
                    ` : ""}

                    <button class="secondary" onclick="editRecord(${index})">Edit</button>
                    <button class="delete" onclick="deleteRecord(${index})">Delete</button>
                </td>
            </tr>
        `;
    }).join("") || `<tr><td colspan="${columns.length + 1}">No records found</td></tr>`;
}

function editRecord(index) {
    const record = records[index];

    for (const [key, label] of config.fields) {
        const value = prompt("Enter new " + label, record[key]);

        if (value === null) return;
        if (!value.trim()) {
            alert(label + " cannot be empty.");
            return;
        }

        record[key] = value.trim();
    }

    save();
    render();
}

function deleteRecord(index) {
    if (!confirm("Are you sure you want to delete this record?")) return;

    records.splice(index, 1);
    save();
    render();
}

function bankActions() {
    return `
        <div class="card">
            <h2>Bank Operations</h2>
            <p>Select an account in the records table to deposit or withdraw.</p>
        </div>
    `;
}

function bankTransaction(index, action) {
    const amount = Number(prompt("Enter amount:"));

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid positive amount.");
        return;
    }

    const account = records[index];

    if (action === "withdraw" && amount > account.balance) {
        alert("Insufficient balance!");
        return;
    }

    account.balance += action === "deposit" ? amount : -amount;

    transactions.push({
        account: account.account,
        action,
        amount,
        date: new Date().toLocaleString()
    });

    localStorage.setItem(
        "portfolio_bank_transactions",
        JSON.stringify(transactions)
    );

    save();
    render();
}

function transactionHistory() {
    return `
        <div class="card">
            <h2>Transaction History</h2>
            <div class="table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>Account</th>
                            <th>Type</th>
                            <th>Amount</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${transactions.map(t => `
                            <tr>
                                <td>${escapeHTML(t.account)}</td>
                                <td>${escapeHTML(t.action)}</td>
                                <td>${money(t.amount)}</td>
                                <td>${escapeHTML(t.date)}</td>
                            </tr>
                        `).join("") || "<tr><td colspan='4'>No transactions yet</td></tr>"}
                    </tbody>
                </table>
            </div>
        </div>
    `;
}

function changeBook(index) {
    records[index].status =
        records[index].status === "Available" ? "Issued" : "Available";

    save();
    render();
}

render();
