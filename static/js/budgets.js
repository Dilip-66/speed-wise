// Budgets JS functionality for SpendWise

const INCOME_EMOJI = {
    'Salary':'💼','Freelance':'💻','Business':'🏢','Investment Returns':'📈',
    'Rental Income':'🏠','Gifts':'🎁','Refunds':'🔄','Savings Withdrawal':'🏦',
    'Side Hustle':'⚡','Commission':'🤝','Interest':'💵','Others':'💰'
};

async function loadBudgets() {
    const today = new Date();
    const currentMonthYear = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

    const listContainer = document.getElementById('budgetsList');
    if (listContainer) listContainer.innerHTML = '<div class="loading-spinner"></div>';

    const [budgetsRes, expensesRes, alertsRes, incomesRes] = await Promise.all([
        apiGet(`/api/budgets?month_year=${currentMonthYear}`),
        apiGet(`/api/expenses/by-category?month=${currentMonthYear}`),
        apiGet(`/api/budgets/alerts?month_year=${currentMonthYear}`),
        apiGet(`/api/incomes?month_year=${currentMonthYear}`)
    ]);

    if (!budgetsRes.success || !expensesRes.success) {
        const err = budgetsRes.error || expensesRes.error || "Failed to load data";
        showToast(err, 'error');
        if (listContainer) listContainer.innerHTML = '';
        return;
    }

    const budgets = budgetsRes.data || [];
    const expensesByCategory = expensesRes.data || {};
    const alerts = (alertsRes.success ? alertsRes.data : []) || [];
    const incomes = (incomesRes.success ? incomesRes.data : []) || [];

    renderAlerts(alerts);
    renderIncomeSummary(incomes, expensesByCategory, currentMonthYear);
    renderIncomeList(incomes);

    const emptyState = document.getElementById('budgetsEmptyState');
    if (budgets.length === 0) {
        if (listContainer) listContainer.innerHTML = '';
        if (emptyState) emptyState.style.display = 'flex';
    } else {
        if (emptyState) emptyState.style.display = 'none';
        if (listContainer) listContainer.innerHTML = '';
        budgets.forEach(budget => {
            const cat = budget.category;
            const limit = parseFloat(budget.limit_amount);
            const catExpenses = expensesByCategory[cat] || [];
            const spent = catExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
            const percentage = limit > 0 ? (spent / limit) * 100 : 0;
            listContainer.insertAdjacentHTML('beforeend', renderBudgetRow(budget, spent, percentage));
        });
    }
}

function renderIncomeSummary(incomes, expensesByCategory, monthYear) {
    const totalIncome = incomes.reduce((sum, inc) => sum + parseFloat(inc.amount || 0), 0);
    let totalSpending = 0;
    let spendingCount = 0;
    for (const catExpenses of Object.values(expensesByCategory)) {
        catExpenses.forEach(exp => {
            totalSpending += parseFloat(exp.amount || 0);
            spendingCount++;
        });
    }
    const balance = totalIncome - totalSpending;

    const incomeTotalEl = document.getElementById('incomeTotal');
    const incomeCountEl = document.getElementById('incomeCount');
    const spendingTotalEl = document.getElementById('spendingTotal');
    const spendingCountEl = document.getElementById('spendingCount');
    const balanceTotalEl = document.getElementById('balanceTotal');
    const balanceStatusEl = document.getElementById('balanceStatus');

    if (incomeTotalEl) incomeTotalEl.textContent = formatCurrency(totalIncome);
    if (incomeCountEl) incomeCountEl.textContent = `${incomes.length} deposit${incomes.length !== 1 ? 's' : ''}`;
    if (spendingTotalEl) spendingTotalEl.textContent = formatCurrency(totalSpending);
    if (spendingCountEl) spendingCountEl.textContent = `${spendingCount} transaction${spendingCount !== 1 ? 's' : ''}`;
    if (balanceTotalEl) {
        balanceTotalEl.textContent = formatCurrency(Math.abs(balance));
        balanceTotalEl.style.color = balance >= 0 ? 'var(--success)' : 'var(--danger)';
    }
    if (balanceStatusEl) {
        balanceStatusEl.textContent = balance >= 0 ? 'Surplus' : 'Deficit';
        balanceStatusEl.style.color = balance >= 0 ? 'var(--success)' : 'var(--danger)';
    }
}

