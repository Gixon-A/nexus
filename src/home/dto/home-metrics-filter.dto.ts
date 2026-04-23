import { Transform } from 'class-transformer';
import { IsDateString, IsInt, IsOptional, Min } from 'class-validator';

/**
 * =========================================================
 * HomeMetricsFilterDto
 * =========================================================
 * ¿Qué hace este DTO?
 * - Valida los filtros que llegan por query string al home.
 * - Permite:
 *   - from
 *   - to
 *   - divisionId
 *
 * Ejemplo:
 * /home?from=2026-01-01&to=2026-03-31&divisionId=2
 */
export class HomeMetricsFilterDto {
  /**
   * Fecha inicial del rango.
   * Debe venir en formato YYYY-MM-DD si se envía.
   */
  @IsOptional()
  @IsDateString()
  from?: string;

  /**
   * Fecha final del rango.
   * Debe venir en formato YYYY-MM-DD si se envía.
   */
  @IsOptional()
  @IsDateString()
  to?: string;

  /**
   * ID de división.
   * Solo aplica para gerencia.
   */
  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    return Number(value);
  })
  @IsInt()
  @Min(0)
  divisionId?: number;
}