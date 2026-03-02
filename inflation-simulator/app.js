document.addEventListener('DOMContentLoaded', () => {
    // Input Elements
    const inputs = {
        savings: document.getElementById('currentSavings'),
        investment: document.getElementById('monthlyInvestment'),
        returnRate: document.getElementById('expectedReturn'),
        inflation: document.getElementById('inflationRate'),
        years: document.getElementById('timeHorizon')
    };

    // Display Elements for Sliders
    const displays = {
        returnRate: document.getElementById('expectedReturnDisplay'),
        inflation: document.getElementById('inflationRateDisplay'),
        years: document.getElementById('timeHorizonDisplay'),
        cpiYears: document.getElementById('cpiYearsDisplay')
    };

    // Embed CSV Data (Index Values, Base 2012=100)
    const cpiData = [
        {
            category: "Food and Beverages",
            icon: "🍔",
            currentBase: 104.03 // Jan 2026 Index Value
        },
        {
            category: "Housing",
            icon: "🏠",
            currentBase: 102.02 // Jan 2026 Index Value
        },
        {
            category: "Transport",
            icon: "🚗",
            currentBase: 100.64 // Jan 2026 Index Value
        }
    ];

    const cpiContainer = document.getElementById('cpiContainer');
    const cpiSearch = document.getElementById('cpiSearch');

    // Metric Displays
    const metrics = {
        nominal: document.getElementById('nominalValueDisplay'),
        real: document.getElementById('realValueDisplay')
    };

    let chartInstance = null;

    // Currency Formatter
    const formatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0
    });

    // Setup Event Listeners
    function setupListeners() {
        // Number inputs
        ['savings', 'investment'].forEach(key => {
            inputs[key].addEventListener('input', updateSimulation);
        });

        // Slider inputs
        inputs.returnRate.addEventListener('input', (e) => {
            displays.returnRate.textContent = `${e.target.value}%`;
            updateSimulation();
        });

        inputs.inflation.addEventListener('input', (e) => {
            displays.inflation.textContent = `${e.target.value}%`;
            updateSimulation();
        });

        inputs.years.addEventListener('input', (e) => {
            displays.years.textContent = `${e.target.value} years`;
            updateSimulation();
        });
    }

    // Core Simulation Logic
    function calculateGrowth(principal, monthlyContrib, annualRate, years) {
        const r = annualRate / 100 / 12;
        const n = years * 12;

        if (r === 0) {
            return principal + (monthlyContrib * n);
        }

        // Future Value Formula: FV = P(1+r)^n + PMT [ ((1+r)^n - 1) / r ]
        const compoundPrincipal = principal * Math.pow(1 + r, n);
        const compoundSeries = monthlyContrib * ((Math.pow(1 + r, n) - 1) / r);

        return compoundPrincipal + compoundSeries;
    }

    function generateData() {
        const P = parseFloat(inputs.savings.value) || 0;
        const PMT = parseFloat(inputs.investment.value) || 0;
        const R = parseFloat(inputs.returnRate.value) || 0;
        const I = parseFloat(inputs.inflation.value) || 0;
        const Y = parseInt(inputs.years.value) || 1;

        const labels = [];
        const nominalData = [];
        const realData = [];

        const currentYear = new Date().getFullYear();

        for (let year = 0; year <= Y; year++) {
            labels.push((currentYear + year).toString());

            const nominalAtYear = calculateGrowth(P, PMT, R, year);
            nominalData.push(nominalAtYear);

            // Calculate real purchasing power: Nominal / (1 + inflation)^years
            const inflationFactor = Math.pow(1 + (I / 100), year);
            const realAtYear = nominalAtYear / inflationFactor;
            realData.push(realAtYear);
        }

        return { labels, nominalData, realData };
    }

    // Dynamic Render for CPI Grid
    function renderCpiGrid(inflationMultiplier) {
        if (!cpiContainer) return;

        const searchTerm = (cpiSearch && cpiSearch.value) ? cpiSearch.value.toLowerCase() : "";
        cpiContainer.innerHTML = ""; // Clear existing

        const filteredData = cpiData.filter(item =>
            item.category.toLowerCase().includes(searchTerm)
        );

        if (filteredData.length === 0) {
            cpiContainer.innerHTML = '<p style="color: var(--text-secondary); width: 100%; text-align: center; grid-column: 1/-1;">No categories found.</p>';
            return;
        }

        filteredData.forEach(item => {
            const futureValue = item.currentBase * inflationMultiplier;

            const cardHTML = `
                <div class="cpi-card">
                  <div class="cpi-icon">${item.icon}</div>
                  <div class="cpi-details">
                    <h4>${item.category}</h4>
                    <div class="cpi-prices">
                      <div class="cpi-current">Today (Idx): <span class="val">${item.currentBase.toFixed(2)}</span></div>
                      <div class="cpi-future">Future (Idx): <span class="val">${futureValue.toFixed(2)}</span></div>
                    </div>
                  </div>
                </div>
            `;
            cpiContainer.insertAdjacentHTML('beforeend', cardHTML);
        });
    }

    // Chart Rendering
    function renderChart(data) {
        const ctx = document.getElementById('growthChart').getContext('2d');

        // Chart.js global defaults for Light theme
        Chart.defaults.color = '#6c757d';
        Chart.defaults.font.family = "'Outfit', sans-serif";

        if (chartInstance) {
            chartInstance.destroy();
        }

        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: data.labels,
                datasets: [
                    {
                        label: 'Nominal Value',
                        data: data.nominalData,
                        borderColor: '#0d6efd', // Primary Blue
                        backgroundColor: 'rgba(13, 110, 253, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.1,
                        pointRadius: 0,
                        pointHoverRadius: 6
                    },
                    {
                        label: 'Real Purchasing Power',
                        data: data.realData,
                        borderColor: '#dc3545', // Danger Red
                        backgroundColor: 'rgba(220, 53, 69, 0.1)',
                        borderWidth: 3,
                        fill: true,
                        tension: 0.1,
                        pointRadius: 0,
                        pointHoverRadius: 6
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            usePointStyle: true,
                            padding: 20
                        }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        titleColor: '#212529',
                        bodyColor: '#212529',
                        borderColor: 'rgba(0, 0, 0, 0.1)',
                        borderWidth: 1,
                        padding: 12,
                        callbacks: {
                            label: function (context) {
                                return `${context.dataset.label}: ${formatter.format(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)',
                            drawBorder: false
                        }
                    },
                    y: {
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)',
                            drawBorder: false
                        },
                        ticks: {
                            callback: function (value) {
                                // Formatting large y-axis numbers
                                if (value >= 10000000) return '₹' + (value / 10000000).toFixed(2) + 'Cr';
                                if (value >= 100000) return '₹' + (value / 100000).toFixed(2) + 'L';
                                if (value >= 1000) return '₹' + (value / 1000).toFixed(0) + 'k';
                                return '₹' + value;
                            }
                        }
                    }
                },
                interaction: {
                    mode: 'nearest',
                    axis: 'x',
                    intersect: false
                }
            }
        });

        // Update Top Metric Cards
        const finalNominal = data.nominalData[data.nominalData.length - 1];
        const finalReal = data.realData[data.realData.length - 1];

        metrics.nominal.textContent = formatter.format(finalNominal);
        metrics.real.textContent = formatter.format(finalReal);

        // Update Real-World CPI Basket
        const I = parseFloat(inputs.inflation.value) || 0;
        const Y = parseInt(inputs.years.value) || 1;

        if (displays.cpiYears) {
            displays.cpiYears.textContent = Y;
        }

        // Calculate compounded inflation impact
        const inflationMultiplier = Math.pow(1 + (I / 100), Y);

        renderCpiGrid(inflationMultiplier);
    }

    function updateSimulation() {
        const data = generateData();
        renderChart(data);
    }

    // Initialize
    setupListeners();

    // Add Search Listener
    if (cpiSearch) {
        cpiSearch.addEventListener('input', () => {
            const I = parseFloat(inputs.inflation.value) || 0;
            const Y = parseInt(inputs.years.value) || 1;
            const inflationMultiplier = Math.pow(1 + (I / 100), Y);
            renderCpiGrid(inflationMultiplier);
        });
    }

    updateSimulation();
});
