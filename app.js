// Global State
let transactions = JSON.parse(localStorage.getItem('finances_transactions')) || [];
let creditLimit = parseFloat(localStorage.getItem('finances_credit_limit')) || 0;
let wishlist = JSON.parse(localStorage.getItem('finances_wishlist')) || [];
let simulations = [];
let categoryChartInstance = null;
let monthlyChartInstance = null;
let investChartInstance = null;
let editingTransactionId = null;
let currentChartType = 'debit';
let currentChartMonth = null;
let currentHistoryFilter = 'all';
let currentHistorySort = 'date-desc';


// DOM Elements
const form = document.getElementById('transactionForm');
const descInput = document.getElementById('desc');
const amountInput = document.getElementById('amount');
const categoryInput = document.getElementById('category');
const typeInputs = document.getElementsByName('type');
const list = document.getElementById('transactionList');
const emptyState = document.getElementById('emptyState');
const totalBalanceEl = document.getElementById('totalBalance');
const creditAvailableEl = document.getElementById('creditAvailable');
const creditLimitDisplay = document.getElementById('creditLimitDisplay');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpenseEl = document.getElementById('totalExpense');
const btnExport = document.getElementById('btnExport');
const fileImport = document.getElementById('fileImport');
const paymentMethodInputs = document.getElementsByName('paymentMethod');
const toastContainer = document.getElementById('toastContainer');
const formTitle = document.getElementById('formTitle');
const submitBtnText = document.querySelector('#submitBtn span');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const totalInvestmentsEl = document.getElementById('totalInvestments');
const chartMonthSelector = document.getElementById('chartMonthSelector');

const simForm = document.getElementById('simForm');
const simDesc = document.getElementById('simDesc');

// Chart.js Defaults
if (window.Chart) {
    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = "'Inter', sans-serif";
    Chart.defaults.plugins.tooltip.backgroundColor = '#1e293b';
    Chart.defaults.plugins.tooltip.borderColor = '#334155';
    Chart.defaults.plugins.tooltip.borderWidth = 1;
}
const simAmount = document.getElementById('simAmount');
const simTypeInputs = document.getElementsByName('simType');
const simPaymentMethodInputs = document.getElementsByName('simPaymentMethod');
const simList = document.getElementById('simList');
const simEmptyState = document.getElementById('simEmptyState');

const wishlistForm = document.getElementById('wishlistForm');
const wishDesc = document.getElementById('wishDesc');
const wishAmount = document.getElementById('wishAmount');
const wishlistItems = document.getElementById('wishlistItems');
const wishlistEmptyState = document.getElementById('wishlistEmptyState');

// Utility to format currency
const formatCurrency = (value) => {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(value);
};

// Utility to format date
const formatDate = (dateString) => {
    const date = new Date(dateString);
    // Adjusting for timezone to show the correct day locally
    const userTimezoneOffset = date.getTimezoneOffset() * 60000;
    const adjustedDate = new Date(date.getTime() + userTimezoneOffset);
    return new Intl.DateTimeFormat('pt-BR').format(adjustedDate);
};

// Generate UUID
const generateID = () => {
    return '_' + Math.random().toString(36).substr(2, 9);
};

// Toast Notification
const showToast = (message, type = 'success') => {
    const toast = document.createElement('div');
    const bgColor = type === 'success' ? 'bg-emerald-600' : 'bg-rose-600';
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-circle-exclamation';

    toast.className = `${bgColor} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 toast-enter min-w-[250px] font-medium`;
    toast.innerHTML = `<i class="fa-solid ${icon} text-lg"></i> <span>${message}</span>`;

    toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.replace('toast-enter', 'toast-exit');
        setTimeout(() => toast.remove(), 300); // Wait for exit animation
    }, 3000);
};

// Category Colors map
const categoryColors = {
    'Salário': '#10b981', // emerald-500
    'Investimentos': '#059669', // emerald-600
    'Alimentação': '#f59e0b', // amber-500
    'Moradia': '#3b82f6', // blue-500
    'Transporte': '#6366f1', // indigo-500
    'Lazer': '#ec4899', // pink-500
    'Saúde': '#ef4444', // red-500
    'Educação': '#8b5cf6', // violet-500
    'Compras': '#06b6d4', // cyan-500
    'Entrada': '#f59e0b', // amber-500
    'Saída': '#f59e0b', // amber-500
    'Atualização': '#818cf8', // indigo-400
    'Contas': '#eab308', // yellow-500
    'Outros': '#64748b' // slate-500
};

// Category Icons map
const categoryIcons = {
    'Salário': 'fa-money-bill-wave',
    'Investimentos': 'fa-chart-line',
    'Alimentação': 'fa-utensils',
    'Moradia': 'fa-house',
    'Transporte': 'fa-car',
    'Lazer': 'fa-gamepad',
    'Saúde': 'fa-heart-pulse',
    'Educação': 'fa-graduation-cap',
    'Compras': 'fa-bag-shopping',
    'Entrada': 'fa-arrow-turn-up',
    'Saída': 'fa-arrow-turn-down',
    'Atualização': 'fa-rotate',
    'Contas': 'fa-file-invoice-dollar',
    'Outros': 'fa-box'
};

