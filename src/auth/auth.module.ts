import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CargoEntity } from './entities/cargo.entity';
import { UserEntity } from './entities/user.entity';
import { JwtStrategy } from './strategies/jwt.strategy';

@Module({
  imports: [
    /**
     * =========================================================
     * Entidades usadas por autenticación
     * =========================================================
     * Aquí registramos las entidades que este módulo necesita
     * para consultar usuarios y cargos desde PostgreSQL.
     */
    TypeOrmModule.forFeature([UserEntity, CargoEntity]),

    /**
     * =========================================================
     * Passport
     * =========================================================
     * Dejamos JWT como estrategia por defecto para proteger rutas.
     */
    PassportModule.register({ defaultStrategy: 'jwt' }),

    /**
     * =========================================================
     * JWT
     * =========================================================
     * Configuración dinámica leyendo variables de entorno.
     *
     * IMPORTANTE:
     * - `expiresIn` debe quedar como número válido en segundos.
     * - Si el valor del .env viene mal, usamos 28800 por defecto.
     */
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        /**
         * Leemos el valor desde .env.
         * Ejemplo correcto:
         * JWT_EXPIRES_IN=28800
         */
        const rawExpiresIn = configService.get<string>(
          'JWT_EXPIRES_IN',
          '28800',
        );

        /**
         * Convertimos a número.
         */
        const parsedExpiresIn = Number(rawExpiresIn);

        /**
         * Si no es un número válido, usamos 8 horas por defecto.
         */
        const safeExpiresIn = Number.isNaN(parsedExpiresIn)
          ? 28800
          : parsedExpiresIn;

        return {
          /**
           * Clave secreta para firmar y validar JWT.
           */
          secret: configService.get<string>(
            'JWT_SECRET',
            'change_this_secret',
          ),

          /**
           * Opciones de firmado del token.
           */
          signOptions: {
            expiresIn: safeExpiresIn,
          },
        };
      },
    }),
  ],

  /**
   * =========================================================
   * Controladores
   * =========================================================
   */
  controllers: [AuthController],

  /**
   * =========================================================
   * Providers
   * =========================================================
   * - AuthService: lógica del login
   * - JwtStrategy: validación del token en rutas protegidas
   */
  providers: [AuthService, JwtStrategy],

  /**
   * =========================================================
   * Exportaciones
   * =========================================================
   */
  exports: [AuthService],
})
export class AuthModule {}