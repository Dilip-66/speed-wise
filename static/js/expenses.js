// Expenses JS functionality for SpendWise

let allExpenses = [];

async function loadExpenses() {
    const searchInput = document.getElementById('expenseSearchInput');
    const categorySelect = document.getElementById('expenseFilterCategory');
    const keyword = searchInput ? searchInput.value : '';
    const category = categorySelect ? categorySelect.value : 'All';

    const container = document.getElementById('accordionsContainer');
    if (container) container.innerHTML = '<div class="loading-spinner"></div>';

    let url = `/api/expenses?keyword=${encodeURIComponent(keyword)}`;
    if (category !== 'All') url += `&category=${encodeURIComponent(category)}`;

    const response = await apiGet(url);

    if (!response.success) {
        showToast(response.error || "Failed to load expenses", "error");
        if (container) container.innerHTML = '';
        return;
    }

    allExpenses = response.data || [];
    renderExpenses(allExpenses);
}

function renderExpenses(expenses) {
    const container = document.getElementById('accordionsContainer');
    const emptyState = document.getElementById('expensesEmptyState');

    updateSummary(expenses);

    if (expenses.length === 0) {
        if (container) container.innerHTML = '';
        if (emptyState) emptyState.style.display = 'flex';
        updateBulkDeleteButtonState();
        return;
    }

    if (emptyState) emptyState.style.display = 'none';
    if (container) container.innerHTML = '';

    const grouped = {};
    expenses.forEach(exp => {
        if (!grouped[exp.category]) grouped[exp.category] = [];
        grouped[exp.category].push(exp);
    });

    for (const cat in grouped) {
        container.insertAdjacentHTML('beforeend', renderCategoryAccordion(cat, grouped[cat]));
    }

    updateBulkDeleteButtonState();
}

function updateSummary(expenses) {
    const total = expenses.reduce((s, e) => s + parseFloat(e.amount || 0), 0);
    const count = expenses.length;
    const cats = new Set(expenses.map(e => e.category)).size;

    const sumTotal = document.getElementById('sumTotal');
    const sumCount = document.getElementById('sumCount');
    const sumCats = document.getElementById('sumCats');
    if (sumTotal) sumTotal.textContent = formatCurrency(total);
    if (sumCount) sumCount.textContent = count;
    if (sumCats) sumCats.textContent = cats;
}

