// Reports JS functionality for SpendWise using Chart.js

// Global variables for keeping track of Chart instances to prevent canvas collisions
let dailyChartInstance = null;
let categoryChartInstance = null;
let topChartInstance = null;
let currentMonth = "";

// Helper to format YYYY-MM into readable "Month Year" (e.g. "June 2026")
function formatMonthDisplay(monthStr) {
    const parts = monthStr.split('-');
    if (parts.length !== 2) return monthStr;
    
    const year = parseInt(parts[0], 10);
    const monthIndex = parseInt(parts[1], 10) - 1;
    
    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];
    
    return `${months[monthIndex]} ${year}`;
}

// Fetch daily and monthly spending data, and render reports UI
async function loadReports(month) {
    currentMonth = month;
    
    const monthDisplay = document.getElementById('monthDisplay');
    if (monthDisplay) {
        monthDisplay.textContent = formatMonthDisplay(month);
    }
    
    // Fetch statistics and transactions in parallel
    const [dailyRes, monthlyRes] = await Promise.all([
        apiGet(`/api/reports/daily?month=${month}`),
        apiGet(`/api/reports/monthly?month=${month}`)
    ]);
    
    if (dailyRes.success && monthlyRes.success) {
        renderDailyChart(dailyRes.data);
        renderCategoryDoughnut(monthlyRes.data.categories);
        renderTopBarChart(monthlyRes.data.categories);
        renderMonthlyTable(monthlyRes.data);
    } else {
        showToast("Failed to load report data", "error");
    }
}

// Render Daily Spending Line Chart
function renderDailyChart(data) {
    const ctx = document.getElementById('dailyChart');
    if (!ctx) return;
    
    if (dailyChartInstance) {
        dailyChartInstance.destroy();
    }
    
    const [yearVal, monthVal] = currentMonth.split('-').map(Number);
    // Get total days in month
    const daysInMonth = new Date(yearVal, monthVal, 0).getDate();
    
    const labels = [];
    const values = [];
    const dailyMap = {};
    
    data.forEach(item => {
        // Parse day number from date string "YYYY-MM-DD"
        const dNum = parseInt(item.date.split('-')[2], 10);
        dailyMap[dNum] = item.amount;
    });
    
    for (let d = 1; d <= daysInMonth; d++) {
        labels.push(`${d}`);
        values.push(dailyMap[d] || 0.0);
    }
    
    dailyChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Daily Spending (₹)',
                data: values,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.06)',
                borderWidth: 2,
                fill: true,
                tension: 0.25,
                pointRadius: 2,
                pointHoverRadius: 5,
                pointBackgroundColor: '#2563eb'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Spent: ${formatCurrency(context.raw)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false },
                    title: { display: true, text: 'Day of Month', font: { weight: '600', size: 11 } }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + value;
                        }
                    }
                }
            }
        }
    });
}

// Render Category Breakdown Doughnut Chart
function renderCategoryDoughnut(categories) {
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;
    
    if (categoryChartInstance) {
        categoryChartInstance.destroy();
    }
    
    // Only chart categories that have non-zero spending
    const activeCategories = categories.filter(c => c.total_spent > 0);
    
    if (activeCategories.length === 0) {
        // Render a placeholder empty state doughnut
        categoryChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['No Data'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#e2e8f0'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'bottom' },
                    tooltip: {
                        callbacks: {
                            label: function() {
                                return 'No spending recorded';
                            }
                        }
                    }
                }
            }
        });
        return;
    }
    
    const labels = activeCategories.map(c => `${getCategoryEmoji(c.category)} ${c.category}`);
    const values = activeCategories.map(c => c.total_spent);
    const colors = activeCategories.map(c => getCategoryColor(c.category));
    
    categoryChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { boxWidth: 10, padding: 8, font: { size: 10 } }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const val = context.raw;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = ((val / total) * 100).toFixed(1);
                            return `Total: ${formatCurrency(val)} (${pct}%)`;
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });
}

