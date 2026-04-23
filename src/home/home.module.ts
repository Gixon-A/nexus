import { Module } from '@nestjs/common';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

/**
 * =========================================================
 * HomeModule
 * =========================================================
 * Módulo del home.
 *
 * Contiene:
 * - controlador del home
 * - servicio con la lógica de indicadores
 */
@Module({
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}