// Update Local Storage
const updateLocalStorage = () => {
    localStorage.setItem('finances_transactions', JSON.stringify(transactions));
    localStorage.setItem('finances_wishlist', JSON.stringify(wishlist));
};

// Edit Credit Limit and Due Date
window.setCreditLimit = () => {
    const currentLimit = creditLimit;
    const newLimitStr = prompt('Digite o novo limite total do Cartão de Crédito:', currentLimit);
    if (newLimitStr !== null) {
        const newLimit = parseFloat(newLimitStr.replace(',', '.'));
        if (!isNaN(newLimit) && newLimit >= 0) {
            creditLimit = newLimit;
            localStorage.setItem('finances_credit_limit', creditLimit);
            updateDashboard();
            showToast('Limite atualizado!');
        } else {
            showToast('Valor inválido.', 'error');
        }
    }
};

window.setCreditDueDate = () => {
    const current = localStorage.getItem('creditDueDate') || '10';
    const day = prompt("Digite o dia de vencimento da fatura (1 a 31):", current);
    if (day && !isNaN(day) && parseInt(day) >= 1 && parseInt(day) <= 31) {
        localStorage.setItem('creditDueDate', parseInt(day));
        updateDashboard();
        showToast('Vencimento atualizado!');
    } else if (day !== null) {
        showToast('Dia inválido.', 'error');
    }
};

// Update Dashboard
const updateDashboard = () => {
    const now = new Date();
    const currentRealMonth = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const targetMonth = currentChartMonth || currentRealMonth;
    const targetYear = targetMonth.substring(0, 4);

    // Debit balance
    let debitIncomeAllTime = 0;
    let debitExpenseAllTime = 0;
    let debitIncomeMonth = 0;
    let debitExpenseMonth = 0;
    let debitIncomeYear = 0;
    let debitExpenseYear = 0;

    // Credit balance
    let creditExpense = 0;
    let creditIncome = 0;
    let currentMonthCreditExpense = 0;

    transactions.forEach(t => {
        if (t.paymentMethod === 'debit' || !t.paymentMethod) {
            if (t.type === 'income') {
                debitIncomeAllTime += t.amount;
                if (t.date.startsWith(targetMonth)) {
                    debitIncomeMonth += t.amount;
                }
                if (t.date.startsWith(targetYear)) {
                    debitIncomeYear += t.amount;
                }
            } else if (t.type === 'expense') {
                debitExpenseAllTime += t.amount;
                if (t.date.startsWith(targetMonth)) {
                    debitExpenseMonth += t.amount;
                }
                if (t.date.startsWith(targetYear)) {
                    debitExpenseYear += t.amount;
                }
            }
        } else if (t.paymentMethod === 'credit') {
            if (t.type === 'expense') {
                creditExpense += t.amount;
                if (t.date.startsWith(targetMonth)) {
                    currentMonthCreditExpense += t.amount;
                }
            } else {
                creditIncome += t.amount;
            }
        }
    });

    const balance = debitIncomeAllTime - debitExpenseAllTime;
    const availableCredit = creditLimit - creditExpense + creditIncome;

    // Investimentos balance
    const investExpense = transactions
        .filter(t => t.type === 'expense' && t.paymentMethod === 'investimento')
        .reduce((acc, t) => acc + t.amount, 0);

    const investIncome = transactions
        .filter(t => t.type === 'income' && t.paymentMethod === 'investimento')
        .reduce((acc, t) => acc + t.amount, 0);

    const investBalance = investIncome - investExpense;

    if (totalInvestmentsEl) {
        totalInvestmentsEl.textContent = formatCurrency(investBalance);
    }

    totalBalanceEl.textContent = formatCurrency(balance);

    if (creditAvailableEl) {
        creditAvailableEl.textContent = formatCurrency(availableCredit);
        const creditLimitDisplay = document.getElementById('creditLimitDisplay');
        if (creditLimitDisplay) creditLimitDisplay.textContent = formatCurrency(creditLimit);

        const creditBillDisplay = document.getElementById('creditBillDisplay');
        if (creditBillDisplay) creditBillDisplay.textContent = formatCurrency(currentMonthCreditExpense);

        const creditBillMonthLabel = document.getElementById('creditBillMonthLabel');
        if (creditBillMonthLabel) {
            const [year, month] = targetMonth.split('-');
            const d = new Date(year, month - 1, 1);
            let monthName = d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
            creditBillMonthLabel.textContent = monthName.charAt(0).toUpperCase() + monthName.slice(1);
        }

        const creditDueDateDisplay = document.getElementById('creditDueDateDisplay');
        if (creditDueDateDisplay) {
            const dueDate = localStorage.getItem('creditDueDate') || '10';
            creditDueDateDisplay.textContent = `Dia ${dueDate}`;
        }

        if (availableCredit < 0) {
            creditAvailableEl.classList.remove('text-blue-400');
            creditAvailableEl.classList.add('text-rose-400');
        } else {
            creditAvailableEl.classList.remove('text-rose-400');
            creditAvailableEl.classList.add('text-blue-400');
        }
    }

    totalIncomeEl.textContent = formatCurrency(debitIncomeMonth);
    totalExpenseEl.textContent = formatCurrency(debitExpenseMonth);

    const annualIncomeDisplay = document.getElementById('annualIncomeDisplay');
    if (annualIncomeDisplay) annualIncomeDisplay.textContent = formatCurrency(debitIncomeYear);

    const annualExpenseDisplay = document.getElementById('annualExpenseDisplay');
    if (annualExpenseDisplay) annualExpenseDisplay.textContent = formatCurrency(debitExpenseYear);

    if (balance < 0) {
        totalBalanceEl.classList.remove('text-white');
        totalBalanceEl.classList.add('text-rose-400');
    } else {
        totalBalanceEl.classList.remove('text-rose-400');
        totalBalanceEl.classList.add('text-white');
    }

    if (typeof renderSimulations === 'function') {
        renderSimulations(balance, availableCredit, investBalance);
    }
};

