import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * =========================================================
 * JwtAuthGuard
 * =========================================================
 * Reemplaza la idea del AuthFilter de PHP.
 *
 * Si el token JWT no existe o no es válido,
 * la ruta protegida no se podrá usar.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
