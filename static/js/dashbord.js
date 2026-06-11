// Dashboard JavaScript page operations

async function loadDashboard() {
    // 1. Get statistics and populate KPIs
    const statsRes = await apiGet("/api/statistics");
    if (statsRes.success) {
        const stats = statsRes.data;
        
        const nameText = document.getElementById("session-user-name").innerText || "User";
        
        const hour = new Date().getHours();
        let greeting = "Hello";
        if (5 <= hour && hour < 12) greeting = "Good morning";
        else if (12 <= hour && hour < 17) greeting = "Good afternoon";
        else if (17 <= hour && hour < 21) greeting = "Good evening";
        
        document.getElementById("greeting").innerText = `${greeting}, ${nameText} 👋`;
        
        document.getElementById("statTotal").innerText = formatCurrency(stats.total_expenses);
        document.getElementById("statCount").innerText = stats.total_records;
        
        if (stats.highest_expense) {
            document.getElementById("statHighest").innerText = formatCurrency(stats.highest_expense.amount);
            document.getElementById("statHighestSub").innerText = stats.highest_expense.title;
            document.getElementById("statHighestSub").title = stats.highest_expense.title;
        } else {
            document.getElementById("statHighest").innerText = "₹0.00";
            document.getElementById("statHighestSub").innerText = "N/A";
        }
        
        if (stats.total_records > 0) {
            document.getElementById("statCategory").innerText = stats.most_used_category;
            document.getElementById("statCategorySub").innerText = "Most frequent category";
        } else {
            document.getElementById("statCategory").innerText = "N/A";
            document.getElementById("statCategorySub").innerText = "No records";
        }
    }
    
    // 2. Get recent transactions (limit 8)
    const expensesRes = await apiGet("/api/expenses");
    if (expensesRes.success) {
        const recentExpenses = expensesRes.data.slice(0, 8);
        renderRecentTransactions(recentExpenses);
    }
    
    // 3. Get category spending breakdown for bars
    const categoryRes = await apiGet("/api/expenses/by-category");
    if (categoryRes.success) {
        renderCategoryBars(categoryRes.data);
    }
}

function renderRecentTransactions(expenses) {
    const listEl = document.getElementById("recentTransactionsList");
    const emptyEl = document.getElementById("recentEmptyState");
    listEl.innerHTML = "";
    
    if (expenses.length === 0) {
        emptyEl.style.display = "flex";
        listEl.style.display = "none";
        return;
    }
    
    emptyEl.style.display = "none";
    listEl.style.display = "flex";
    
    expenses.forEach(item => {
        const row = document.createElement("div");
        row.className = "recent-row";
        
        const emoji = getCategoryEmoji(item.category);
        
        row.innerHTML = `
            <div class="recent-emoji-circle">${emoji}</div>
            <div class="recent-details">
                <span class="recent-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</span>
                <span class="recent-meta">${item.category} • ${item.payment_mode}</span>
            </div>
            <div class="recent-amount-group">
                <span class="recent-amount">${formatCurrency(item.amount)}</span>
                <span class="recent-date">${formatDate(item.date)}</span>
            </div>
        `;
        listEl.appendChild(row);
    });
}

function renderCategoryBars(categoryData) {
    const listEl = document.getElementById("categoryBarsList");
    const emptyEl = document.getElementById("categoryEmptyState");
    listEl.innerHTML = "";
    
    const catTotals = [];
    let grandTotal = 0;
    
    for (const [catName, expList] of Object.entries(categoryData)) {
        const total = expList.reduce((sum, item) => sum + parseFloat(item.amount), 0);
        if (total > 0) {
            catTotals.push({ category: catName, total: total });
            grandTotal += total;
        }
    }
    
    if (catTotals.length === 0) {
        emptyEl.style.display = "flex";
        listEl.style.display = "none";
        return;
    }
    
    emptyEl.style.display = "none";
    listEl.style.display = "flex";
    
    catTotals.sort((a, b) => b.total - a.total);
    
    catTotals.forEach(item => {
        const row = document.createElement("div");
        row.className = "cat-bar-row";
        
        const emoji = getCategoryEmoji(item.category);
        const color = getCategoryColor(item.category);
        const percentage = grandTotal > 0 ? (item.total / grandTotal) * 100 : 0;
        
        row.innerHTML = `
            <div class="cat-bar-info">
                <span class="cat-bar-name">${emoji} ${item.category}</span>
                <span class="cat-bar-amount">${formatCurrency(item.total)} (${percentage.toFixed(1)}%)</span>
            </div>
            <div class="cat-bar-track">
                <div class="cat-bar-fill" style="width: ${percentage}%; background-color: ${color}"></div>
            </div>
        `;
        listEl.appendChild(row);
    });
}

function escapeHtml(str) {
    if (!str) return "";
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("greeting")) {
        loadDashboard();
    }
});