// Render Table
const renderTable = () => {
    list.innerHTML = '';

    let filteredTransactions = transactions;
    if (currentHistoryFilter !== 'all') {
        filteredTransactions = transactions.filter(t => (t.paymentMethod || 'debit') === currentHistoryFilter);
    }

    if (filteredTransactions.length === 0) {
        emptyState.classList.remove('hidden');
        list.parentElement.classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        list.parentElement.classList.remove('hidden');

        // Sort transactions based on currentHistorySort
        let sortedTransactions = [...filteredTransactions];
        
        if (currentHistorySort === 'date-desc') {
            sortedTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
        } else if (currentHistorySort === 'date-asc') {
            sortedTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));
        } else if (currentHistorySort === 'value-desc') {
            sortedTransactions.sort((a, b) => b.amount - a.amount);
        } else if (currentHistorySort === 'value-asc') {
            sortedTransactions.sort((a, b) => a.amount - b.amount);
        } else if (currentHistorySort === 'category') {
            sortedTransactions.sort((a, b) => a.category.localeCompare(b.category));
        }

        sortedTransactions.forEach(t => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-700/20 transition-colors group';

            const typeColor = t.type === 'income' ? 'text-emerald-400' : 'text-rose-400';
            const sign = t.type === 'income' ? '+' : '-';
            const icon = categoryIcons[t.category] || categoryIcons['Outros'];
            const color = categoryColors[t.category] || categoryColors['Outros'];
            let paymentText = 'Débito';
            if (t.paymentMethod === 'credit') paymentText = 'Crédito';
            else if (t.paymentMethod === 'investimento') paymentText = 'Investimento';

            tr.innerHTML = `
                <td class="py-4 px-4 text-slate-500 text-xs whitespace-nowrap">${formatDate(t.date)}</td>
                <td class="py-4 px-4">
                    <div class="flex items-center gap-3">
                        <div class="nm-inset p-2 rounded-lg text-white hidden md:block" style="color: ${color}">
                            <i class="fa-solid ${icon}"></i>
                        </div>
                        <p class="font-medium text-white">${t.desc}</p>
                    </div>
                </td>
                <td class="py-4 px-4">
                    <span class="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider nm-inset text-slate-400">
                        ${t.category}
                    </span>
                </td>
                <td class="py-4 px-4">
                    <span class="px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider nm-inset text-slate-400">
                        ${paymentText}
                    </span>
                </td>
                <td class="py-4 px-4 font-bold ${typeColor} sensitive">
                    ${sign} ${formatCurrency(t.amount)}
                </td>
                <td class="py-4 px-4 text-center">
                    <div class="flex justify-center gap-2">
                        <button onclick="editTransaction('${t.id}')" class="nm-btn p-2 rounded-lg text-slate-500 hover:text-indigo-400 transition" title="Editar">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button onclick="deleteTransaction('${t.id}')" class="nm-btn p-2 rounded-lg text-slate-500 hover:text-rose-400 transition" title="Excluir">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            `;
            list.appendChild(tr);
        });
    }
};

