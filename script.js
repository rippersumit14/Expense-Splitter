// ===== 1. Storage + State =====
const STORAGE_KEYS = { 
    PEOPLE: "exp-split-people",
    EXPENSES: "exp-split-expenses"
};

let people = [];
let expenses = [];

// ===== 2. LocalStorage helpers =====
function loadData() {
    people = JSON.parse(localStorage.getItem(STORAGE_KEYS.PEOPLE)) || [];
    expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.EXPENSES)) || [];
}

function saveData() {
    localStorage.setItem(STORAGE_KEYS.PEOPLE, JSON.stringify(people));
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
}

// ===== 3. DOM references =====
const personForm = document.getElementById("person-form");
const personNameInput = document.getElementById("person-name");
const peopleChips = document.getElementById("people-chips");
const groupCount = document.getElementById("group-count");

const expenseForm = document.getElementById("expense-form");
const expenseDescInput = document.getElementById("expense-desc");
const expenseAmountInput = document.getElementById("expense-amount");
const expensePayerSelect = document.getElementById("expense-payer");
const participantsContainer = document.getElementById("participants-checkboxes");

const summaryGrid = document.getElementById("summary-grid");
const expenseList = document.getElementById("expense-list");
const clearBtn = document.getElementById("clear-data");

// ===== 4. Add Person =====
function addPerson(name) {
    const trimmed = name.trim();
    if (!trimmed || people.includes(trimmed)) return;
    
    people.push(trimmed);
    saveData();
    renderAll();
}

personForm.addEventListener("submit", (e) => {
    e.preventDefault();
    addPerson(personNameInput.value);
    personNameInput.value = "";
});

// ===== 5. Render Helpers =====
function renderPayerSelect() {
    expensePayerSelect.innerHTML = '<option value="">Select person</option>';
    people.forEach((person) => {
        const opt = document.createElement("option");
        opt.value = person;
        opt.textContent = person;
        expensePayerSelect.appendChild(opt);
    });
}

function renderParticipantsCheckboxes() {
    participantsContainer.innerHTML = "";
    people.forEach((person) => {
        const id = `participant-${person}`;
        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.value = person;
        checkbox.id = id;
        const text = document.createElement("span");
        text.textContent = person;
        
        label.appendChild(checkbox);
        label.appendChild(text);
        participantsContainer.appendChild(label);
    });
}

// ===== 6. SINGLE renderPeople (fixed) =====
function renderPeople() {
    peopleChips.innerHTML = "";
    
    people.forEach((person) => {
        const span = document.createElement("span");
        span.className = "chip";
        span.textContent = person;
        peopleChips.appendChild(span);
    });
    
    groupCount.textContent = people.length === 0 ? "0 people" : 
                            people.length === 1 ? "1 person" : 
                            `${people.length} people`;
    
    renderPayerSelect();
    renderParticipantsCheckboxes();
}

// ===== 7. Add Expense =====
function addExpense({ description, amount, paidBy, participants }) {
    const trimmedDesc = description.trim();
    const numAmount = Number(amount);
    
    if (!trimmedDesc || !numAmount || !paidBy) return;
    
    const finalParticipants = participants.length > 0 ? participants : [...people];
    
    const expense = {
        id: Date.now().toString(),
        description: trimmedDesc,
        amount: numAmount,
        paidBy,
        participants: finalParticipants,
        createdAt: new Date().toISOString(),
    };
    
    expenses.push(expense);
    saveData();
    renderAll();
}

expenseForm.addEventListener("submit", (e) => {
    e.preventDefault();
    
    const selectedParticipants = Array.from(
        participantsContainer.querySelectorAll("input[type=checkbox]:checked")
    ).map((cb) => cb.value);
    
    addExpense({
        description: expenseDescInput.value,
        amount: expenseAmountInput.value,
        paidBy: expensePayerSelect.value,
        participants: selectedParticipants,
    });
    
    expenseDescInput.value = "";
    expenseAmountInput.value = "";
    expensePayerSelect.value = "";
    participantsContainer.querySelectorAll("input[type=checkbox]")
        .forEach((cb) => (cb.checked = false));
});

