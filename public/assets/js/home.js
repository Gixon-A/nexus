/**
 * =========================================================
 * home.js
 * =========================================================
 * ¿Qué hace este archivo?
 * - Abre/cierra sidebar en móvil
 * - Colapsa/expande sidebar en escritorio
 * - Abre/cierra submenús
 * - Inicializa los gráficos Chart.js
 * - Pinta bandas de fondo por rango
 * - Muestra porcentajes encima de los puntos
 * - Formatea fechas en español
 * - Aplica filtro automático
 * - Re-renderiza al cambiar tema
 * - Permite imprimir la tarjeta del gráfico
 */

(() => {
  /**
   * ---------------------------------------------------------
   * Referencias base del layout
   * ---------------------------------------------------------
   */
  const sidebar = document.getElementById('sidebar');
  const menuToggle = document.getElementById('menuToggle');
  const backdrop = document.getElementById('sidebarBackdrop');
  const appShell = document.getElementById('appShell');
  const filterForm = document.getElementById('metricsFilterForm');
  const filterAutoNote = document.getElementById('filterAutoNote');

  /**
   * Registro global de gráficos.
   * Guardamos cada instancia para destruirla y recrearla
   * cuando cambie el tema o el tamaño.
   */
  const chartsRegistry = {};

  /**
   * Timer para el filtro automático.
   * Evita enviar el formulario muchas veces seguidas.
   */
  let filterTimer = null;

  /**
   * =========================================================
   * SIDEBAR
   * =========================================================
   */

  /**
   * Detecta si estamos en vista móvil.
   */
  function isMobile() {
    return window.innerWidth <= 860;
  }

  /**
   * Abre/cierra el sidebar:
   * - En móvil abre overlay.
   * - En escritorio colapsa el ancho.
   */
  function toggleSidebar() {
    if (!sidebar || !appShell) return;

    if (isMobile()) {
      const willOpen = !sidebar.classList.contains('sidebar--open');

      sidebar.classList.toggle('sidebar--open', willOpen);

      if (backdrop) {
        backdrop.classList.toggle('sidebar-backdrop--show', willOpen);
      }
    } else {
      const willCollapse = !sidebar.classList.contains('sidebar--collapsed');

      sidebar.classList.toggle('sidebar--collapsed', willCollapse);
      appShell.classList.toggle('app-shell--collapsed', willCollapse);
    }
  }

  /**
   * Cierra el sidebar móvil.
   */
  function closeMobileSidebar() {
    if (!sidebar || !isMobile()) return;

    sidebar.classList.remove('sidebar--open');

    if (backdrop) {
      backdrop.classList.remove('sidebar-backdrop--show');
    }
  }

  if (menuToggle) {
    menuToggle.addEventListener('click', toggleSidebar);
  }

  if (backdrop) {
    backdrop.addEventListener('click', closeMobileSidebar);
  }

  /**
   * Abrir/cerrar submenús del sidebar.
   */
  document.querySelectorAll('.sidebar__toggle').forEach((button) => {
    button.addEventListener('click', () => {
      const item = button.closest('.has-sub');
      if (!item) return;
      item.classList.toggle('is-open');
    });
  });

  /**
   * Si salimos de móvil, cerramos overlay.
   */
  window.addEventListener('resize', () => {
    if (!isMobile()) {
      if (sidebar) {
        sidebar.classList.remove('sidebar--open');
      }

      if (backdrop) {
        backdrop.classList.remove('sidebar-backdrop--show');
      }
    }
  });

  /**
   * =========================================================
   * HELPERS VISUALES Y DE TEMA
   * =========================================================
   */

  /**
   * Lee una variable CSS.
   */
  function getCssVar(name) {
    return getComputedStyle(document.documentElement)
      .getPropertyValue(name)
      .trim();
  }

  /**
   * =========================================================
   * BANDAS DE SATISFACCIÓN
   * =========================================================
   * Migrado desde tu lógica PHP.
   */

  /**
   * Devuelve la banda textual según el porcentaje.
   */
  function getBandLabel(percent) {
    const p = Number(percent || 0);

    if (p <= 20) return 'INEXISTENCIA';
    if (p <= 39) return 'PELIGRO';
    if (p <= 69) return 'EMERGENCIA';
    if (p <= 89) return 'NORMAL';
    return 'AFLUENCIA';
  }

  /**
   * Devuelve color fuerte según el porcentaje.
   * Se usa para etiquetas de los puntos.
   */
  function getBandColor(percent) {
    const p = Number(percent || 0);

    if (p <= 20) return 'rgba(225, 6, 0, 0.95)';
    if (p <= 39) return 'rgba(160, 0, 0, 0.95)';
    if (p <= 69) return 'rgba(213, 207, 93, 0.95)';
    if (p <= 89) return 'rgba(4, 157, 191, 0.95)';
    return 'rgba(2, 48, 89, 0.95)';
  }

  /**
   * Devuelve color suave de fondo según rango.
   */
  function getBandFillColor(from, to) {
    if (from === 0 && to === 20) return 'rgba(225, 6, 0, 0.10)';
    if (from === 21 && to === 39) return 'rgba(160, 0, 0, 0.10)';
    if (from === 40 && to === 69) return 'rgba(213, 207, 93, 0.16)';
    if (from === 70 && to === 89) return 'rgba(4, 157, 191, 0.12)';
    return 'rgba(2, 48, 89, 0.12)';
  }

  /**
   * =========================================================
   * FECHAS EN ESPAÑOL
   * =========================================================
   */

  /**
   * Convierte una fecha string a objeto Date seguro.
   * Acepta formatos tipo:
   * - YYYY-MM-DD
   * - ISO completo
   */
  function parseSafeDate(value) {
    const raw = String(value || '').trim();

    if (!raw) {
      return null;
    }

    /**
     * Caso estándar YYYY-MM-DD
     */
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const date = new Date(`${raw}T00:00:00`);
      return Number.isNaN(date.getTime()) ? null : date;
    }

    /**
     * Caso general parseable por JS
     */
    const fallback = new Date(raw);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }

  /**
   * Devuelve dd/mm/yyyy.
   */
  function formatDateDDMMYYYY(value) {
    const date = parseSafeDate(value);
    if (!date) {
      return String(value || '');
    }

    return new Intl.DateTimeFormat('es-EC', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  }

  /**
   * Devuelve día abreviado en español, pero normalizado a:
   * lun, mar, mier, jue, vie, sab, dom
   */
  function formatWeekdayShortEs(value) {
    const date = parseSafeDate(value);
    if (!date) {
      return '';
    }

    const weekday = date.getDay();

    /**
     * 0 domingo, 1 lunes...
     */
    const map = ['dom', 'lun', 'mar', 'mier', 'jue', 'vie', 'sab'];
    return map[weekday] || '';
  }

  /**
   * Tooltip completo:
   * mier 24/04/2026
   */
  function formatTooltipDateEs(value) {
    const day = formatWeekdayShortEs(value);
    const date = formatDateDDMMYYYY(value);

    if (!day) {
      return date;
    }

    return `${day} ${date}`;
  }

  /**
   * =========================================================
   * HELPERS CANVAS
   * =========================================================
   */

  /**
   * Dibuja un rectángulo redondeado.
   * Se usa para las etiquetas encima de los puntos.
   */
  function drawRoundedRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + width, y, x + width, y + height, r);
    ctx.arcTo(x + width, y + height, x, y + height, r);
    ctx.arcTo(x, y + height, x, y, r);
    ctx.arcTo(x, y, x + width, y, r);
    ctx.closePath();
  }

  /**
   * =========================================================
   * PLUGIN: BANDAS DE FONDO + ETIQUETAS
   * =========================================================
   */
  const backgroundBandsPlugin = {
    id: 'backgroundBandsPlugin',
    beforeDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea || !scales?.y) return;

      const y = scales.y;

      const bands = [
        { from: 0, to: 20, label: 'INEXISTENCIA' },
        { from: 21, to: 39, label: 'PELIGRO' },
        { from: 40, to: 69, label: 'EMERGENCIA' },
        { from: 70, to: 89, label: 'NORMAL' },
        { from: 90, to: 100, label: 'AFLUENCIA' },
      ];

      ctx.save();

      bands.forEach((band) => {
        const yTop = y.getPixelForValue(band.to);
        const yBottom = y.getPixelForValue(band.from);

        /**
         * Fondo de la banda.
         */
        ctx.fillStyle = getBandFillColor(band.from, band.to);
        ctx.fillRect(
          chartArea.left,
          yTop,
          chartArea.right - chartArea.left,
          yBottom - yTop,
        );

        /**
         * Texto suave dentro del fondo.
         */
        ctx.save();
        ctx.fillStyle = 'rgba(120, 134, 156, 0.55)';
        ctx.font = '700 11px Segoe UI';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          band.label,
          chartArea.left + 12,
          (yTop + yBottom) / 2,
        );
        ctx.restore();
      });

      ctx.restore();
    },
  };

  /**
   * =========================================================
   * PLUGIN: VALORES ENCIMA DE LOS PUNTOS
   * =========================================================
   */
  const pointValueLabelsPlugin = {
    id: 'pointValueLabelsPlugin',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const dataset = chart.data.datasets?.[0];
      const meta = chart.getDatasetMeta(0);

      if (!dataset || !meta || meta.hidden) return;

      ctx.save();

      meta.data.forEach((point, index) => {
        const rawValue = Array.isArray(dataset.data)
          ? Number(dataset.data[index] || 0)
          : 0;

        const label = `${rawValue}%`;
        const bgColor = getBandColor(rawValue);

        ctx.font = '700 11px Segoe UI';
        const textWidth = ctx.measureText(label).width;
        const paddingX = 8;
        const boxWidth = textWidth + paddingX * 2;
        const boxHeight = 22;

        const x = point.x - boxWidth / 2;
        const y = point.y - 34;

        /**
         * Caja con sombra.
         */
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 3;

        drawRoundedRect(ctx, x, y, boxWidth, boxHeight, 10);
        ctx.fillStyle = bgColor;
        ctx.fill();

        ctx.restore();

        /**
         * Texto del valor.
         */
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, point.x, y + boxHeight / 2 + 0.5);
      });

      ctx.restore();
    },
  };

  /**
   * =========================================================
   * PLUGIN: GLOW DE LA LÍNEA
   * =========================================================
   * Hace la línea más tecnológica y premium.
   */
  const lineGlowPlugin = {
    id: 'lineGlowPlugin',
    beforeDatasetDraw(chart, args) {
      const { ctx } = chart;

      if (args.index !== 0) return;

      ctx.save();
      ctx.shadowColor = 'rgba(74, 194, 255, 0.35)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    },
    afterDatasetDraw(chart, args) {
      const { ctx } = chart;

      if (args.index !== 0) return;

      ctx.restore();
    },
  };

  /**
   * =========================================================
   * PLUGIN: WATERMARK NEXUS
   * =========================================================
   */
  const watermarkPlugin = {
    id: 'watermarkPlugin',
    afterDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea) return;

      ctx.save();
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#7f8ea3';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 24px Segoe UI';
      ctx.fillText(
        'NEXUS',
        (chartArea.left + chartArea.right) / 2,
        (chartArea.top + chartArea.bottom) / 2,
      );
      ctx.restore();
    },
  };

  /**
   * Registrar plugins una sola vez.
   */
  if (window.Chart && !window.__nexusChartsPluginsRegistered) {
    window.Chart.register(
      backgroundBandsPlugin,
      pointValueLabelsPlugin,
      lineGlowPlugin,
      watermarkPlugin,
    );
    window.__nexusChartsPluginsRegistered = true;
  }

  /**
   * =========================================================
   * CREAR UN GRÁFICO
   * =========================================================
   */
  function renderMetricChart(canvasId, rawLabels, values) {
    if (!window.Chart) {
      console.warn('Chart.js no está cargado.');
      return;
    }

    const canvas = document.getElementById(canvasId);
    if (!canvas) {
      console.warn(`No existe el canvas con id: ${canvasId}`);
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const themePrimary = getCssVar('--primary') || '#4ac2ff';
    const themePrimaryStrong = getCssVar('--primary-strong') || '#83d7ff';
    const textMuted = getCssVar('--text-muted') || '#94a3b8';
    const borderSoft = getCssVar('--border-soft') || 'rgba(148,163,184,.18)';

    /**
     * Labels visibles solo con dd/mm/yyyy
     */
    const labels = rawLabels.map((value) => formatDateDDMMYYYY(value));

    /**
     * Gradiente del área.
     */
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height || 390);
    gradient.addColorStop(0, 'rgba(74, 194, 255, 0.30)');
    gradient.addColorStop(0.5, 'rgba(74, 194, 255, 0.10)');
    gradient.addColorStop(1, 'rgba(74, 194, 255, 0.02)');

    if (chartsRegistry[canvasId]) {
      chartsRegistry[canvasId].destroy();
      delete chartsRegistry[canvasId];
    }

    chartsRegistry[canvasId] = new window.Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Satisfacción semanal',
            data: values,
            borderColor: themePrimaryStrong,
            backgroundColor: gradient,
            borderWidth: 3,
            fill: true,
            tension: 0.42,
            pointRadius: 5,
            pointHoverRadius: 7,
            pointBackgroundColor: values.map((value) => getBandColor(value)),
            pointBorderColor: '#ffffff',
            pointBorderWidth: 1.5,
            pointHoverBorderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 1300,
          easing: 'easeOutQuart',
        },
        interaction: {
          mode: 'nearest',
          intersect: false,
        },
        layout: {
          padding: {
            top: 22,
            right: 10,
            bottom: 6,
            left: 6,
          },
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            titleColor: '#ffffff',
            bodyColor: '#ffffff',
            borderColor: 'rgba(255,255,255,0.10)',
            borderWidth: 1,
            padding: 12,
            displayColors: true,
            callbacks: {
              title(items) {
                const first = items?.[0];
                if (!first) return '';

                const rawIndex = first.dataIndex;
                const rawValue = rawLabels[rawIndex];

                return formatTooltipDateEs(rawValue);
              },
              label(context) {
                const value = Number(context.parsed.y || 0);
                return ` ${value}% · ${getBandLabel(value)}`;
              },
            },
          },
        },
        scales: {
          x: {
            ticks: {
              color: textMuted,
              maxRotation: 0,
              autoSkip: true,
            },
            grid: {
              color: borderSoft,
              borderDash: [4, 4],
            },
          },
          y: {
            beginAtZero: true,
            min: 0,
            max: 100,
            ticks: {
              color: textMuted,
              stepSize: 10,
              callback(value) {
                return `${value}%`;
              },
            },
            grid: {
              color: borderSoft,
              borderDash: [4, 4],
            },
          },
        },
      },
    });
  }

  /**
   * =========================================================
   * INICIALIZAR TODOS LOS GRÁFICOS
   * =========================================================
   */
  function initAllCharts() {
    const cards = document.querySelectorAll('.metric-card');

    cards.forEach((card) => {
      const chartId = card.getAttribute('data-chart-id');
      const jsonId = card.getAttribute('data-json-id');

      if (!chartId || !jsonId) return;

      const jsonScript = document.getElementById(jsonId);
      if (!jsonScript) {
        console.warn(`No existe el JSON embebido: ${jsonId}`);
        return;
      }

      let parsed = { labels: [], values: [] };

      try {
        parsed = JSON.parse(
          jsonScript.textContent || '{"labels":[],"values":[]}',
        );
      } catch (error) {
        console.error('JSON inválido para gráfico:', jsonId, error);
        parsed = { labels: [], values: [] };
      }

      const labels = Array.isArray(parsed.labels) ? parsed.labels : [];
      const values = Array.isArray(parsed.values) ? parsed.values : [];

      renderMetricChart(chartId, labels, values);
    });
  }

  /**
   * =========================================================
   * RE-RENDER AL CAMBIAR TEMA
   * =========================================================
   */
  const observer = new MutationObserver((mutations) => {
    const changedTheme = mutations.some(
      (mutation) =>
        mutation.type === 'attributes' &&
        mutation.attributeName === 'data-theme',
    );

    if (changedTheme) {
      window.setTimeout(initAllCharts, 80);
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  /**
   * =========================================================
   * IMPRESIÓN DE TARJETA
   * =========================================================
   */
  function openPrintWindow(button) {
    const chartId = button.dataset.canvas;
    const chart = chartId ? chartsRegistry[chartId] : null;
    if (!chart) return;

    const title = button.dataset.title || 'Indicador';
    const band = button.dataset.band || '';
    const avg = button.dataset.avg || '0.0';
    const best = button.dataset.best || '0.0';
    const worst = button.dataset.worst || '0.0';
    const weeks = button.dataset.weeks || '0';

    const imageUrl = chart.toBase64Image('image/png', 1);

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8" />
        <title>Imprimir indicador</title>
        <style>
          body{
            margin:0;
            padding:18px;
            font-family:Segoe UI, Arial, sans-serif;
            color:#0b0b0b;
            background:#ffffff;
          }
          .paper{
            display:flex;
            flex-direction:column;
            gap:14px;
          }
          .head{
            display:flex;
            align-items:flex-start;
            justify-content:space-between;
            gap:12px;
            border-bottom:2px solid #00D4FF;
            padding-bottom:10px;
          }
          .title{
            margin:0 0 6px;
            font-size:22px;
            font-weight:900;
          }
          .meta{
            display:flex;
            flex-wrap:wrap;
            gap:8px;
          }
          .pill{
            display:inline-flex;
            align-items:center;
            padding:6px 10px;
            border-radius:999px;
            border:1px solid rgba(0,0,0,.12);
            background:rgba(0,0,0,.04);
            font-weight:800;
            font-size:12px;
          }
          .kpis{
            display:grid;
            grid-template-columns:repeat(4, minmax(0,1fr));
            gap:12px;
          }
          .kpi{
            border:1px solid rgba(0,0,0,.12);
            border-radius:14px;
            padding:12px;
          }
          .kpi small{
            display:block;
            color:rgba(0,0,0,.65);
            margin-bottom:6px;
          }
          .kpi b{
            font-size:18px;
          }
          .chart{
            border:1px solid rgba(0,0,0,.12);
            border-radius:16px;
            padding:12px;
          }
          .chart img{
            width:100%;
            height:auto;
            display:block;
          }
        </style>
      </head>
      <body>
        <div class="paper">
          <div class="head">
            <div>
              <h1 class="title">${title}</h1>
              <div class="meta">
                <span class="pill">NEXUS</span>
                <span class="pill">${band}</span>
              </div>
            </div>
          </div>

          <div class="kpis">
            <div class="kpi">
              <small>Promedio</small>
              <b>${avg}%</b>
            </div>
            <div class="kpi">
              <small>Mejor semana</small>
              <b>${best}%</b>
            </div>
            <div class="kpi">
              <small>Peor semana</small>
              <b>${worst}%</b>
            </div>
            <div class="kpi">
              <small>Semanas</small>
              <b>${weeks}</b>
            </div>
          </div>

          <div class="chart">
            <img src="${imageUrl}" alt="Gráfico de indicador" />
          </div>
        </div>

        <script>
          window.onload = function () {
            window.print();
            window.onafterprint = function () {
              window.close();
            };
          };
        <\/script>
      </body>
      </html>
    `;

    const printWindow = window.open('', '_blank', 'width=1200,height=900');
    if (!printWindow) return;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  }

  document.addEventListener('click', (event) => {
    const button = event.target.closest('.js-print-card');
    if (!button) return;

    event.preventDefault();
    openPrintWindow(button);
  });

  /**
   * =========================================================
   * FILTRO AUTOMÁTICO
   * =========================================================
   */
  function autoSubmitFilters() {
    if (!filterForm) return;

    const fromInput = filterForm.querySelector('input[name="from"]');
    const toInput = filterForm.querySelector('input[name="to"]');

    const fromValue = fromInput ? String(fromInput.value || '').trim() : '';
    const toValue = toInput ? String(toInput.value || '').trim() : '';

    /**
     * No enviar si falta una fecha.
     */
    if (fromValue === '' || toValue === '') {
      return;
    }

    if (filterAutoNote) {
      filterAutoNote.textContent = 'Filtrando automáticamente...';
    }

    filterForm.classList.add('filter-form--loading');

    if (typeof filterForm.requestSubmit === 'function') {
      filterForm.requestSubmit();
    } else {
      filterForm.submit();
    }
  }

  if (filterForm) {
    const autoInputs = filterForm.querySelectorAll('[data-auto-submit="1"]');

    autoInputs.forEach((element) => {
      element.addEventListener('change', () => {
        window.clearTimeout(filterTimer);
        filterTimer = window.setTimeout(autoSubmitFilters, 180);
      });
    });
  }

  /**
   * =========================================================
   * INICIO
   * =========================================================
   */
  function start() {
    if (window.Chart) {
      initAllCharts();
      return;
    }

    let retries = 0;
    const timer = setInterval(() => {
      retries += 1;

      if (window.Chart) {
        clearInterval(timer);
        initAllCharts();
      }

      if (retries > 50) {
        clearInterval(timer);
        console.warn('Chart.js no se cargó después de varios intentos.');
      }
    }, 100);
  }

  start();
})();