window.setChartType = (type) => {
    currentChartType = type;
    const btnDebit = document.getElementById('btnChartDebit');
    const btnCredit = document.getElementById('btnChartCredit');
    const btnInvest = document.getElementById('btnChartInvest');

    if (btnDebit) btnDebit.className = type === 'debit' ? "px-3 py-1 rounded bg-slate-600 text-white text-sm font-semibold shadow-sm transition" : "px-3 py-1 rounded text-slate-400 hover:text-white text-sm font-semibold transition";
    if (btnCredit) btnCredit.className = type === 'credit' ? "px-3 py-1 rounded bg-slate-600 text-white text-sm font-semibold shadow-sm transition" : "px-3 py-1 rounded text-slate-400 hover:text-white text-sm font-semibold transition";
    if (btnInvest) btnInvest.className = type === 'investimento' ? "px-3 py-1 rounded bg-amber-600 text-white text-sm font-semibold shadow-sm transition" : "px-3 py-1 rounded text-slate-400 hover:text-white text-sm font-semibold transition";

    const regularCharts = document.getElementById('regularChartsContainer');
    const investChart = document.getElementById('investChartContainer');

    if (type === 'investimento') {
        if (regularCharts) regularCharts.classList.add('hidden');
        if (investChart) investChart.classList.remove('hidden');
    } else {
        if (regularCharts) regularCharts.classList.remove('hidden');
        if (investChart) investChart.classList.add('hidden');
    }

    renderCharts();
};

// Render Charts
const renderCharts = () => {
    if (currentChartType === 'investimento') {
        renderInvestChart();
        return;
    }

    const chartTransactions = transactions.filter(t => (t.paymentMethod || 'debit') === currentChartType);

    // Filter to selected month
    const monthTransactions = chartTransactions.filter(t => t.date.startsWith(currentChartMonth));

    // 1. Doughnut Chart for Expenses by Category
    const ctxCategory = document.getElementById('categoryChart').getContext('2d');

    // Destroy previous instance
    if (categoryChartInstance) {
        categoryChartInstance.destroy();
    }

    const expenses = monthTransactions.filter(t => t.type === 'expense');

    const expensesByCategory = expenses.reduce((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + t.amount;
        return acc;
    }, {});

    const labelsCat = Object.keys(expensesByCategory);
    const dataCat = Object.values(expensesByCategory);
    const bgColorsCat = labelsCat.map(cat => categoryColors[cat] || categoryColors['Outros']);

    if (dataCat.length === 0) {
        // Show empty state for doughnut
        categoryChartInstance = new Chart(ctxCategory, {
            type: 'doughnut',
            data: {
                labels: ['Sem despesas'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#334155'],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                cutout: '75%'
            }
        });
    } else {
        categoryChartInstance = new Chart(ctxCategory, {
            type: 'doughnut',
            data: {
                labels: labelsCat,
                datasets: [{
                    data: dataCat,
                    backgroundColor: bgColorsCat,
                    borderWidth: 2,
                    borderColor: '#1e293b',
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { boxWidth: 12, padding: 15, color: '#cbd5e1', font: { family: "'Inter', sans-serif" } }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                let label = context.label || '';
                                if (label) { label += ': '; }
                                if (context.parsed !== null) {
                                    label += formatCurrency(context.parsed);
                                }
                                return label;
                            }
                        }
                    }
                },
                cutout: '70%'
            }
        });
    }

    // 2. Bar Chart for Monthly Income vs Expense
    const ctxMonthly = document.getElementById('monthlyChart').getContext('2d');

    if (monthlyChartInstance) {
        monthlyChartInstance.destroy();
    }

    // Group by Month (Format: YYYY-MM)
    const monthlyData = monthTransactions.reduce((acc, t) => {
        const month = t.date.substring(0, 7); // YYYY-MM
        if (!acc[month]) acc[month] = { income: 0, expense: 0 };
        acc[month][t.type] += t.amount;
        return acc;
    }, {});

    // Guarantee at least one bar for the selected month
    if (Object.keys(monthlyData).length === 0 && currentChartMonth) {
        monthlyData[currentChartMonth] = { income: 0, expense: 0 };
    }

    const sortedMonths = Object.keys(monthlyData).sort();

    // Format month labels (e.g. "Mai 2026")
    const labelsMonth = sortedMonths.map(m => {
        const [year, month] = m.split('-');
        const date = new Date(year, month - 1, 1);
        return date.toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace('.', '');
    });

    const dataIncome = sortedMonths.map(m => monthlyData[m].income);
    const dataExpense = sortedMonths.map(m => monthlyData[m].expense);

    if (sortedMonths.length === 0) {
        // Dummy data for empty state
        monthlyChartInstance = new Chart(ctxMonthly, {
            type: 'bar',
            data: {
                labels: ['Atual'],
                datasets: [
                    { label: 'Entradas', data: [0], backgroundColor: '#10b981' },
                    { label: 'Saídas', data: [0], backgroundColor: '#f43f5e' }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true, display: false },
                    x: { display: false }
                },
                plugins: { legend: { display: false }, tooltip: { enabled: false } }
            }
        });
    } else {
        monthlyChartInstance = new Chart(ctxMonthly, {
            type: 'bar',
            data: {
                labels: labelsMonth,
                datasets: [
                    {
                        label: 'Entradas',
                        data: dataIncome,
                        backgroundColor: '#10b981',
                        borderRadius: 4,
                        barPercentage: 0.6,
                        categoryPercentage: 0.8
                    },
                    {
                        label: 'Saídas',
                        data: dataExpense,
                        backgroundColor: '#f43f5e',
                        borderRadius: 4,
                        barPercentage: 0.6,
                        categoryPercentage: 0.8
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { borderDash: [4, 4], color: '#334155' },
                        ticks: {
                            callback: function (value) {
                                return 'R$ ' + value.toLocaleString('pt-BR');
                            },
                            color: '#94a3b8',
                            font: { family: "'Inter', sans-serif", size: 11 }
                        }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#94a3b8', font: { family: "'Inter', sans-serif", size: 11 } }
                    }
                },
                plugins: {
                    legend: {
                        position: 'top',
                        labels: { usePointStyle: true, boxWidth: 8, color: '#cbd5e1', font: { family: "'Inter', sans-serif" } }
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                return context.dataset.label + ': ' + formatCurrency(context.parsed.y);
                            }
                        }
                    }
                }
            }
        });
    }
};

