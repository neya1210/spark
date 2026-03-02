document.addEventListener('DOMContentLoaded', () => {
    // Input Elements
    const inputs = {
        repoRate: document.getElementById('repoRate'),
        baseGdp: document.getElementById('baseGdp'),
        globalInflation: document.getElementById('globalInflation'),
        currentFx: document.getElementById('currentFx'),
        currentGdp: document.getElementById('currentGdp')
    };

    // Display Elements
    const displays = {
        repoRate: document.getElementById('repoRateDisplay'),
        baseGdp: document.getElementById('baseGdpDisplay'),
        globalInflation: document.getElementById('globalInflationDisplay'),
        gdp: document.getElementById('gdpDisplay'),
        fx: document.getElementById('fxDisplay')
    };

    let macroChartInstance = null;
    let fxChartInstance = null;

    // Formatters
    const currencyFormatter = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 2
    });

    const usdFormatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 2
    });

    // Event Listeners
    function setupListeners() {
        inputs.repoRate.addEventListener('input', (e) => {
            displays.repoRate.textContent = `${parseFloat(e.target.value).toFixed(2)}%`;
            updateSimulation();
        });

        inputs.baseGdp.addEventListener('input', (e) => {
            displays.baseGdp.textContent = `${parseFloat(e.target.value).toFixed(1)}%`;
            updateSimulation();
        });

        inputs.globalInflation.addEventListener('input', (e) => {
            displays.globalInflation.textContent = `${parseFloat(e.target.value).toFixed(1)}%`;
            updateSimulation();
        });

        inputs.currentFx.addEventListener('input', updateSimulation);
        inputs.currentGdp.addEventListener('input', updateSimulation);
    }

    // Simplified Macro Math Engine
    function generateData() {
        const rate = parseFloat(inputs.repoRate.value) || 6.5;
        const gdpPotential = parseFloat(inputs.baseGdp.value) || 7.0;
        const glInf = parseFloat(inputs.globalInflation.value) || 2.5;
        const initialFx = parseFloat(inputs.currentFx.value) || 83.0;
        const initialGdp = parseFloat(inputs.currentGdp.value) || 3.7; // Trillions

        const YEARS = 10;

        // The RBI Balancing Act Constants
        const NEUTRAL_RATE = 6.5;
        const INFLATION_TARGET = 4.0;

        const data = {
            labels: [],
            gdpGrowthData: [],
            projectedGdpTotal: [],
            inflationData: [],
            fxData: []
        };

        const currentYear = new Date().getFullYear();

        let runningGdp = initialGdp;
        let runningFx = initialFx;

        for (let i = 0; i <= YEARS; i++) {
            data.labels.push((currentYear + i).toString());

            const rateDifference = NEUTRAL_RATE - rate; // Positive if money is cheap, negative if expensive

            // Simple Inflation Model: 
            // Cheap money pushes inflation aggressively up +2% per 1% drop in rates.
            // Expensive money drops inflation down towards a floor.
            const projectedInflation = Math.max(1.0, INFLATION_TARGET + (rateDifference * 2.0));
            data.inflationData.push(projectedInflation);

            // Simple GDP Growth Model: 
            // Cheap money juices growth linearly by +1% per 1% drop in rates.
            const projectedGrowth = Math.max(0, gdpPotential + (rateDifference * 1.0));
            data.gdpGrowthData.push(projectedGrowth);

            if (i > 0) {
                runningGdp = runningGdp * (1 + (projectedGrowth / 100));
            }
            data.projectedGdpTotal.push(runningGdp);

            // Simple Exchange Rate Model (PPP):
            // INR value drops proportional to the inflation difference against the US Baseline.
            if (i > 0) {
                runningFx = runningFx * ((1 + (projectedInflation / 100)) / (1 + (glInf / 100)));
            }
            data.fxData.push(runningFx);
        }

        return data;
    }

    // Rendering
    function renderCharts(data) {
        // Styling adjusted for Light Mode Theme
        Chart.defaults.color = '#6c757d';
        Chart.defaults.font.family = "'Outfit', sans-serif";

        // Macro Chart (Growth vs Inflation)
        const macroCtx = document.getElementById('macroChart').getContext('2d');
        if (macroChartInstance) macroChartInstance.destroy();

        macroChartInstance = new Chart(macroCtx, {
            type: 'line',
            data: {
                labels: data.labels,
                datasets: [
                    {
                        label: 'GDP Growth (%)',
                        data: data.gdpGrowthData,
                        borderColor: '#0d6efd', // Primary Blue
                        borderWidth: 3,
                        tension: 0.1,
                        fill: false,
                    },
                    {
                        label: 'CPI Inflation (%)',
                        data: data.inflationData,
                        borderColor: '#dc3545', // Danger Red
                        borderWidth: 3,
                        tension: 0.1,
                        fill: false,
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: (context) => `${context.dataset.label}: ${context.parsed.y.toFixed(2)}%`
                        }
                    }
                },
                scales: {
                    y: {
                        grid: { color: 'rgba(0, 0, 0, 0.05)' },
                        title: { display: true, text: 'Percentage (%)' }
                    },
                    x: {
                        grid: { color: 'rgba(0, 0, 0, 0.05)' },
                    }
                }
            }
        });

        // FX Chart
        const fxCtx = document.getElementById('fxChart').getContext('2d');
        if (fxChartInstance) fxChartInstance.destroy();

        fxChartInstance = new Chart(fxCtx, {
            type: 'line',
            data: {
                labels: data.labels,
                datasets: [{
                    label: 'USD/INR Exchange Rate',
                    data: data.fxData,
                    borderColor: '#ffc107', // Warning Yellow/Gold
                    backgroundColor: 'rgba(255, 193, 7, 0.15)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { position: 'top' },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: (context) => `1 USD = ₹${context.parsed.y.toFixed(2)}`
                        }
                    }
                },
                scales: {
                    y: {
                        grid: { color: 'rgba(0, 0, 0, 0.05)' },
                        title: { display: true, text: 'Rupees (₹) per USD ($)' }
                    },
                    x: {
                        grid: { color: 'rgba(0, 0, 0, 0.05)' },
                    }
                }
            }
        });

        // Update Top Metric Cards
        const finalGdp = data.projectedGdpTotal[data.projectedGdpTotal.length - 1];
        const finalFx = data.fxData[data.fxData.length - 1];

        displays.gdp.textContent = `$${finalGdp.toFixed(2)} Trillion`;
        displays.fx.textContent = currencyFormatter.format(finalFx);
    }

    function updateSimulation() {
        const data = generateData();
        renderCharts(data);
    }

    setupListeners();
    updateSimulation();
});