// ===== 8. Balance Calculation =====
function calculateBalances() {
    const balances = {};
    people.forEach((p) => (balances[p] = 0));
    
    for (const exp of expenses) {
        const share = exp.amount / exp.participants.length;
        balances[exp.paidBy] += exp.amount - share;
        
        exp.participants.forEach((person) => {
            if (person === exp.paidBy) return;
            balances[person] -= share;
        });
    }
    
    return balances;
}

// ===== 9. Render Summary =====
function renderSummary() {
    const balances = calculateBalances();
    summaryGrid.innerHTML = "";
    
    if (people.length === 0) {
        summaryGrid.innerHTML = "<p class='hint'>Add people and expenses to see balances.</p>";
        return;
    }
    
    people.forEach((person) => {
        const card = document.createElement("div");
        card.className = "summary-card";
        
        const header = document.createElement("div");
        header.className = "summary-card-header";
        
        const nameEl = document.createElement("span");
        nameEl.className = "summary-name";
        nameEl.textContent = person;
        
        const badge = document.createElement("span");
        badge.className = "summary-badge";
        badge.textContent = balances[person] >= 0 ? "Will receive" : "Should pay";
        
        header.appendChild(nameEl);
        header.appendChild(badge);
        
        const amountEl = document.createElement("div");
        amountEl.className = "summary-amount";
        const rounded = Math.round(balances[person] * 100) / 100;
        
        if (rounded > 0) {
            amountEl.classList.add("positive");
            amountEl.textContent = `+₹${rounded}`;
        } else if (rounded < 0) {
            amountEl.classList.add("negative");
            amountEl.textContent = `-₹${Math.abs(rounded)}`;
        } else {
            amountEl.textContent = "₹0";
        }
        
        const caption = document.createElement("div");
        caption.className = "summary-caption";
        caption.textContent = rounded > 0 ? "Others owe this person." : 
                             rounded < 0 ? "This person owes others." : 
                             "All settled for now.";
        
        card.appendChild(header);
        card.appendChild(amountEl);
        card.appendChild(caption);
        summaryGrid.appendChild(card);
    });
}

// ===== 10. Render Expenses (NEW - was missing) =====
function renderExpenses() {
    expenseList.innerHTML = "";
    
    if (expenses.length === 0) {
        const li = document.createElement("li");
        li.className = "hint";
        li.textContent = "No expenses yet. Add one to get started.";
        expenseList.appendChild(li);
        return;
    }
    
    expenses.slice().reverse().forEach((exp) => {
        const li = document.createElement("li");
        li.className = "expense-item";
        
        const main = document.createElement("div");
        main.className = "expense-main";
        const desc = document.createElement("span");
        desc.className = "expense-desc";
        desc.textContent = exp.description;
        
        const meta = document.createElement("span");
        meta.className = "expense-meta";
        meta.textContent = `Paid by ${exp.paidBy}`;
        
        main.appendChild(desc);
        main.appendChild(meta);
        
        const amount = document.createElement("span");
        amount.className = "expense-amount";
        amount.textContent = `₹${exp.amount}`;
        
        const participants = document.createElement("span");
        participants.className = "expense-people";
        participants.textContent = exp.participants.length === people.length 
            ? "Split among everyone" 
            : `With ${exp.participants.join(", ")}`;
        
        li.appendChild(main);
        li.appendChild(amount);
        li.appendChild(participants);
        expenseList.appendChild(li);
    });
}

// ===== 11. Master render =====
function renderAll() {
    renderPeople();
    renderSummary();
    renderExpenses();
}

// ===== 12. Clear all =====
clearBtn.addEventListener("click", () => {
    if (!confirm("Clear all people and expenses?")) return;
    people = [];
    expenses = [];
    saveData();
    renderAll();
});

// ===== 13. Initialize =====
loadData();
renderAll();