// Render Top 5 Categories Horizontal Bar Chart
function renderTopBarChart(categories) {
    const ctx = document.getElementById('topChart');
    if (!ctx) return;
    
    if (topChartInstance) {
        topChartInstance.destroy();
    }
    
    const sorted = [...categories]
        .filter(c => c.total_spent > 0)
        .sort((a, b) => b.total_spent - a.total_spent)
        .slice(0, 5);
        
    if (sorted.length === 0) {
        topChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['No Data'],
                datasets: [{
                    data: [0],
                    backgroundColor: ['#e2e8f0']
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } }
            }
        });
        return;
    }
    
    const labels = sorted.map(c => `${getCategoryEmoji(c.category)} ${c.category}`);
    const values = sorted.map(c => c.total_spent);
    const colors = sorted.map(c => getCategoryColor(c.category));
    
    topChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderRadius: 4,
                barThickness: 14
            }]
        },
        options: {
            indexAxis: 'y', // Horizontal bars
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `Spent: ${formatCurrency(context.raw)}`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '₹' + value;
                        }
                    }
                },
                y: {
                    grid: { display: false }
                }
            }
        }
    });
}

// Render Monthly Category Report Table
function renderMonthlyTable(data) {
    const tbody = document.getElementById('reportTableBody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    // Sort table rows so highest spending categories appear first
    const sortedCategories = [...data.categories].sort((a, b) => b.total_spent - a.total_spent);
    
    sortedCategories.forEach(c => {
        const isDimmed = c.total_spent === 0;
        const rowStyle = isDimmed ? 'opacity: 0.55;' : '';
        
        const rowHtml = `
            <tr style="${rowStyle}">
                <td>
                    <span style="margin-right: 8px;">${getCategoryEmoji(c.category)}</span>
                    <span style="font-weight: 500;">${c.category}</span>
                </td>
                <td style="text-align: right; font-weight: 600;">${formatCurrency(c.total_spent)}</td>
                <td style="text-align: center;">${c.transaction_count}</td>
                <td style="text-align: right;">${formatCurrency(c.average_per_transaction)}</td>
            </tr>
        `;
        tbody.insertAdjacentHTML('beforeend', rowHtml);
    });
    
    // Append overall totals summary row
    const summary = data.summary;
    const summaryHtml = `
        <tr style="background-color: #f8fafc; border-top: 2px solid var(--border); font-weight: 700; color: var(--text-primary);">
            <td>
                <span style="margin-right: 8px;">📊</span>
                <span>TOTAL</span>
            </td>
            <td style="text-align: right; font-weight: 800; color: var(--accent);">${formatCurrency(summary.total_spent)}</td>
            <td style="text-align: center;">${summary.transaction_count}</td>
            <td style="text-align: right;">${formatCurrency(summary.average_per_transaction)}</td>
        </tr>
    `;
    tbody.insertAdjacentHTML('beforeend', summaryHtml);
}

// Navigate to the previous month
function prevMonth() {
    let [year, month] = currentMonth.split('-').map(Number);
    month--;
    if (month < 1) {
        month = 12;
        year--;
    }
    const formatted = `${year}-${String(month).padStart(2, '0')}`;
    loadReports(formatted);
}

// Navigate to the next month
function nextMonth() {
    let [year, month] = currentMonth.split('-').map(Number);
    month++;
    if (month > 12) {
        month = 1;
        year++;
    }
    const formatted = `${year}-${String(month).padStart(2, '0')}`;
    loadReports(formatted);
}

// Setup month navigator buttons on DOM load
document.addEventListener("DOMContentLoaded", () => {
    // Default to the current system calendar month
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const formattedMonth = `${year}-${month}`;
    
    loadReports(formattedMonth);
    
    const btnPrev = document.getElementById('btnPrevMonth');
    if (btnPrev) {
        btnPrev.addEventListener('click', prevMonth);
    }
    
    const btnNext = document.getElementById('btnNextMonth');
    if (btnNext) {
        btnNext.addEventListener('click', nextMonth);
    }
});