const renderInvestChart = () => {
    const ctxInvest = document.getElementById('investLineChart');
    if (!ctxInvest) return;
    const ctx = ctxInvest.getContext('2d');

    if (investChartInstance) {
        investChartInstance.destroy();
    }

    const investTransactions = transactions.filter(t => t.paymentMethod === 'investimento');

    // Sort all invest transactions by date
    const sortedInvest = [...investTransactions].sort((a, b) => new Date(a.date) - new Date(b.date));

    let accumulatedBefore = 0;
    const currentMonthData = {};

    // Accumulate everything BEFORE the selected month
    const beforeTransactions = sortedInvest.filter(t => t.date < currentChartMonth + '-01');
    accumulatedBefore = beforeTransactions.reduce((acc, t) => {
        return acc + (t.type === 'income' ? t.amount : -t.amount);
    }, 0);

    // Track daily progression DURING the selected month
    const monthTransactions = sortedInvest.filter(t => t.date.startsWith(currentChartMonth));

    let currentAccumulated = accumulatedBefore;

    // Initialize day 1 with accumulated before (if it doesn't get overwritten by a real transaction on day 1)
    currentMonthData[`${currentChartMonth}-01`] = currentAccumulated;

    monthTransactions.forEach(t => {
        const date = t.date;
        const value = t.type === 'income' ? t.amount : -t.amount;
        currentAccumulated += value;
        currentMonthData[date] = currentAccumulated;
    });

    const labelsDate = Object.keys(currentMonthData).sort();
    const dataAccumulated = labelsDate.map(d => currentMonthData[d]);

    // Format labels
    const formattedLabels = labelsDate.map(d => {
        const [, , day] = d.split('-');
        return `Dia ${day}`;
    });

    if (labelsDate.length === 0) {
        investChartInstance = new Chart(ctx, {
            type: 'line',
            data: { labels: ['Atual'], datasets: [{ label: 'Patrimônio', data: [0], borderColor: '#f59e0b', backgroundColor: 'rgba(245, 158, 11, 0.2)', fill: true }] },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
    } else {
        investChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: formattedLabels,
                datasets: [{
                    label: 'Patrimônio Acumulado',
                    data: dataAccumulated,
                    borderColor: '#f59e0b', // amber-500
                    backgroundColor: 'rgba(245, 158, 11, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: '#f59e0b',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { grid: { borderDash: [4, 4], color: '#334155' }, ticks: { callback: value => 'R$ ' + value.toLocaleString('pt-BR'), color: '#94a3b8', font: { family: "'Inter', sans-serif", size: 11 } } },
                    x: { grid: { display: false }, ticks: { color: '#94a3b8', font: { family: "'Inter', sans-serif", size: 11 } } }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: { callbacks: { label: context => 'Saldo: ' + formatCurrency(context.parsed.y) } }
                }
            }
        });
    }
};

// Cancel Edit
window.cancelEdit = () => {
    editingTransactionId = null;
    form.reset();
    typeInputs[0].checked = true;
    typeInputs[0].dispatchEvent(new Event('change'));
    if (formTitle) formTitle.textContent = 'Nova Transação';
    if (submitBtnText) submitBtnText.textContent = 'Adicionar Transação';
    if (cancelEditBtn) cancelEditBtn.classList.add('hidden');
};

if (cancelEditBtn) cancelEditBtn.addEventListener('click', cancelEdit);

