/**
 * =========================================================
 * login.js
 * =========================================================
 * Qué hace:
 * - Permite solo números en cédula
 * - Cambia el texto del botón al enviar
 * - Evita doble submit
 * - Permite mostrar/ocultar contraseña
 */

(() => {
  const cedulaInput = document.getElementById('cedula');
  const passwordInput = document.getElementById('password');
  const togglePassword = document.getElementById('togglePassword');
  const form = document.getElementById('loginForm');
  const button = document.getElementById('loginButton');

  /**
   * Solo números en cédula
   */
  if (cedulaInput) {
    cedulaInput.addEventListener('input', () => {
      cedulaInput.value = String(cedulaInput.value)
        .replace(/\D+/g, '')
        .slice(0, 10);
    });
  }

  /**
   * Mostrar / ocultar contraseña
   */
  if (togglePassword && passwordInput) {
    togglePassword.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      togglePassword.textContent = isPassword ? '🙈' : '👁️';
    });
  }

  /**
   * Evitar doble submit
   */
  if (form && button) {
    form.addEventListener('submit', () => {
      button.disabled = true;
      button.textContent = 'Ingresando...';
    });
  }
})();