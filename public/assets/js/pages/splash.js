/**
 * =========================================================
 * splash.js
 * =========================================================
 * Esta versión:
 * - anima barra 0 a 100
 * - actualiza mensajes
 * - activa preview sutil de cambio dark/light
 * - muestra mensaje final
 * - redirige al login
 */

(function () {
  const body = document.body;
  const splashCard = document.querySelector('.splash-card');

  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const progressBar = document.getElementById('progressBar');

  const statusMessage = document.getElementById('statusMessage');
  const statusHint = document.getElementById('statusHint');
  const statusCode = document.getElementById('statusCode');

  const consoleLine1 = document.getElementById('consoleLine1');
  const consoleLine2 = document.getElementById('consoleLine2');
  const consoleLine3 = document.getElementById('consoleLine3');

  const finalMessageOverlay = document.getElementById('finalMessageOverlay');
  const finalMessageTitle = document.getElementById('finalMessageTitle');
  const finalMessageText = document.getElementById('finalMessageText');
  const finalMessageRedirect = document.getElementById('finalMessageRedirect');

  const loginUrl =
    window.NEXUS_SPLASH && window.NEXUS_SPLASH.loginUrl
      ? window.NEXUS_SPLASH.loginUrl
      : '/login';

  const stages = [
    {
      until: 12,
      code: 'SECURE_INIT_00',
      message: 'Inicializando núcleo visual NEXUS...',
      hint: 'Preparando motor gráfico del acceso seguro.',
      console: [
        'Cargando módulos base del entorno...',
        'Activando capa visual de seguridad...',
        'Sincronizando latencia de arranque...'
      ]
    },
    {
      until: 28,
      code: 'SCAN_ENV_14',
      message: 'Escaneando integridad del entorno...',
      hint: 'Verificando configuración local y consistencia del sistema.',
      console: [
        'Escaneo profundo del entorno en proceso...',
        'Verificando integridad de recursos esenciales...',
        'Canal de acceso protegido en preparación...'
      ]
    },
    {
      until: 46,
      code: 'AUTH_GATE_29',
      message: 'Creando acceso seguro...',
      hint: 'Levantando compuerta de autenticación y control de sesión.',
      console: [
        'Construyendo compuerta segura de autenticación...',
        'Inicializando validación del usuario...',
        'Canal de login listo para cifrado...'
      ]
    },
    {
      until: 64,
      code: 'CIPHER_NODE_52',
      message: 'Aplicando cifrado de sesión...',
      hint: 'Protegiendo el intercambio interno antes del ingreso.',
      console: [
        'Capa de cifrado alineada al sistema...',
        'Generando contexto seguro de autenticación...',
        'Firmas internas de acceso en proceso...'
      ]
    },
    {
      until: 82,
      code: 'ACCESS_LINK_73',
      message: 'Enlazando panel de autenticación...',
      hint: 'Conectando el splash con el login principal.',
      console: [
        'Enlace con el login principal establecido...',
        'Preparando experiencia de ingreso del usuario...',
        'Interfaz del acceso casi disponible...'
      ]
    },
    {
      until: 100,
      code: 'READY_LOGIN_99',
      message: 'Acceso seguro completado.',
      hint: 'Todo está listo. Preparando bienvenida del sistema.',
      console: [
        'Compuerta segura habilitada con éxito.',
        'Acceso autorizado al núcleo visual.',
        'Preparando transición al login...'
      ]
    }
  ];

  let progress = 0;
  let lastStageIndex = -1;
  let completed = false;
  let themePreviewOn = false;
  let themeTimer = null;

  /**
   * =========================================================
   * applyStage
   * =========================================================
   * Actualiza los textos según el porcentaje actual.
   */
  function applyStage(currentProgress) {
    const stageIndex = stages.findIndex((stage) => currentProgress <= stage.until);

    if (stageIndex === -1 || stageIndex === lastStageIndex) {
      return;
    }

    const stage = stages[stageIndex];
    lastStageIndex = stageIndex;

    statusCode.textContent = stage.code;
    statusMessage.textContent = stage.message;
    statusHint.textContent = stage.hint;
    consoleLine1.textContent = stage.console[0];
    consoleLine2.textContent = stage.console[1];
    consoleLine3.textContent = stage.console[2];
  }

  /**
   * =========================================================
   * renderProgress
   * =========================================================
   * Actualiza barra y porcentaje visible.
   */
  function renderProgress(currentProgress) {
    const value = Math.max(0, Math.min(100, currentProgress));

    progressFill.style.width = `${value}%`;
    progressText.textContent = `${value}%`;
    progressBar.setAttribute('aria-valuenow', String(value));

    applyStage(value);
  }

  /**
   * Velocidad de avance.
   */
  function getStepDelay(currentProgress) {
    if (currentProgress < 18) return 48;
    if (currentProgress < 42) return 60;
    if (currentProgress < 70) return 50;
    if (currentProgress < 90) return 35;
    return 24;
  }

  /**
   * Tamaño del avance.
   */
  function getStepSize(currentProgress) {
    if (currentProgress < 10) return 1;
    if (currentProgress < 30) return Math.random() > 0.68 ? 2 : 1;
    if (currentProgress < 60) return Math.random() > 0.75 ? 2 : 1;
    if (currentProgress < 88) return Math.random() > 0.55 ? 2 : 1;
    return 1;
  }

  /**
   * Preview sutil del cambio de tema.
   */
  function startThemePreview() {
    themeTimer = setInterval(() => {
      themePreviewOn = !themePreviewOn;

      if (themePreviewOn) {
        body.classList.add('theme-preview-light');
      } else {
        body.classList.remove('theme-preview-light');
      }
    }, 1600);
  }

  function stopThemePreview() {
    if (themeTimer) {
      clearInterval(themeTimer);
      themeTimer = null;
    }

    body.classList.remove('theme-preview-light');
  }

  /**
   * Muestra el mensaje final antes del login.
   */
  function showFinalMessage() {
    if (completed) return;
    completed = true;

    stopThemePreview();
    splashCard.classList.add('fade-out');

    setTimeout(() => {
      finalMessageTitle.textContent = 'Bienvenido a NEXUS';
      finalMessageText.textContent =
        'Tu acceso seguro ha sido preparado exitosamente. El sistema está listo para recibirte.';
      finalMessageRedirect.textContent =
        'Redirigiendo al panel de acceso...';

      finalMessageOverlay.classList.add('show');
      finalMessageOverlay.setAttribute('aria-hidden', 'false');

      setTimeout(() => {
        window.location.href = loginUrl;
      }, 2600);
    }, 500);
  }

  /**
   * Ejecuta la carga.
   */
  function tick() {
    if (progress >= 100) {
      showFinalMessage();
      return;
    }

    progress += getStepSize(progress);

    if (progress > 100) {
      progress = 100;
    }

    renderProgress(progress);
    setTimeout(tick, getStepDelay(progress));
  }

  renderProgress(0);
  startThemePreview();
  setTimeout(tick, 700);
})();