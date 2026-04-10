/* ============================================================
   AERO-SHADE Dashboard — JavaScript Logic
   Real-time data simulation + Chart.js visualizations
   ============================================================ */

'use strict';

// ============================================================
// GLOBAL STATE
// ============================================================
const state = {
  currentSection: 'overview',
  solarOutput: 48.6,
  ambientTemp: 42,
  canopyTemp: 34,
  humidity: 38,
  windSpeed: 12,
  cloudCover: 15,
  aqi: 72,
  pm25: 28,
  co2: 412,
  no2: 18,
  evActive: 12,
  waterHarvested: 1240,
  irradiance: 842,
  charts: {},
  sparklines: {},
  sparkData: {
    temp: [], hum: [], pm: [], co2: [], solar: [], wind: []
  }
};

// Chart.js defaults — dark theme
Chart.defaults.color = '#64748b';
Chart.defaults.borderColor = 'rgba(99,102,241,0.12)';
Chart.defaults.font.family = 'Outfit';
Chart.defaults.font.size = 11;

// ============================================================
// NAVIGATION
// ============================================================
function showSection(sectionId, linkEl) {
  // Hide all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  // Show target
  document.getElementById(`section-${sectionId}`).classList.add('active');
  if (linkEl) linkEl.classList.add('active');

  // Update page title
  const titles = {
    overview: 'System Overview',
    energy: 'Solar Energy Monitor',
    environment: 'Environmental Analytics',
    ev: 'EV Charging Management',
    iot: 'IoT Sensor Network',
    design: 'Design Specifications'
  };
  document.getElementById('pageTitle').textContent = titles[sectionId] || sectionId;

  state.currentSection = sectionId;

  // Init section-specific charts lazily
  if (sectionId === 'energy' && !state.charts.weekly) { initEnergyCharts(); }
  if (sectionId === 'environment' && !state.charts.temp) { initEnvironmentCharts(); }
  if (sectionId === 'ev' && !state.charts.ev) { initEVCharts(); }
  if (sectionId === 'iot' && !state.sparklines.temp) { initSparklines(); }
}

// ============================================================
// CLOCK
// ============================================================
function updateClock() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  document.getElementById('timeDisplay').textContent =
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}
setInterval(updateClock, 1000);
updateClock();

// ============================================================
// HELPERS
// ============================================================
function randomBetween(min, max) { return +(Math.random() * (max - min) + min).toFixed(1); }
function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function lerp(current, target, factor = 0.1) {
  return +(current + (target - current) * factor).toFixed(2);
}

function generateTimeLabels(hours = 24) {
  const labels = [];
  for (let h = 0; h < hours; h++) {
    labels.push(`${String(h).padStart(2,'0')}:00`);
  }
  return labels;
}

function solarCurve(hours = 24) {
  return Array.from({ length: hours }, (_, h) => {
    if (h < 5 || h > 20) return 0;
    const x = (h - 12.5) / 4.5;
    const v = Math.exp(-x * x) * 58 + randomBetween(-2, 2);
    return Math.max(0, +v.toFixed(1));
  });
}

// ============================================================
// OVERVIEW CHARTS (init on load)
// ============================================================
function initOverviewCharts() {
  initEnergyLineChart();
  initAQIGauge();
}

function initEnergyLineChart() {
  const ctx = document.getElementById('energyChart');
  if (!ctx) return;
  const labels = generateTimeLabels(24);
  const solarData = solarCurve(24);
  const gridData = solarData.map(v => +(v * 0.42 + randomBetween(-1, 1)).toFixed(1));

  state.charts.energyLine = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Solar Output (kW)',
          data: solarData,
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245,158,11,0.08)',
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.45,
          fill: true
        },
        {
          label: 'Grid Export (kW)',
          data: gridData,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59,130,246,0.05)',
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.45,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      animation: { duration: 1000 },
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' }, ticks: { maxTicksLimit: 8 } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' }, min: 0 }
      }
    }
  });
}

function initAQIGauge() {
  const ctx = document.getElementById('aqiGauge');
  if (!ctx) return;
  const aqi = state.aqi;
  const remaining = 300 - aqi;

  const color = aqi <= 50 ? '#10b981' : aqi <= 100 ? '#f59e0b' : '#ef4444';

  state.charts.aqiGauge = new Chart(ctx, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [aqi, remaining],
        backgroundColor: [color, 'rgba(255,255,255,0.05)'],
        borderWidth: 0,
        borderRadius: [6, 0]
      }]
    },
    options: {
      circumference: 220,
      rotation: -110,
      cutout: '78%',
      animation: { animateRotate: true, duration: 1200 },
      plugins: { legend: { display: false }, tooltip: { enabled: false } }
    }
  });
}

