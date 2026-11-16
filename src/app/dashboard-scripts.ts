// @ts-nocheck
// Skrip grafik dashboard v1-v3.
// Isinya diambil apa adanya dari bagian <script> di index.html, index2.html, dan index3.html
// bawaan AdminLTE, lalu dibungkus supaya bisa dijalankan dari komponen Angular.

const CHARTJS = 'https://cdn.jsdelivr.net/npm/chart.js@4.5.1/dist/chart.umd.min.js';
const SORTABLE = 'https://cdn.jsdelivr.net/npm/sortablejs@1.15.7/Sortable.min.js';
const JSVECTORMAP = 'https://cdn.jsdelivr.net/npm/jsvectormap@1.7.0/dist/jsvectormap.min.js';
const WORLDMAP = 'https://cdn.jsdelivr.net/npm/jsvectormap@1.7.0/dist/maps/world.js';
const JSVECTORMAP_CSS = 'https://cdn.jsdelivr.net/npm/jsvectormap@1.7.0/dist/jsvectormap.min.css';

const scriptCache = {};

function loadScript(src) {
  if (!scriptCache[src]) {
    scriptCache[src] = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = () => resolve();
      el.onerror = () => reject(new Error('Gagal memuat ' + src));
      document.head.appendChild(el);
    });
  }
  return scriptCache[src];
}

function loadStyle(href) {
  if (document.querySelector('link[href="' + href + '"]')) return;
  const el = document.createElement('link');
  el.rel = 'stylesheet';
  el.href = href;
  document.head.appendChild(el);
}

async function prepareChart() {
  if (!globalThis.Chart) {
    await loadScript(CHARTJS);
  }
  if (!globalThis.lteChartTheme) {
    // Tema grafik AdminLTE
    runThemePreset();
  }
}