function renderCategoryAccordion(category, expenses) {
    const emoji = getCategoryEmoji(category);
    const count = expenses.length;
    const totalAmount = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);

    let rowsHtml = '';
    expenses.forEach(exp => {
        rowsHtml += `
            <tr data-id="${exp.id}">
                <td><input type="checkbox" class="expense-row-checkbox" value="${exp.id}" onchange="updateBulkDeleteButtonState()"></td>
                <td style="white-space:nowrap;">${formatDate(exp.date)}</td>
                <td>
                    <div style="font-weight:600;color:var(--text-primary);">${escapeHtml(exp.title)}</div>
                    ${exp.subcategory ? `<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">${escapeHtml(exp.subcategory)}</div>` : ''}
                </td>
                <td><span class="pay-badge">${escapeHtml(exp.payment_mode)}</span></td>
                <td style="font-size:12px;color:var(--text-muted);max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(exp.notes||'')}">${escapeHtml(exp.notes || '-')}</td>
                <td style="text-align:right;font-weight:700;font-size:14px;">${formatCurrency(exp.amount)}</td>
                <td style="text-align:center;">
                    <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();deleteExpense('${exp.id}')" style="color:var(--danger);padding:4px 8px;border:none;background:transparent;cursor:pointer;" title="Delete">🗑</button>
                </td>
            </tr>
        `;
    });

    return `
        <div class="accordion-item open" data-category="${category}">
            <div class="accordion-header" onclick="toggleAccordion(this)">
                <div class="acc-title-group">
                    <span class="acc-emoji">${emoji}</span>
                    <span>${category}</span>
                    <span class="acc-count-badge">${count} txn${count !== 1 ? 's' : ''}</span>
                </div>
                <div class="acc-amount-sum">${formatCurrency(totalAmount)}</div>
                <span class="acc-arrow">▶</span>
            </div>
            <div class="accordion-body">
                <div style="overflow-x:auto;">
                    <table class="inbox-table">
                        <thead>
                            <tr>
                                <th style="width:40px;"><input type="checkbox" class="category-select-all" onchange="toggleCategorySelectAll(this)"></th>
                                <th style="width:110px;">Date</th>
                                <th>Description</th>
                                <th style="width:110px;">Payment</th>
                                <th>Notes</th>
                                <th style="text-align:right;width:110px;">Amount</th>
                                <th style="width:60px;text-align:center;">Action</th>
                            </tr>
                        </thead>
                        <tbody>${rowsHtml}</tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;");
}

function toggleAccordion(header) {
    const item = header.closest('.accordion-item');
    if (item) item.classList.toggle('open');
}

function toggleCategorySelectAll(headerCheckbox) {
    const accordionItem = headerCheckbox.closest('.accordion-item');
    if (accordionItem) {
        accordionItem.querySelectorAll('.expense-row-checkbox').forEach(cb => {
            cb.checked = headerCheckbox.checked;
        });
    }
    updateBulkDeleteButtonState();
}

function updateBulkDeleteButtonState() {
    const btn = document.getElementById('btnBulkDelete');
    if (!btn) return;
    const checked = document.querySelectorAll('.expense-row-checkbox:checked');
    if (checked.length > 0) {
        btn.style.display = 'inline-flex';
        btn.textContent = `Delete Selected (${checked.length})`;
    } else {
        btn.style.display = 'none';
    }
    document.querySelectorAll('.accordion-item').forEach(item => {
        const total = item.querySelectorAll('.expense-row-checkbox').length;
        const ch = item.querySelectorAll('.expense-row-checkbox:checked').length;
        const hdr = item.querySelector('.category-select-all');
        if (hdr) hdr.checked = (total > 0 && total === ch);
    });
}

let filterTimeout = null;
function filterExpenses() {
    if (filterTimeout) clearTimeout(filterTimeout);
    filterTimeout = setTimeout(loadExpenses, 250);
}

function openDrawer() {
    const drawer = document.getElementById('expenseDrawer');
    const overlay = document.getElementById('drawerOverlay');
    if (!drawer || !overlay) return;

    const form = document.getElementById('drawerForm');
    if (form) form.reset();
    clearCategorySelection();

    const today = new Date();
    const dateInput = document.getElementById('drawerDate');
    if (dateInput) {
        dateInput.value = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
    }

    loadAccountsIntoSelect();
    overlay.classList.add('active');
    drawer.classList.add('open');
}

function closeDrawer() {
    const drawer = document.getElementById('expenseDrawer');
    const overlay = document.getElementById('drawerOverlay');
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('active');
}

function selectCategory(category) {
    const hiddenInput = document.getElementById('drawerCategory');
    if (hiddenInput) hiddenInput.value = category;
    document.querySelectorAll('.category-grid-btn').forEach(btn => {
        btn.classList.toggle('selected', btn.getAttribute('data-category') === category);
    });
}

function clearCategorySelection() {
    const hiddenInput = document.getElementById('drawerCategory');
    if (hiddenInput) hiddenInput.value = '';
    document.querySelectorAll('.category-grid-btn').forEach(btn => btn.classList.remove('selected'));
}

async function loadAccountsIntoSelect() {
    const sel = document.getElementById('drawerAccount');
    if (!sel) return;
    sel.innerHTML = '<option value="">Primary</option>';
    try {
        const res = await apiGet('/api/incomes');
        if (res.success && res.data) {
            const accounts = [...new Set(res.data.map(r => r.account).filter(Boolean))];
            accounts.forEach(a => {
                const opt = document.createElement('option');
                opt.value = a;
                opt.textContent = a;
                sel.appendChild(opt);
            });
        }
    } catch (e) { /* ignore */ }
}

async function addExpense() {
    const title = (document.getElementById('drawerTitle')?.value || '').trim();
    const amount = parseFloat(document.getElementById('drawerAmount')?.value || '0');
    const category = document.getElementById('drawerCategory')?.value || '';
    const subcategory = (document.getElementById('drawerSubcategory')?.value || '').trim();
    const account = document.getElementById('drawerAccount')?.value || '';
    const paymentMode = document.getElementById('drawerPayment')?.value || '';
    const date = document.getElementById('drawerDate')?.value || '';
    const notes = (document.getElementById('drawerNotes')?.value || '').trim();

    if (!title) { showToast("Title is required", "error"); return; }
    if (title.length > 60) { showToast("Title must be 60 characters or less", "error"); return; }
    if (isNaN(amount) || amount <= 0) { showToast("Amount must be greater than 0", "error"); return; }
    if (!category) { showToast("Please select a category", "error"); return; }
    if (!paymentMode) { showToast("Please select a payment mode", "error"); return; }
    if (!date) { showToast("Please select a date", "error"); return; }

    const btn = document.getElementById('btnSubmitExpense');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }

    const response = await apiPost('/api/expenses', {
        title, amount, category, account, subcategory, payment_mode: paymentMode, date, notes
    });

    if (btn) { btn.disabled = false; btn.textContent = 'Save Expense'; }

    if (response.success) {
        showToast("Expense added!", "success");
        closeDrawer();
        loadExpenses();
    } else {
        showToast(response.error || "Failed to save", "error");
    }
}