// Change History Filter
window.setHistoryFilter = (filter) => {
    currentHistoryFilter = filter;

    // Update button styles
    const btns = {
        'all': document.getElementById('btnHistAll'),
        'debit': document.getElementById('btnHistDebit'),
        'credit': document.getElementById('btnHistCredit'),
        'investimento': document.getElementById('btnHistInvest')
    };

    for (const [key, btn] of Object.entries(btns)) {
        if (!btn) continue;
        if (key === filter) {
            btn.classList.replace('text-slate-400', 'text-white');
            btn.classList.add('bg-slate-600', 'shadow-sm');
        } else {
            btn.classList.replace('text-white', 'text-slate-400');
            btn.classList.remove('bg-slate-600', 'shadow-sm');
        }
    }

    renderTable();
};

// Change History Sort
window.setHistorySort = (sortType) => {
    currentHistorySort = sortType;
    renderTable();
};

// Edit Transaction
window.editTransaction = (id) => {
    const t = transactions.find(t => t.id === id);
    if (!t) return;

    editingTransactionId = id;
    descInput.value = t.desc;
    amountInput.value = t.amount;

    Array.from(typeInputs).forEach(input => {
        input.checked = input.value === t.type;
    });
    typeInputs[0].dispatchEvent(new Event('change'));

    categoryInput.value = t.category;

    Array.from(paymentMethodInputs).forEach(input => {
        input.checked = input.value === (t.paymentMethod || 'debit');
    });

    if (formTitle) formTitle.textContent = 'Editar Transação';
    if (submitBtnText) submitBtnText.textContent = 'Salvar Alterações';
    if (cancelEditBtn) cancelEditBtn.classList.remove('hidden');

    form.scrollIntoView({ behavior: 'smooth' });
};

// Add or Update Transaction
const addTransaction = (e) => {
    e.preventDefault();

    let selectedType = 'income';
    for (const type of typeInputs) {
        if (type.checked) {
            selectedType = type.value;
            break;
        }
    }

    let selectedPayment = 'debit';
    if (paymentMethodInputs) {
        for (const pm of paymentMethodInputs) {
            if (pm.checked) {
                selectedPayment = pm.value;
                break;
            }
        }
    }

    const now = new Date();
    const dateStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');

    const transaction = {
        id: editingTransactionId || generateID(),
        desc: descInput.value.trim(),
        amount: parseFloat(amountInput.value),
        category: categoryInput.value,
        type: selectedType,
        paymentMethod: selectedPayment,
        date: editingTransactionId ? transactions.find(t => t.id === editingTransactionId).date : dateStr
    };

    if (editingTransactionId) {
        const index = transactions.findIndex(t => t.id === editingTransactionId);
        if (index !== -1) transactions[index] = transaction;
        showToast('Transação atualizada com sucesso!');
        cancelEdit(); // resets form and states
    } else {
        transactions.push(transaction);
        form.reset();
        typeInputs[0].checked = true; // reset to income
        typeInputs[0].dispatchEvent(new Event('change')); // update categories
        showToast('Transação adicionada com sucesso!');
    }

    updateLocalStorage();
    init();
};

// Remove Transaction
window.removeTransaction = (id) => {
    transactions = transactions.filter(t => t.id !== id);
    updateLocalStorage();
    init();
    showToast('Transação removida!');
};

// Wishlist Logic
const renderWishlist = () => {
    if (!wishlistItems) return;
    wishlistItems.innerHTML = '';

    if (wishlist.length === 0) {
        wishlistEmptyState.classList.remove('hidden');
        wishlistItems.classList.add('hidden');
    } else {
        wishlistEmptyState.classList.add('hidden');
        wishlistItems.classList.remove('hidden');

        wishlist.forEach(item => {
            const div = document.createElement('div');
            div.className = `nm-flat p-4 rounded-xl flex items-center justify-between group transition ${item.completed ? 'opacity-40' : ''}`;
            
            div.innerHTML = `
                <div class="flex items-center gap-3 overflow-hidden">
                    <button onclick="toggleWishlistItem('${item.id}')" class="w-6 h-6 rounded-full nm-btn ${item.completed ? 'text-indigo-400' : 'text-slate-500'} flex items-center justify-center transition shadow-sm">
                        ${item.completed ? '<i class="fa-solid fa-check text-[10px]"></i>' : ''}
                    </button>
                    <div class="flex flex-col overflow-hidden">
                        <span class="font-medium text-slate-100 truncate ${item.completed ? 'line-through text-slate-500' : ''}">${item.desc}</span>
                        ${item.amount ? `<span class="text-xs ${item.completed ? 'text-slate-600' : 'text-indigo-400'} font-semibold">${formatCurrency(item.amount)}</span>` : ''}
                    </div>
                </div>
                <button onclick="removeWishlistItem('${item.id}')" class="nm-btn text-slate-500 hover:text-rose-400 transition p-2 rounded-full" title="Remover">
                    <i class="fa-solid fa-trash-can text-sm"></i>
                </button>
            `;
            wishlistItems.appendChild(div);
        });
    }
};

