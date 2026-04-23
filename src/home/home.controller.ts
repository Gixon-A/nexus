import {
  Controller,
  Get,
  Query,
  Render,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { HomeMetricsFilterDto } from './dto/home-metrics-filter.dto';
import { HomeService } from './home.service';

@Controller()
export class HomeController {
  constructor(private readonly homeService: HomeService) {}

  /**
   * =========================================================
   * GET /home
   * =========================================================
   * Ruta protegida del home.
   *
   * ¿Qué hace?
   * - Lee el usuario desde el JWT.
   * - Lee filtros del query string.
   * - Construye la data completa de indicadores.
   * - Renderiza el home HBS.
   */
  @UseGuards(JwtAuthGuard)
  @Get('home')
  @Render('home/index')
  async index(
    @CurrentUser() user: AuthUser,
    @Query(
      new ValidationPipe({
        transform: true,
        whitelist: true,
      }),
    )
    filters: HomeMetricsFilterDto,
  ) {
    const dashboard = await this.homeService.buildDashboard(user, filters);

    const fullName =
      `${String(user.nombres ?? '').trim()} ${String(user.apellidos ?? '').trim()}`.trim() ||
      'Usuario';

    return {
      title: 'Home | NEXUS',
      user,
      viewModel: {
        fullName,
        roleLabel: String(user.cargoNombre ?? 'Sin cargo'),
        levelLabel: String(user.nivel ?? 'N1'),
      },
      ...dashboard,
    };
  }
}