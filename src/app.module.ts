import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { HomeModule } from './home/home.module';
import { SplashModule } from './splash/splash.module';

@Module({
  imports: [
    /**
     * =========================================================
     * Variables de entorno globales
     * =========================================================
     * Reemplaza el uso manual del `.env` del proyecto PHP.
     */
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    /**
     * =========================================================
     * Conexión a PostgreSQL
     * =========================================================
     * autoLoadEntities=true permite que las entidades registradas
     * por los módulos se carguen automáticamente.
     *
     * synchronize=false es importante para NO alterar tu base real.
     */
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres' as const,
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: Number(configService.get<string>('DB_PORT', '5432')),
        username: configService.get<string>('DB_USERNAME', 'postgres'),
        password: configService.get<string>('DB_PASSWORD', 'Postgres'),
        database: configService.get<string>('DB_DATABASE', 'sna_crud3'),
        schema: configService.get<string>('DB_SCHEMA', 'public'),
        autoLoadEntities: true,
        synchronize: false,
        logging: false,
      }),
    }),

    /**
     * =========================================================
     * Módulos funcionales
     * =========================================================
     * IMPORTANTE:
     * - SplashModule debe atender la ruta "/"
     * - AuthModule atiende "/login"
     * - HomeModule atiende "/home"
     */
    SplashModule,
    AuthModule,
    HomeModule,
  ],
})
export class AppModule {}