function runThemePreset() {
        // Styles every Chart.js chart on the page from AdminLTE's CSS variables —
        // font, text, gridlines, tooltip and legend — and keeps them in step with the
        // colour mode (ColorMode, the OS in auto mode, or your own code) and with
        // `dir="rtl"`. Canvas can't read CSS, so the values are resolved here and
        // re-applied to every chart whenever <html data-bs-theme> or dir changes.
        (() => {
          'use strict';
          const { Chart } = globalThis;
          if (!Chart) {
            return;
          }

          const root = document.documentElement;
          const cssVar = (name, fallback = '') =>
            getComputedStyle(root).getPropertyValue(name).trim() || fallback;

          // "#0d6efd" (or "#06f") + 0.3 -> "rgba(13, 110, 253, 0.3)"; anything else is returned as is.
          const alpha = (color, opacity) => {
            let hex = String(color).trim().replace(/^#/, '');
            if (!/^[\da-f]{3}([\da-f]{3})?$/i.test(hex)) {
              return color;
            }

            if (hex.length === 3) {
              hex = [...hex].map((c) => c + c).join('');
            }

            const [r, g, b] = [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
            return `rgba(${r}, ${g}, ${b}, ${opacity})`;
          };

          // Scriptable backgroundColor for area charts: the line colour fading to transparent.
          const areaFill =
            (color, from = 0.35, to = 0) =>
            (context) => {
              const { ctx, chartArea } = context.chart;
              if (!chartArea) {
                return alpha(color, from);
              }

              const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
              gradient.addColorStop(0, alpha(color, from));
              gradient.addColorStop(1, alpha(color, to));
              return gradient;
            };

          // The theme colours currently in Chart.defaults.
          let applied = [];

          const apply = () => {
            const text = cssVar('--bs-secondary-color', '#6c757d');
            const body = cssVar('--bs-body-color', '#212529');
            const surface = cssVar('--bs-body-bg', '#fff');
            const grid = `rgba(${cssVar('--bs-emphasis-color-rgb', '0, 0, 0')}, 0.08)`;
            const rtl = root.getAttribute('dir') === 'rtl';
            const d = Chart.defaults;
            applied = [text, grid];

            d.font.family = cssVar('--bs-body-font-family', d.font.family);
            d.font.size = 12;
            d.color = text;
            d.borderColor = grid;
            d.maintainAspectRatio = false;

            d.scale.grid.color = grid;
            d.scale.border.color = grid;
            d.scale.ticks.padding = 8;
            // Value axes float, category axes keep only their baseline.
            d.set('scales.linear', { border: { display: false } });
            d.set('scales.category', { grid: { display: false } });

            d.elements.line.borderWidth = 2;
            d.elements.point.radius = 0;
            d.elements.point.hoverRadius = 5;
            d.elements.point.hitRadius = 8;
            d.elements.point.hoverBorderWidth = 2;
            d.elements.point.borderColor = surface;
            d.elements.bar.borderRadius = 4;
            d.elements.arc.borderColor = surface;
            d.elements.arc.borderWidth = 2;

            const { legend, tooltip } = d.plugins;
            legend.position = 'bottom';
            legend.rtl = rtl;
            Object.assign(legend.labels, {
              color: body,
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              boxHeight: 8,
              padding: 16,
            });

            Object.assign(tooltip, {
              rtl,
              backgroundColor: surface,
              borderColor: cssVar('--bs-border-color', '#dee2e6'),
              borderWidth: 1,
              titleColor: cssVar('--bs-emphasis-color', '#000'),
              bodyColor: body,
              titleFont: { weight: '600' },
              padding: 10,
              cornerRadius: 6,
              caretSize: 5,
              boxPadding: 4,
              usePointStyle: true,
            });

            // Line and bar charts share one tooltip per x value, like a dashboard should.
            for (const type of ['line', 'bar']) {
              Chart.overrides[type].interaction = { mode: 'index', intersect: false };
            }
          };

          // Chart.js copies the scale defaults (tick, grid, border and title colours)
          // into each chart's config when the chart is created, so new defaults alone
          // never reach an existing chart's axes. Drop the copies that still hold the
          // previous theme's colours; update() then copies the new ones in. Colours a
          // chart set for itself are left alone.
          const forgetThemeColors = (options, stale) => {
            for (const [key, value] of Object.entries(options)) {
              if (value && typeof value === 'object' && !Array.isArray(value)) {
                forgetThemeColors(value, stale);
              } else if (/color$/i.test(key) && stale.includes(value)) {
                delete options[key];
              }
            }
          };

          const refresh = () => {
            const stale = applied;
            apply();
            for (const chart of Object.values(Chart.instances)) {
              forgetThemeColors(chart.config.options.scales || {}, stale);
              chart.update('none');
            }
          };

          apply();
          new MutationObserver(refresh).observe(root, {
            attributes: true,
            attributeFilter: ['data-bs-theme', 'dir'],
          });
          // The web font may arrive after the first draw; redraw so labels use it.
          document.fonts?.addEventListener('loadingdone', refresh);

          // Helpers for the page's own chart code.
          // eslint-disable-next-line unicorn/no-global-object-property-assignment
          globalThis.lteChartTheme = { cssVar, alpha, areaFill, refresh };
        })();
}

// Dipanggil saat komponen dashboard ditutup supaya grafik lama tidak menumpuk
export function destroyCharts() {
  if (!globalThis.Chart) return;
  for (const chart of Object.values(globalThis.Chart.instances)) {
    chart.destroy();
  }
}

// ===== Dashboard v1 =====
export async function initDashboard1() {
  await prepareChart();
  await loadScript(SORTABLE);
  loadStyle(JSVECTORMAP_CSS);
  await loadScript(JSVECTORMAP);
  await loadScript(WORLDMAP);

  (() => {
          new Sortable(document.querySelector('.connectedSortable'), {
            group: 'shared',
            handle: '.card-header',
          });

          const cardHeaders = document.querySelectorAll('.connectedSortable .card-header');
          cardHeaders.forEach((cardHeader) => {
            cardHeader.style.cursor = 'move';
          });
  })();

  (() => {
          // NOTICE!! DO NOT USE ANY OF THIS JAVASCRIPT
          // IT'S ALL JUST JUNK FOR DEMO
          // ++++++++++++++++++++++++++++++++++++++++++

          const { areaFill } = globalThis.lteChartTheme;

          new Chart(document.querySelector('#revenue-chart'), {
            type: 'line',
            data: {
              labels: ["Jan '23", "Feb '23", "Mar '23", "Apr '23", "May '23", "Jun '23", "Jul '23"],
              datasets: [
                {
                  label: 'Digital Goods',
                  data: [28, 48, 40, 19, 86, 27, 90],
                  borderColor: '#0d6efd',
                  backgroundColor: areaFill('#0d6efd'),
                  pointBackgroundColor: '#0d6efd',
                  fill: true,
                  tension: 0.4,
                },
                {
                  label: 'Electronics',
                  data: [65, 59, 80, 81, 56, 55, 40],
                  borderColor: '#20c997',
                  backgroundColor: areaFill('#20c997'),
                  pointBackgroundColor: '#20c997',
                  fill: true,
                  tension: 0.4,
                },
              ],
            },
            options: {
              plugins: {
                legend: {
                  display: false,
                },
                tooltip: {
                  callbacks: {
                    title: ([item]) =>
                      `${new Date(2023, item.dataIndex).toLocaleString('en', { month: 'long' })} 2023`,
                  },
                },
              },
              scales: {
                y: {
                  beginAtZero: true,
                },
              },
            },
          });
  })();

  (() => {
          // World map by jsVectorMap
          new jsVectorMap({
            selector: '#world-map',
            map: 'world',
          });

          // Sparkline charts
          const sparkline = (selector, data) =>
            new Chart(document.querySelector(selector), {
              type: 'line',
              data: {
                labels: data.map((value, index) => index + 1),
                datasets: [
                  {
                    data,
                    borderColor: '#DCE6EC',
                    backgroundColor: 'rgba(220, 230, 236, 0.3)',
                    pointBackgroundColor: '#DCE6EC',
                    fill: true,
                  },
                ],
              },
              options: {
                layout: { padding: { top: 2 } },
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    displayColors: false,
                    callbacks: { title: () => '' },
                  },
                },
                scales: {
                  x: { display: false },
                  y: { display: false, min: 0 },
                },
              },
            });

          sparkline('#sparkline-1', [1000, 1200, 920, 927, 931, 1027, 819, 930, 1021]);
          sparkline('#sparkline-2', [515, 519, 520, 522, 652, 810, 370, 627, 319, 630, 921]);
          sparkline('#sparkline-3', [15, 19, 20, 22, 33, 27, 31, 27, 19, 30, 21]);
  })();
}

