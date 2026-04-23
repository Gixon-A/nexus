import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import type { AuthUser } from '../interfaces/auth-user.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      /**
       * =========================================================
       * Fuente del token
       * =========================================================
       * Permitimos dos opciones:
       * - Cookie: para las vistas web.
       * - Authorization Bearer: para Postman o frontend JS.
       */
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => request?.cookies?.access_token ?? null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET', 'change_this_secret'),
    });
  }

  /**
   * =========================================================
   * validate
   * =========================================================
   * Lo que retornamos aquí quedará como `req.user`.
   */
  async validate(payload: Record<string, unknown>): Promise<AuthUser> {
    return {
      idUser: Number(payload.sub),
      cedula: String(payload.cedula ?? ''),
      nombres: String(payload.nombres ?? ''),
      apellidos: String(payload.apellidos ?? ''),
      idAgencias: payload.idAgencias == null ? null : Number(payload.idAgencias),
      idCargo: payload.idCargo == null ? null : Number(payload.idCargo),
      idArea: payload.idArea == null ? null : Number(payload.idArea),
      cargoNombre: String(payload.cargoNombre ?? ''),
      nivel: String(payload.nivel ?? 'N1'),
    };
  }
}
