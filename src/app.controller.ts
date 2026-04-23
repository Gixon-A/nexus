import { Controller, Get } from '@nestjs/common';

/**
 * =========================================================
 * AppController
 * =========================================================
 * Este controlador se deja solo como prueba.
 *
 * IMPORTANTE:
 * - NO debe usar @Get('/')
 * - La ruta raíz "/" ahora pertenece al SplashController
 */
@Controller('system')
export class AppController {
  /**
   * Ruta de prueba:
   * GET /system/ping
   */
  @Get('ping')
  ping() {
    return {
      ok: true,
      message: 'Sistema NEXUS activo',
    };
  }
}