function renderIncomeList(incomes) {
    const listEl = document.getElementById('incomeList');
    const emptyEl = document.getElementById('incomeEmptyState');
    if (!listEl) return;

    if (incomes.length === 0) {
        listEl.innerHTML = '';
        if (emptyEl) emptyEl.style.display = 'flex';
        return;
    }
    if (emptyEl) emptyEl.style.display = 'none';

    listEl.innerHTML = '';
    incomes.forEach(inc => {
        const emoji = INCOME_EMOJI[inc.category] || '💰';
        const typeName = inc.category || inc.notes || 'Income';
        const accountName = inc.account || 'Primary';
        const row = document.createElement('div');
        row.className = 'income-row';
        row.innerHTML = `
            <div class="income-row-info">
                <span class="income-row-emoji">${emoji}</span>
                <div>
                    <div class="income-row-name">${escapeHtml(accountName)} — <span style="color:var(--text-muted);font-weight:400;">${escapeHtml(typeName)}</span></div>
                    <div class="income-row-date">${formatDate(inc.date)}</div>
                </div>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
                <span class="income-row-amount">${formatCurrency(inc.amount)}</span>
                <button class="btn btn-ghost btn-sm" onclick="deleteIncome(${inc.id})" style="color:var(--danger);padding:4px 8px;border:none;background:transparent;cursor:pointer;">🗑</button>
            </div>
        `;
        listEl.appendChild(row);
    });
}

async function deleteIncome(id) {
    if (!confirm('Delete this income entry?')) return;
    const res = await apiDelete(`/api/incomes/${id}`);
    if (res.success) {
        showToast('Income deleted', 'success');
        loadBudgets();
    } else {
        showToast(res.error || 'Failed to delete', 'error');
    }
}

function renderBudgetRow(budget, spent, percentage) {
    const category = budget.category;
    const limit = parseFloat(budget.limit_amount);
    const emoji = getCategoryEmoji(category);

    let progressClass = 'progress-safe';
    if (percentage >= 90) progressClass = 'progress-danger';
    else if (percentage >= 75) progressClass = 'progress-warning';

    const widthPercentage = Math.min(percentage, 100);

    return `
        <div class="budget-row" data-category="${category}">
            <div class="budget-info">
                <div class="budget-category-label">
                    <span style="margin-right: 6px;">${emoji}</span>
                    <span>${category}</span>
                </div>
                <div class="budget-limit-action">
                    <span class="budget-stats-text">
                        <strong>${formatCurrency(spent)}</strong> spent of ${formatCurrency(limit)} (${percentage.toFixed(1)}%)
                    </span>
                    <button class="btn btn-ghost btn-sm" onclick="openEditModal('${category}', ${limit})" style="padding: 4px 10px; border-radius: 6px; cursor: pointer;">
                        ✏️ Edit
                    </button>
                </div>
            </div>
            <div class="budget-progress-container">
                <div class="budget-progress-bar ${progressClass}" style="width: ${widthPercentage}%;"></div>
            </div>
        </div>
    `;
}

function openEditModal(category, currentLimit) {
    const modal = document.getElementById('budgetModal');
    const overlay = document.getElementById('budgetModalOverlay');
    const title = document.getElementById('modalTitle');
    const catSelect = document.getElementById('budgetCategory');
    const limitInput = document.getElementById('budgetLimit');
    const monthInput = document.getElementById('budgetMonth');

    if (modal && overlay) {
        if (title) title.textContent = "Edit Budget Limit";
        if (catSelect) { catSelect.value = category; catSelect.disabled = true; }
        if (limitInput) limitInput.value = currentLimit;
        if (monthInput && !monthInput.value) {
            const today = new Date();
            monthInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        }
        overlay.classList.add('active');
        modal.classList.add('open');
    }
}

function openBudgetModal() {
    const modal = document.getElementById('budgetModal');
    const overlay = document.getElementById('budgetModalOverlay');
    const title = document.getElementById('modalTitle');
    const catSelect = document.getElementById('budgetCategory');
    const limitInput = document.getElementById('budgetLimit');
    const monthInput = document.getElementById('budgetMonth');

    if (modal && overlay) {
        if (title) title.textContent = "Set Budget Limit";
        if (catSelect) { catSelect.value = ""; catSelect.disabled = false; }
        if (limitInput) limitInput.value = "";
        if (monthInput) {
            const today = new Date();
            monthInput.value = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        }
        overlay.classList.add('active');
        modal.classList.add('open');
    }
}

function closeModal() {
    const modal = document.getElementById('budgetModal');
    const overlay = document.getElementById('budgetModalOverlay');
    if (modal && overlay) {
        modal.classList.remove('open');
        overlay.classList.remove('active');
    }
}

function openIncomeModal() {
    const modal = document.getElementById('incomeModal');
    const overlay = document.getElementById('incomeModalOverlay');
    const accountEl = document.getElementById('incomeAccountName');
    const amountEl = document.getElementById('incomeAmount');
    const typeEl = document.getElementById('incomeType');
    const dateEl = document.getElementById('incomeDate');

    if (modal && overlay) {
        if (accountEl) accountEl.value = "";
        if (amountEl) amountEl.value = "";
        if (typeEl) typeEl.value = "";
        if (dateEl) {
            const today = new Date();
            dateEl.value = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
        }
        overlay.classList.add('active');
        modal.classList.add('open');
    }
}