// ===== Dashboard v2 =====
export async function initDashboard2() {
  await prepareChart();

  (() => {
          // NOTICE!! DO NOT USE ANY OF THIS JAVASCRIPT
          // IT'S ALL JUST JUNK FOR DEMO
          // ++++++++++++++++++++++++++++++++++++++++++

          /* Chart.js
           * --------
           * Here we will create a few charts using Chart.js
           */

          const { cssVar, areaFill } = globalThis.lteChartTheme;

          //-----------------------
          // - MONTHLY SALES CHART -
          //-----------------------

          new Chart(document.querySelector('#sales-chart'), {
            type: 'line',
            data: {
              labels: ["Jan '23", "Feb '23", "Mar '23", "Apr '23", "May '23", "Jun '23", "Jul '23"],
              datasets: [
                {
                  label: 'Digital Goods',
                  data: [28, 48, 40, 19, 86, 27, 90],
                  borderColor: '#0d6efd',
                  backgroundColor: areaFill('#0d6efd'),
                  pointBackgroundColor: '#0d6efd',
                  fill: true,
                  tension: 0.4,
                },
                {
                  label: 'Electronics',
                  data: [65, 59, 80, 81, 56, 55, 40],
                  borderColor: '#20c997',
                  backgroundColor: areaFill('#20c997'),
                  pointBackgroundColor: '#20c997',
                  fill: true,
                  tension: 0.4,
                },
              ],
            },
            options: {
              plugins: {
                legend: {
                  display: false,
                },
                tooltip: {
                  callbacks: {
                    title: ([item]) =>
                      `${new Date(2023, item.dataIndex).toLocaleString('en', { month: 'long' })} 2023`,
                  },
                },
              },
              scales: {
                y: {
                  beginAtZero: true,
                },
              },
            },
          });

          //---------------------------
          // - END MONTHLY SALES CHART -
          //---------------------------

          function createSparklineChart(selector, data) {
            const primary = cssVar('--bs-primary', '#0d6efd');

            return new Chart(document.querySelector(selector), {
              type: 'line',
              data: {
                labels: data.map((value, index) => index + 1),
                datasets: [
                  {
                    data,
                    borderColor: primary,
                    backgroundColor: primary,
                    pointHoverRadius: 3,
                  },
                ],
              },
              options: {
                layout: {
                  padding: 3,
                },
                plugins: {
                  legend: {
                    display: false,
                  },
                  tooltip: {
                    displayColors: false,
                    padding: 6,
                    callbacks: {
                      title: () => '',
                    },
                  },
                },
                scales: {
                  x: {
                    display: false,
                  },
                  y: {
                    display: false,
                  },
                },
              },
            });
          }

          const table_sparkline_1_data = [25, 66, 41, 89, 63, 25, 44, 12, 36, 9, 54];
          const table_sparkline_2_data = [12, 56, 21, 39, 73, 45, 64, 52, 36, 59, 44];
          const table_sparkline_3_data = [15, 46, 21, 59, 33, 15, 34, 42, 56, 19, 64];
          const table_sparkline_4_data = [30, 56, 31, 69, 43, 35, 24, 32, 46, 29, 64];
          const table_sparkline_5_data = [20, 76, 51, 79, 53, 35, 54, 22, 36, 49, 64];
          const table_sparkline_6_data = [5, 36, 11, 69, 23, 15, 14, 42, 26, 19, 44];
          const table_sparkline_7_data = [12, 56, 21, 39, 73, 45, 64, 52, 36, 59, 74];

          createSparklineChart('#table-sparkline-1', table_sparkline_1_data);
          createSparklineChart('#table-sparkline-2', table_sparkline_2_data);
          createSparklineChart('#table-sparkline-3', table_sparkline_3_data);
          createSparklineChart('#table-sparkline-4', table_sparkline_4_data);
          createSparklineChart('#table-sparkline-5', table_sparkline_5_data);
          createSparklineChart('#table-sparkline-6', table_sparkline_6_data);
          createSparklineChart('#table-sparkline-7', table_sparkline_7_data);

          //-------------
          // - PIE CHART -
          //-------------

          new Chart(document.querySelector('#pie-chart'), {
            type: 'doughnut',
            data: {
              labels: ['Chrome', 'Edge', 'FireFox', 'Safari', 'Opera', 'IE'],
              datasets: [
                {
                  label: 'Users',
                  data: [700, 500, 400, 600, 300, 100],
                  backgroundColor: ['#0d6efd', '#20c997', '#ffc107', '#d63384', '#6f42c1', '#adb5bd'],
                },
              ],
            },
            options: {
              cutout: '65%',
              plugins: {
                legend: {
                  position: 'right',
                },
              },
            },
          });

          //-----------------
          // - END PIE CHART -
          //-----------------
  })();
}