window.addWishlistItem = (e) => {
    e.preventDefault();
    const newItem = {
        id: generateID(),
        desc: wishDesc.value.trim(),
        amount: wishAmount.value ? parseFloat(wishAmount.value) : null,
        completed: false
    };
    wishlist.push(newItem);
    wishlistForm.reset();
    updateLocalStorage();
    renderWishlist();
    showToast('Item adicionado à lista!');
};

window.toggleWishlistItem = (id) => {
    const item = wishlist.find(i => i.id === id);
    if (item) {
        item.completed = !item.completed;
        updateLocalStorage();
        renderWishlist();
    }
};

window.removeWishlistItem = (id) => {
    wishlist = wishlist.filter(i => i.id !== id);
    updateLocalStorage();
    renderWishlist();
    showToast('Item removido da lista.');
};

if (wishlistForm) {
    wishlistForm.addEventListener('submit', addWishlistItem);
}

// Export Data
const exportData = () => {
    const exportObj = {
        transactions: transactions,
        wishlist: wishlist,
        creditLimit: creditLimit,
        version: '2.0'
    };
    const dataStr = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `financas_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup exportado com sucesso!');
};

// Import Data
const importData = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const imported = JSON.parse(e.target.result);
            
            // Handle new format (Object) or old format (Array)
            if (Array.isArray(imported)) {
                // Legacy format: just transactions
                transactions = imported;
                showToast('Transações importadas (formato antigo).');
            } else if (imported.transactions && Array.isArray(imported.transactions)) {
                // New format
                transactions = imported.transactions;
                if (imported.wishlist && Array.isArray(imported.wishlist)) {
                    wishlist = imported.wishlist;
                }
                if (imported.creditLimit) {
                    creditLimit = imported.creditLimit;
                    localStorage.setItem('finances_credit_limit', creditLimit);
                }
                showToast('Backup completo importado com sucesso!');
            } else {
                throw new Error("Formato de arquivo inválido.");
            }

            updateLocalStorage();
            init();
        } catch (error) {
            showToast('Erro ao importar: ' + error.message, 'error');
        }
        // Reset file input
        fileImport.value = '';
    };
    reader.readAsText(file);
};

// Event Listeners
form.addEventListener('submit', addTransaction);
btnExport.addEventListener('click', exportData);
if (fileImport) fileImport.addEventListener('change', importData);

// Simulation Logic
window.renderSimulations = (baseDebit = 0, baseCredit = 0, baseInvest = 0) => {
    if (!simList) return;
    simList.innerHTML = '';

    let projDebit = baseDebit;
    let projCredit = baseCredit;
    let projInvest = baseInvest;

    if (simulations.length === 0) {
        simEmptyState.classList.remove('hidden');
        simList.parentElement.classList.add('hidden');
    } else {
        simEmptyState.classList.add('hidden');
        simList.parentElement.classList.remove('hidden');

        simulations.forEach((sim, index) => {
            const isIncome = sim.type === 'income';
            const value = isIncome ? sim.amount : -sim.amount;

            if (sim.paymentMethod === 'credit') {
                projCredit += value;
            } else if (sim.paymentMethod === 'investimento') {
                projInvest += value;
            } else {
                projDebit += value;
            }

            const typeClass = isIncome ? 'text-emerald-400' : 'text-rose-400';
            const sign = isIncome ? '+' : '-';

            const badges = {
                'debit': '<span class="bg-slate-600 text-white text-[10px] px-2 py-0.5 rounded ml-2">Débito</span>',
                'credit': '<span class="bg-blue-900/50 text-blue-300 text-[10px] px-2 py-0.5 rounded ml-2">Crédito</span>',
                'investimento': '<span class="bg-amber-900/50 text-amber-300 text-[10px] px-2 py-0.5 rounded ml-2">Invest.</span>'
            };
            const pmBadge = badges[sim.paymentMethod || 'debit'];

            const tr = document.createElement('tr');
            tr.className = "group transition";
            tr.innerHTML = `
                <td class="py-3 px-4">
                    <div class="flex flex-col">
                        <span class="font-medium text-white">${sim.desc}</span>
                        <span class="text-[10px] font-bold uppercase nm-inset px-2 py-0.5 rounded w-fit text-slate-500 mt-1">${sim.paymentMethod || 'débito'}</span>
                    </div>
                </td>
                <td class="py-3 px-4 font-bold ${typeClass} sensitive transition-all">${sign} ${formatCurrency(sim.amount)}</td>
                <td class="py-3 px-4 text-center">
                    <button onclick="removeSimulation(${index})" class="nm-btn p-2 rounded-lg text-slate-500 hover:text-rose-400 transition" title="Remover">
                        <i class="fa-solid fa-trash-can text-sm"></i>
                    </button>
                </td>
            `;
            simList.appendChild(tr);
        });
    }

    const setProjDisplay = (baseId, projId, projVal, baseVal) => {
        const baseEl = document.getElementById(baseId);
        const projEl = document.getElementById(projId);
        if (baseEl) baseEl.textContent = formatCurrency(baseVal);
        if (projEl) {
            projEl.textContent = formatCurrency(projVal);
            projEl.classList.remove('text-emerald-400', 'text-rose-400', 'text-white');
            if (projVal > baseVal) projEl.classList.add('text-emerald-400');
            else if (projVal < baseVal) projEl.classList.add('text-rose-400');
            else projEl.classList.add('text-white');
        }
    };

    setProjDisplay('simBaseDebit', 'simProjDebit', projDebit, baseDebit);
    setProjDisplay('simBaseCredit', 'simProjCredit', projCredit, baseCredit);
    setProjDisplay('simBaseInvest', 'simProjInvest', projInvest, baseInvest);
};

if (simForm) {
    simForm.addEventListener('submit', (e) => {
        e.preventDefault();
        let selectedType = 'income';
        for (const t of simTypeInputs) {
            if (t.checked) { selectedType = t.value; break; }
        }

        let selectedPayment = 'debit';
        if (simPaymentMethodInputs) {
            for (const pm of simPaymentMethodInputs) {
                if (pm.checked) { selectedPayment = pm.value; break; }
            }
        }

        simulations.push({
            desc: simDesc.value.trim(),
            amount: parseFloat(simAmount.value),
            type: selectedType,
            paymentMethod: selectedPayment
        });
        simForm.reset();
        updateDashboard(); // this will trigger renderSimulations
        showToast('Simulação adicionada!');
    });
}

window.removeSimulation = (index) => {
    simulations.splice(index, 1);
    updateDashboard();
};

// Dynamic Form Category options based on type and payment method
const updateCategories = () => {
    let selectedType = 'income';
    for (const type of typeInputs) {
        if (type.checked) { selectedType = type.value; break; }
    }

    let selectedPayment = 'debit';
    if (paymentMethodInputs) {
        for (const pm of paymentMethodInputs) {
            if (pm.checked) { selectedPayment = pm.value; break; }
        }
    }

    categoryInput.innerHTML = '';

    if (selectedPayment === 'investimento') {
        const investCats = selectedType === 'income' ? ['Entrada', 'Atualização'] : ['Saída', 'Atualização'];
        investCats.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            categoryInput.appendChild(option);
        });
    } else {
        const incomeCategories = ['Salário', 'Investimentos', 'Outros'];
        let expenseCategories = ['Alimentação', 'Moradia', 'Transporte', 'Lazer', 'Saúde', 'Educação', 'Compras', 'Investimentos', 'Outros'];

        if (selectedPayment === 'debit') {
            expenseCategories = ['Contas', ...expenseCategories];
        }

        const targetCategories = selectedType === 'income' ? incomeCategories : expenseCategories;

        targetCategories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            categoryInput.appendChild(option);
        });
    }
};

typeInputs.forEach(input => input.addEventListener('change', updateCategories));
if (paymentMethodInputs) {
    Array.from(paymentMethodInputs).forEach(input => input.addEventListener('change', updateCategories));
}

// Populate Month Selector
const populateMonthSelector = () => {
    if (!chartMonthSelector) return;

    const monthsSet = new Set();
    transactions.forEach(t => {
        monthsSet.add(t.date.substring(0, 7)); // YYYY-MM
    });

    const now = new Date();
    const currentMonthStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    monthsSet.add(currentMonthStr);

    const sortedMonths = Array.from(monthsSet).sort().reverse();

    chartMonthSelector.innerHTML = '';

    sortedMonths.forEach(m => {
        const [year, month] = m.split('-');
        const date = new Date(year, month - 1, 1);
        const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

        const option = document.createElement('option');
        option.value = m;
        option.textContent = label.charAt(0).toUpperCase() + label.slice(1);
        chartMonthSelector.appendChild(option);
    });

    if (!currentChartMonth || !sortedMonths.includes(currentChartMonth)) {
        currentChartMonth = currentMonthStr;
    }

    chartMonthSelector.value = currentChartMonth;
};

if (chartMonthSelector) {
    chartMonthSelector.addEventListener('change', (e) => {
        currentChartMonth = e.target.value;
        renderCharts();
    });
}

// Visibility Toggle
let isValuesHidden = localStorage.getItem('hideValues') === 'true';

window.toggleVisibility = () => {
    isValuesHidden = !isValuesHidden;
    localStorage.setItem('hideValues', isValuesHidden);
    applyVisibility();
};

const applyVisibility = () => {
    const icon = document.getElementById('visibilityIcon');
    if (isValuesHidden) {
        document.body.classList.add('hide-values');
        if (icon) {
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        }
    } else {
        document.body.classList.remove('hide-values');
        if (icon) {
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }
};

// Initialize App
const init = () => {
    populateMonthSelector();
    renderTable();
    updateDashboard();
    renderCharts();
    renderWishlist();
};

// Trigger update to populate initial categories correctly
updateCategories();

// Apply visibility on load
applyVisibility();

init();