// ============================================================
// ENERGY SECTION CHARTS
// ============================================================
function initEnergyCharts() {
  initWeeklyChart();
  initEnergyPieChart();
  initPanelGrid();
  initMonthlyChart();
}

function initWeeklyChart() {
  const ctx = document.getElementById('weeklyChart');
  if (!ctx) return;
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const data = [285, 310, 298, 325, 312, 290, 312];

  state.charts.weekly = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: days,
      datasets: [{
        label: 'kWh Generated',
        data,
        backgroundColor: data.map((v, i) => i === 6 ? 'rgba(245,158,11,0.9)' : 'rgba(245,158,11,0.45)'),
        borderRadius: 8,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' }, min: 0 }
      }
    }
  });
}

function initEnergyPieChart() {
  const ctx = document.getElementById('energyPie');
  if (!ctx) return;
  const labels = ['EV Charging', 'Grid Export', 'OLED Displays', 'IoT/Sensors', 'Lighting'];
  const data = [45, 30, 12, 5, 8];
  const colors = ['#10b981', '#3b82f6', '#6366f1', '#f59e0b', '#ec4899'];

  state.charts.pie = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors, borderWidth: 0, borderRadius: 4 }]
    },
    options: {
      cutout: '65%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.parsed}%`
          }
        }
      }
    }
  });

  // Custom legend
  const legend = document.getElementById('pieLegend');
  if (legend) {
    legend.innerHTML = labels.map((l, i) =>
      `<div class="pie-legend-item"><div class="pie-dot" style="background:${colors[i]}"></div>${l} (${data[i]}%)</div>`
    ).join('');
  }
}

function initPanelGrid() {
  const grid = document.getElementById('panelGrid');
  if (!grid) return;
  grid.innerHTML = '';
  const total = 48;
  for (let i = 0; i < total; i++) {
    const r = Math.random();
    let cls = 'active';
    if (r > 0.85) cls = 'low';
    if (r > 0.96) cls = 'fault';
    const cell = document.createElement('div');
    cell.className = `panel-cell ${cls}`;
    const output = cls === 'active' ? randomBetween(0.9, 1.05) : cls === 'low' ? randomBetween(0.5,0.8) : 0;
    cell.title = `Panel ${i+1}: ${cls.toUpperCase()} — ${output} kWp`;
    grid.appendChild(cell);
  }
}

function initMonthlyChart() {
  const ctx = document.getElementById('monthlyChart');
  if (!ctx) return;
  const months = ['Oct','Nov','Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep'];
  const data2024 = [280,240,220,200,245,320,350,380,360,370,355,312];
  const dataProj = [290,250,230,210,260,330,360,390,375,385,370,325];

  state.charts.monthly = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Actual (MWh)',
          data: data2024,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.08)',
          borderWidth: 2.5,
          tension: 0.4,
          pointRadius: 4,
          fill: true
        },
        {
          label: 'Projected (MWh)',
          data: dataProj,
          borderColor: '#6366f1',
          borderDash: [6, 4],
          backgroundColor: 'transparent',
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 3
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 12, padding: 16, font: { size: 11 } }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' } }
      }
    }
  });
}

// ============================================================
// ENVIRONMENT SECTION CHARTS
// ============================================================
function initEnvironmentCharts() {
  initTempComparisonChart();
  initAQIRadar();
  initCO2Chart();
}

function initTempComparisonChart() {
  const ctx = document.getElementById('tempChart');
  if (!ctx) return;
  const labels = generateTimeLabels(24);
  const ambient = labels.map((_, h) => {
    if (h < 6) return randomBetween(28, 32);
    if (h < 12) return randomBetween(32, 42);
    if (h < 16) return randomBetween(40, 46);
    if (h < 20) return randomBetween(36, 42);
    return randomBetween(30, 36);
  });
  const canopy = ambient.map(v => +(v - randomBetween(6, 10)).toFixed(1));

  state.charts.temp = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Ambient Temp (°C)',
          data: ambient,
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239,68,68,0.06)',
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.45,
          fill: true
        },
        {
          label: 'Under Canopy (°C)',
          data: canopy,
          borderColor: '#10b981',
          backgroundColor: 'rgba(16,185,129,0.06)',
          borderWidth: 2.5,
          pointRadius: 0,
          tension: 0.45,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 12, padding: 16, font: { size: 11 } }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' }, ticks: { maxTicksLimit: 8 } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' } }
      }
    }
  });
}

