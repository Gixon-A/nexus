import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as cookieParser from 'cookie-parser';
import * as hbs from 'hbs';
import { join } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  /**
   * =========================================================
   * Crear aplicación Nest
   * =========================================================
   * Usamos la variante NestExpressApplication porque vamos
   * a renderizar vistas HBS, parecido a como hoy renderizas
   * vistas PHP en tu proyecto original.
   */
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  /**
   * =========================================================
   * Cookies
   * =========================================================
   * Necesitamos leer cookies porque el JWT del login se va a
   * guardar en una cookie httpOnly.
   */
  app.use(cookieParser());

  /**
   * =========================================================
   * Validación global
   * =========================================================
   * whitelist: elimina propiedades no definidas en los DTO.
   * transform: transforma los datos al tipo del DTO cuando aplica.
   */
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  /**
   * =========================================================
   * Archivos estáticos
   * =========================================================
   * Aquí viven CSS, JS, imágenes y cualquier recurso público.
   */
  app.useStaticAssets(join(__dirname, '..', 'public'));

  /**
   * =========================================================
   * Vistas y parciales HBS
   * =========================================================
   * setBaseViewsDir: carpeta principal de vistas.
   * setViewEngine: motor Handlebars.
   * registerPartials: registra parciales reutilizables.
   */
  app.setBaseViewsDir(join(__dirname, 'views'));
  app.setViewEngine('hbs');
  hbs.registerPartials(join(__dirname, 'views', 'partials'));

  /**
   * =========================================================
   * CORS
   * =========================================================
   * Dejamos credenciales habilitadas para futuras llamadas
   * AJAX autenticadas por cookie o por bearer token.
   */
  app.enableCors({
    origin: true,
    credentials: true,
  });

  /**
   * =========================================================
   * Puerto
   * =========================================================
   */
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);

  console.log(`✅ Servidor iniciado en http://localhost:${port}`);
}

bootstrap();
