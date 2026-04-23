import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { CurrentUser } from './decorators/current-user.decorator';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { AuthUser } from './interfaces/auth-user.interface';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * =========================================================
   * GET /login
   * =========================================================
   * Renderiza la vista de login.
   *
   * Si el usuario ya tiene una sesión válida,
   * se redirige automáticamente al home.
   */
  @Get('login')
  async loginPage(@Req() req: Request, @Res() res: Response) {
    const currentUser = await this.authService.getUserFromRequest(req);

    if (currentUser) {
      return res.redirect('/home');
    }

    return res.render('auth/login', {
      title: 'Ingreso al sistema',
      error: null,
      old: {},
    });
  }

  /**
   * =========================================================
   * POST /auth/login
   * =========================================================
   * Endpoint JSON para usar desde Postman, frontend JS o móvil.
   */
  @Post('auth/login')
  async loginJson(@Body() loginDto: LoginDto) {
    return this.authService.authenticate(loginDto);
  }

  /**
   * =========================================================
   * POST /auth/attempt
   * =========================================================
   * Login desde el formulario HBS.
   *
   * Si el login es correcto:
   * - guarda cookie JWT
   * - redirige a /home
   *
   * Si falla:
   * - vuelve a renderizar el login con el error
   */
  @Post('auth/attempt')
  async attemptFromView(
    @Body() loginDto: LoginDto,
    @Res() res: Response,
  ) {
    try {
      const result = await this.authService.authenticate(loginDto);

      res.cookie('access_token', result.accessToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
        maxAge: 8 * 60 * 60 * 1000,
      });

      return res.redirect('/home');
    } catch (error) {
      const message =
        error instanceof UnauthorizedException
          ? error.message
          : 'No se pudo iniciar sesión.';
      console.error('LOGIN ERROR =>', error);
      return res.status(401).render('auth/login', {
        title: 'Ingreso al sistema',
        error: message,
        old: {
          cedula: loginDto.cedula ?? '',
        },
      });
    }
  }

  /**
   * =========================================================
   * GET /auth/me
   * =========================================================
   * Devuelve el usuario autenticado.
   * Útil para pruebas rápidas.
   */
  @UseGuards(JwtAuthGuard)
  @Get('auth/me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  /**
   * =========================================================
   * GET /logout
   * =========================================================
   * Limpia la cookie del token y regresa al login.
   */
  @Get('logout')
  logout(@Res() res: Response) {
    res.clearCookie('access_token');
    return res.redirect('/login');
  }
}
