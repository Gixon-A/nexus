import { Module } from '@nestjs/common';
import { SplashController } from './splash.controller';

/**
 * =========================================================
 * SplashModule
 * =========================================================
 * Módulo encargado de la pantalla inicial del sistema.
 */
@Module({
  controllers: [SplashController],
})
export class SplashModule {}