function initAQIRadar() {
  const ctx = document.getElementById('aqiRadar');
  if (!ctx) return;
  state.charts.aqiRadar = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['PM2.5', 'PM10', 'CO₂', 'NO₂', 'SO₂', 'CO', 'O₃'],
      datasets: [
        {
          label: 'Current Levels',
          data: [45, 38, 55, 30, 20, 25, 42],
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245,158,11,0.12)',
          borderWidth: 2,
          pointBackgroundColor: '#f59e0b',
          pointRadius: 3
        },
        {
          label: 'Safe Limits',
          data: [60, 60, 60, 60, 60, 60, 60],
          borderColor: 'rgba(16,185,129,0.4)',
          backgroundColor: 'rgba(16,185,129,0.04)',
          borderWidth: 1.5,
          borderDash: [4, 4],
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } }
        }
      },
      scales: {
        r: {
          grid: { color: 'rgba(99,102,241,0.15)' },
          ticks: { display: false },
          pointLabels: { font: { size: 10 } },
          min: 0, max: 80
        }
      }
    }
  });
}

function initCO2Chart() {
  const ctx = document.getElementById('co2Chart');
  if (!ctx) return;
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  state.charts.co2Chart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        {
          label: 'CO₂ Offset (tonnes)',
          data: [4.2, 5.1, 6.8, 7.2, 7.8, 8.1, 8.6, 8.4, 7.9, 6.5, 5.2, 4.8],
          backgroundColor: 'rgba(16,185,129,0.55)',
          borderRadius: 6,
          borderSkipped: false
        }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' }, title: { display: true, text: 'Tonnes CO₂', font: { size: 10 } } }
      }
    }
  });
}

// ============================================================
// EV SECTION CHARTS
// ============================================================
function initEVCharts() {
  initBayGrid();
  initEVActivityChart();
  initVehicleTypeChart();
  initRevenueChart();
}

function initBayGrid() {
  const grid = document.getElementById('bayGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const statuses = [
    'charging','charging','charging','charging','charging','charging',
    'charging','charging','charging','charging','charging','charging',
    'available','available','available','available','fault','available'
  ];
  const powers = [45,50,48,42,50,47,44,50,49,46,43,50, 0,0,0,0,0,0];
  const vehicles = ['🚗','🏍️','🚕','🚐','🚗','🏍️','🚗','🚕','🚐','🚗','🏍️','🚗',
                    '','','','','⚠️',''];

  statuses.forEach((s, i) => {
    const slot = document.createElement('div');
    slot.className = `bay-slot ${s}`;
    slot.id = `bay-${i+1}`;
    slot.innerHTML = `
      <div class="bay-num">Bay ${String(i+1).padStart(2,'0')}</div>
      <div class="bay-icon">${vehicles[i] || (s === 'available' ? '🔌' : '⚡')}</div>
      <div class="bay-status">${s === 'charging' ? 'Charging' : s === 'available' ? 'Available' : 'Fault'}</div>
      <div class="bay-power">${s === 'charging' ? powers[i] + ' kW' : s === 'fault' ? 'Error' : '—'}</div>
    `;
    grid.appendChild(slot);
  });
}

function initEVActivityChart() {
  const ctx = document.getElementById('evChart');
  if (!ctx) return;
  const labels = generateTimeLabels(24);
  const data = labels.map((_, h) => {
    if (h < 6) return randomInt(0, 3);
    if (h < 9) return randomInt(5, 14);
    if (h < 12) return randomInt(10, 18);
    if (h < 15) return randomInt(12, 18);
    if (h < 18) return randomInt(8, 16);
    if (h < 21) return randomInt(5, 12);
    return randomInt(0, 6);
  });

  state.charts.ev = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Active Sessions',
        data,
        backgroundColor: 'rgba(16,185,129,0.55)',
        borderRadius: 4,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' }, ticks: { maxTicksLimit: 8 } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' }, max: 18, min: 0 }
      }
    }
  });
}

function initVehicleTypeChart() {
  const ctx = document.getElementById('vehicleChart');
  if (!ctx) return;
  const labels = ['2-Wheeler', '4-Wheeler', 'Auto/Taxi', 'Bus/Van', 'E-Cycle'];
  const data = [32, 42, 15, 6, 5];
  const colors = ['#f59e0b','#10b981','#3b82f6','#6366f1','#ec4899'];

  state.charts.vehicle = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{ data, backgroundColor: colors, borderWidth: 0, borderRadius: 4 }]
    },
    options: {
      cutout: '60%',
      plugins: {
        legend: {
          display: true,
          position: 'right',
          labels: { boxWidth: 10, font: { size: 10 }, padding: 8 }
        }
      }
    }
  });
}