// ===== Dashboard v3 =====
export async function initDashboard3() {
  await prepareChart();

  (() => {
          // NOTICE!! DO NOT USE ANY OF THIS JAVASCRIPT
          // IT'S ALL JUST JUNK FOR DEMO
          // ++++++++++++++++++++++++++++++++++++++++++

          new Chart(document.querySelector('#visitors-chart'), {
            type: 'line',
            data: {
              labels: ['22th', '23th', '24th', '25th', '26th', '27th', '28th'],
              datasets: [
                {
                  label: 'High - 2023',
                  data: [100, 120, 170, 167, 180, 177, 160],
                  borderColor: '#0d6efd',
                  backgroundColor: '#0d6efd',
                  pointRadius: 3,
                  tension: 0.4,
                },
                {
                  label: 'Low - 2023',
                  data: [60, 80, 70, 67, 80, 77, 100],
                  borderColor: '#adb5bd',
                  backgroundColor: '#adb5bd',
                  pointRadius: 3,
                  tension: 0.4,
                },
              ],
            },
            options: {
              plugins: {
                legend: {
                  display: false,
                },
              },
            },
          });

          new Chart(document.querySelector('#sales-chart'), {
            type: 'bar',
            data: {
              labels: ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
              datasets: [
                {
                  label: 'Net Profit',
                  data: [44, 55, 57, 56, 61, 58, 63, 60, 66],
                  backgroundColor: '#0d6efd',
                },
                {
                  label: 'Revenue',
                  data: [76, 85, 101, 98, 87, 105, 91, 114, 94],
                  backgroundColor: '#20c997',
                },
                {
                  label: 'Free Cash Flow',
                  data: [35, 41, 36, 26, 45, 48, 52, 53, 41],
                  backgroundColor: '#ffc107',
                },
              ],
            },
            options: {
              datasets: {
                bar: {
                  categoryPercentage: 0.55,
                  barPercentage: 0.9,
                },
              },
              plugins: {
                legend: {
                  display: false,
                },
                tooltip: {
                  callbacks: {
                    label: (context) => ` ${context.dataset.label}: $ ${context.parsed.y} thousands`,
                  },
                },
              },
            },
          });
  })();
}