async function deleteExpense(id) {
    if (!confirm("Delete this transaction?")) return;
    const response = await apiDelete(`/api/expenses/${id}`);
    if (response.success) {
        showToast("Deleted!", "success");
        loadExpenses();
    } else {
        showToast(response.error || "Failed to delete", "error");
    }
}

async function handleBulkDelete() {
    const checked = document.querySelectorAll('.expense-row-checkbox:checked');
    if (checked.length === 0) return;
    if (!confirm(`Delete ${checked.length} selected transaction(s)?`)) return;

    let ok = 0, fail = 0;
    for (const cb of checked) {
        const res = await apiDelete(`/api/expenses/${cb.value}`);
        if (res.success) ok++; else fail++;
    }
    if (ok > 0) showToast(`Deleted ${ok} transaction(s)`, "success");
    if (fail > 0) showToast(`Failed ${fail} transaction(s)`, "error");
    loadExpenses();
}

async function applyDateRange() {
    const sd = document.getElementById('filterStartDate')?.value;
    const ed = document.getElementById('filterEndDate')?.value;
    const period = document.getElementById('filterPeriod')?.value || 'daily';

    if (!sd || !ed) { showToast("Select start and end dates", "error"); return; }

    const res = await apiGet(`/api/expenses/aggregate?start_date=${encodeURIComponent(sd)}&end_date=${encodeURIComponent(ed)}&period=${period}`);
    const container = document.getElementById('aggregateResults');
    if (!container) return;

    if (!res.success || !res.data || res.data.length === 0) {
        container.innerHTML = '<div style="padding:12px 16px;background:var(--bg-card);border:1px solid var(--border);border-radius:8px;font-size:13px;color:var(--text-muted);">No data for this date range</div>';
        return;
    }

    const total = res.data.reduce((s, d) => s + d.amount, 0);
    let rows = res.data.map(d => `<tr><td style="padding:8px 12px;border-bottom:1px solid var(--border);">${d.period}</td><td style="padding:8px 12px;border-bottom:1px solid var(--border);text-align:right;font-weight:600;">${formatCurrency(d.amount)}</td></tr>`).join('');
    rows += `<tr style="font-weight:700;"><td style="padding:8px 12px;">Total</td><td style="padding:8px 12px;text-align:right;color:var(--accent);">${formatCurrency(total)}</td></tr>`;

    container.innerHTML = `
        <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:var(--border-radius);overflow:hidden;">
            <div style="padding:12px 16px;border-bottom:1px solid var(--border);font-weight:700;font-size:14px;">📊 Aggregated Results (${sd} to ${ed})</div>
            <table style="width:100%;border-collapse:collapse;font-size:13px;">
                <thead><tr><th style="padding:8px 12px;text-align:left;border-bottom:1px solid var(--border);">Period</th><th style="padding:8px 12px;text-align:right;border-bottom:1px solid var(--border);">Amount</th></tr></thead>
                <tbody>${rows}</tbody>
            </table>
        </div>
    `;
}

function clearDateRange() {
    const sd = document.getElementById('filterStartDate');
    const ed = document.getElementById('filterEndDate');
    if (sd) sd.value = '';
    if (ed) ed.value = '';
    const container = document.getElementById('aggregateResults');
    if (container) container.innerHTML = '';
}

document.addEventListener("DOMContentLoaded", () => {
    loadExpenses();

    const btnOpen = document.getElementById('btnOpenDrawer');
    if (btnOpen) btnOpen.addEventListener('click', openDrawer);

    const btnClose = document.getElementById('btnCloseDrawer');
    if (btnClose) btnClose.addEventListener('click', closeDrawer);

    const overlay = document.getElementById('drawerOverlay');
    if (overlay) overlay.addEventListener('click', closeDrawer);

    const form = document.getElementById('drawerForm');
    if (form) form.addEventListener('submit', (e) => { e.preventDefault(); addExpense(); });

    const btnBulk = document.getElementById('btnBulkDelete');
    if (btnBulk) { btnBulk.addEventListener('click', handleBulkDelete); btnBulk.style.display = 'none'; }

    const btnApply = document.getElementById('btnApplyRange');
    if (btnApply) btnApply.addEventListener('click', applyDateRange);

    const btnClear = document.getElementById('btnClearRange');
    if (btnClear) btnClear.addEventListener('click', clearDateRange);
});