function initRevenueChart() {
  const ctx = document.getElementById('revenueChart');
  if (!ctx) return;
  const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const data = [3820, 4200, 3950, 4680, 4900, 5200, 4680];

  state.charts.revenue = new Chart(ctx, {
    type: 'line',
    data: {
      labels: days,
      datasets: [{
        label: 'Revenue (₹)',
        data,
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99,102,241,0.1)',
        borderWidth: 2.5,
        tension: 0.4,
        pointBackgroundColor: '#6366f1',
        pointRadius: 5,
        fill: true
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' } }
      }
    }
  });
}

// ============================================================
// IoT SPARKLINES
// ============================================================
function initSparklines() {
  const sparkConfig = (color) => ({
    type: 'line',
    data: { labels: Array(30).fill(''), datasets: [{
      data: [], borderColor: color,
      backgroundColor: color.replace(')',',0.1)').replace('rgb','rgba'),
      borderWidth: 1.5, pointRadius: 0, tension: 0.4, fill: true
    }]},
    options: {
      responsive: true,
      animation: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },
        y: { display: false }
      }
    }
  });

  const ids = [
    { id: 'tempSparkline',  color: '#ef4444', key: 'temp' },
    { id: 'humSparkline',   color: '#3b82f6', key: 'hum' },
    { id: 'pmSparkline',    color: '#f59e0b', key: 'pm' },
    { id: 'co2Sparkline',   color: '#6366f1', key: 'co2' },
    { id: 'solarSparkline', color: '#f59e0b', key: 'solar' },
    { id: 'windSparkline',  color: '#10b981', key: 'wind' }
  ];

  const seededData = {
    temp:  Array.from({length:30}, () => randomBetween(40,44)),
    hum:   Array.from({length:30}, () => randomBetween(35,42)),
    pm:    Array.from({length:30}, () => randomBetween(24,34)),
    co2:   Array.from({length:30}, () => randomBetween(400,425)),
    solar: Array.from({length:30}, () => randomBetween(820,870)),
    wind:  Array.from({length:30}, () => randomBetween(8,18))
  };

  ids.forEach(({ id, color, key }) => {
    const ctx = document.getElementById(id);
    if (!ctx) return;
    const cfg = sparkConfig(color);
    cfg.data.datasets[0].data = [...seededData[key]];
    state.sparklines[key] = new Chart(ctx, cfg);
    state.sparkData[key] = [...seededData[key]];
  });

  initSensorFeedChart();
}

function initSensorFeedChart() {
  const ctx = document.getElementById('sensorFeed');
  if (!ctx) return;

  const labels = Array.from({length:60}, (_,i) => i === 0 ? '60s ago' : i === 59 ? 'Now' : '');
  state.charts.sensorFeed = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Temp (°C)',   data: Array.from({length:60}, () => randomBetween(40,45)), borderColor: '#ef4444', borderWidth: 2, pointRadius: 0, tension: 0.4 },
        { label: 'Humidity (%)' , data: Array.from({length:60}, () => randomBetween(34,42)), borderColor: '#3b82f6', borderWidth: 2, pointRadius: 0, tension: 0.4 },
        { label: 'AQI/10',     data: Array.from({length:60}, () => randomBetween(6,9)),    borderColor: '#f59e0b', borderWidth: 2, pointRadius: 0, tension: 0.4 },
        { label: 'Wind (km/h)', data: Array.from({length:60}, () => randomBetween(8,18)),  borderColor: '#10b981', borderWidth: 2, pointRadius: 0, tension: 0.4 }
      ]
    },
    options: {
      responsive: true,
      animation: false,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 12, font: { size: 10 }, padding: 16 }
        }
      },
      scales: {
        x: { grid: { color: 'rgba(99,102,241,0.07)' }, ticks: { maxTicksLimit: 4 } },
        y: { grid: { color: 'rgba(99,102,241,0.07)' } }
      }
    }
  });
}