function closeIncomeModal() {
    const modal = document.getElementById('incomeModal');
    const overlay = document.getElementById('incomeModalOverlay');
    if (modal && overlay) {
        modal.classList.remove('open');
        overlay.classList.remove('active');
    }
}

async function submitIncome() {
    const accountEl = document.getElementById('incomeAccountName');
    const amountEl = document.getElementById('incomeAmount');
    const typeEl = document.getElementById('incomeType');
    const dateEl = document.getElementById('incomeDate');

    const account = accountEl ? accountEl.value.trim() : '';
    const amount = amountEl ? parseFloat(amountEl.value) : NaN;
    const incomeType = typeEl ? typeEl.value.trim() : '';
    const date = dateEl ? dateEl.value : '';

    if (!account) { showToast("Please enter an account name", "error"); return; }
    if (isNaN(amount) || amount <= 0) { showToast("Please enter a valid amount", "error"); return; }
    if (!incomeType) { showToast("Please enter the income type", "error"); return; }
    if (!date) { showToast("Please select a date", "error"); return; }

    const monthYear = date.substring(0, 7);

    const btn = document.getElementById('btnSubmitIncome');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    const res = await apiPost('/api/incomes', {
        account: account,
        category: incomeType,
        amount: amount,
        month_year: monthYear,
        date: date,
        notes: incomeType
    });

    if (btn) { btn.disabled = false; btn.textContent = 'Add Income'; }

    if (res.success) {
        showToast("Income added successfully!", "success");
        closeIncomeModal();
        loadBudgets();
    } else {
        showToast(res.error || "Failed to add income", "error");
    }
}

async function setBudget(category, amount) {
    const monthInput = document.getElementById('budgetMonth');
    const monthYear = monthInput ? monthInput.value : '';

    if (!category) { showToast("Please select a category", "error"); return; }
    if (isNaN(amount) || amount <= 0) { showToast("Please enter a valid limit amount", "error"); return; }
    if (!monthYear) { showToast("Please select a month", "error"); return; }

    const submitBtn = document.getElementById('btnSubmitBudget');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Saving...'; }

    const response = await apiPost('/api/budgets', { category, limit_amount: amount, month_year: monthYear });

    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Save Budget Limit'; }

    if (response.success) {
        showToast("Budget limit saved!", "success");
        closeModal();
        loadBudgets();
    } else {
        showToast(response.error || "Failed to save budget", "error");
    }
}

function renderAlerts(alerts) {
    const container = document.getElementById('alertsContainer');
    if (!container) return;
    if (alerts.length === 0) { container.style.display = 'none'; container.innerHTML = ''; return; }
    container.style.display = 'flex';
    container.innerHTML = '';
    alerts.forEach(alert => {
        const cls = alert.type === 'danger' ? 'alert-banner-danger' : 'alert-banner-warning';
        container.insertAdjacentHTML('beforeend', `<div class="alert-banner ${cls}"><span>${alert.message}</span></div>`);
    });
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}

document.addEventListener("DOMContentLoaded", () => {
    loadBudgets();

    const btnOpen = document.getElementById('btnOpenBudgetModal');
    if (btnOpen) btnOpen.addEventListener('click', openBudgetModal);

    const btnClose = document.getElementById('btnCloseModal');
    if (btnClose) btnClose.addEventListener('click', closeModal);

    const overlay = document.getElementById('budgetModalOverlay');
    if (overlay) overlay.addEventListener('click', closeModal);

    const form = document.getElementById('budgetForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const cat = document.getElementById('budgetCategory').value;
            const amt = parseFloat(document.getElementById('budgetLimit').value);
            setBudget(cat, amt);
        });
    }

    // Income modal
    const btnOpenIncome = document.getElementById('btnOpenIncomeModal');
    if (btnOpenIncome) btnOpenIncome.addEventListener('click', openIncomeModal);

    const btnCloseIncome = document.getElementById('btnCloseIncomeModal');
    if (btnCloseIncome) btnCloseIncome.addEventListener('click', closeIncomeModal);

    const incomeOverlay = document.getElementById('incomeModalOverlay');
    if (incomeOverlay) incomeOverlay.addEventListener('click', closeIncomeModal);

    const incomeForm = document.getElementById('incomeForm');
    if (incomeForm) {
        incomeForm.addEventListener('submit', (e) => {
            e.preventDefault();
            submitIncome();
        });
    }
});
