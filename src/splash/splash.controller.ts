import { Controller, Get, Render } from '@nestjs/common';

/**
 * =========================================================
 * SplashController
 * =========================================================
 * Muestra primero la pantalla de animación del sistema.
 */
@Controller()
export class SplashController {
  /**
   * =========================================================
   * GET /
   * =========================================================
   * Ruta inicial del sistema.
   * Aquí se renderiza el splash.
   */
  @Get('/')
  @Render('splash/index')
  index() {
    return {
      pageTitle: 'NEXUS | Acceso seguro',
      loginUrl: '/login',
    };
  }
}