// ============================================================
// REAL-TIME DATA SIMULATION
// ============================================================
function simulateSensorData() {
  // Drift values slowly
  state.solarOutput  = Math.max(0, Math.min(58, state.solarOutput + randomBetween(-1.2, 1.2)));
  state.ambientTemp  = Math.max(36, Math.min(47, state.ambientTemp + randomBetween(-0.5, 0.5)));
  state.humidity     = Math.max(30, Math.min(55, state.humidity + randomBetween(-0.4, 0.4)));
  state.windSpeed    = Math.max(5,  Math.min(25, state.windSpeed + randomBetween(-0.8, 0.8)));
  state.aqi          = Math.max(40, Math.min(120, state.aqi + randomBetween(-2, 2)));
  state.pm25         = Math.max(15, Math.min(45, state.pm25 + randomBetween(-0.8, 0.8)));
  state.co2          = Math.max(400, Math.min(435, state.co2 + randomBetween(-1, 1)));
  state.irradiance   = Math.max(700, Math.min(900, state.irradiance + randomBetween(-5, 5)));
  state.evActive     = Math.max(8,  Math.min(18, state.evActive + (Math.random() > 0.85 ? (Math.random() > 0.5 ? 1 : -1) : 0)));
  state.waterHarvested += randomBetween(0, 0.5);

  // Update DOM
  document.getElementById('solarOutput').textContent = `${state.solarOutput.toFixed(1)} kW`;
  document.getElementById('evCount').textContent      = `${state.evActive} / 18`;
  document.getElementById('waterVal').textContent     = `${Math.floor(state.waterHarvested).toLocaleString()} L`;
  document.getElementById('aqiVal').textContent       = Math.round(state.aqi);
  document.getElementById('pm25').textContent         = `${state.pm25.toFixed(0)} µg`;
  document.getElementById('co2').textContent          = `${state.co2.toFixed(0)} ppm`;

  // Environment section
  document.getElementById('ambientTemp').textContent  = `${state.ambientTemp.toFixed(1)}°C`;
  document.getElementById('humidity').textContent     = `${state.humidity.toFixed(0)}%`;
  document.getElementById('windSpeed').textContent    = `${state.windSpeed.toFixed(1)} km/h`;

  // Sensor cards
  document.getElementById('sensorTemp').textContent   = state.ambientTemp.toFixed(1);
  document.getElementById('sensorHum').textContent    = state.humidity.toFixed(0);
  document.getElementById('sensorPM').textContent     = state.pm25.toFixed(0);
  document.getElementById('sensorCO2').textContent    = state.co2.toFixed(0);
  document.getElementById('sensorSolar').textContent  = state.irradiance.toFixed(0);
  document.getElementById('sensorWind').textContent   = state.windSpeed.toFixed(1);
  document.getElementById('evActive').textContent     = state.evActive;
  document.getElementById('totalPower').textContent   = state.solarOutput.toFixed(1);

  // Update sparklines
  if (state.sparklines.temp) {
    const updates = {
      temp:  state.ambientTemp,
      hum:   state.humidity,
      pm:    state.pm25,
      co2:   state.co2,
      solar: state.irradiance,
      wind:  state.windSpeed
    };
    Object.entries(updates).forEach(([key, val]) => {
      const spark = state.sparklines[key];
      if (!spark) return;
      const data = spark.data.datasets[0].data;
      data.push(val);
      if (data.length > 30) data.shift();
      spark.update('none');
    });
  }

  // Update sensor feed rolling chart
  if (state.charts.sensorFeed) {
    const datasets = state.charts.sensorFeed.data.datasets;
    const pushAndShift = (ds, val) => { ds.data.push(val); if (ds.data.length > 60) ds.data.shift(); };
    pushAndShift(datasets[0], state.ambientTemp);
    pushAndShift(datasets[1], state.humidity);
    pushAndShift(datasets[2], state.aqi / 10);
    pushAndShift(datasets[3], state.windSpeed);
    state.charts.sensorFeed.update('none');
  }
}

setInterval(simulateSensorData, 2000);

// ============================================================
// COOLING KPI ANIMATION
// ============================================================
function animateCooling() {
  const delta = -(state.ambientTemp - (state.ambientTemp - randomBetween(6,10))).toFixed(1);
  document.getElementById('coolingVal').textContent = `${delta.toFixed(0)}°C`;
}
setInterval(animateCooling, 5000);

// ============================================================
// INIT ON LOAD
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  initOverviewCharts();

  // Animate KPI numbers on load
  setTimeout(() => {
    document.querySelectorAll('.kpi-card').forEach((card, i) => {
      card.style.opacity = '0';
      card.style.transform = 'translateY(20px)';
      setTimeout(() => {
        card.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
        card.style.opacity = '1';
        card.style.transform = 'translateY(0)';
      }, i * 100);
    });
  }, 100);
});
