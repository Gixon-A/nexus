import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { AuthUser } from '../auth/interfaces/auth-user.interface';
import { HomeMetricsFilterDto } from './dto/home-metrics-filter.dto';

/**
 * =========================================================
 * Tipos auxiliares
 * =========================================================
 */
type DivisionRow = {
  id_division: number;
  nombre_division: string;
};

type UserMetricRow = {
  semana: string;
  satisfaccion: number;
};

type DivisionMetricRow = {
  id_division: number;
  nombre_division: string;
  semana: string;
  satisfaccion_div: number;
};

type MetricCard = {
  divisionId: number;
  divisionName: string;
  title: string;
  avgWeek: number;
  bestWeek: number;
  worstWeek: number;
  weeksCount: number;
  band: string;
  avgFmt: string;
  bestFmt: string;
  worstFmt: string;
  chartId: string;
  jsonId: string;
  chartJson: string;
  hasData: boolean;
};

type HomeDashboardData = {
  isGerencia: boolean;
  filterFrom: string;
  filterTo: string;
  selectedDivisionId: number;
  selectedDivisionName: string;
  divisionOptions: Array<{
    id: number;
    name: string;
    selected: boolean;
  }>;
  cards: MetricCard[];
  hasCards: boolean;
  cardsGridClass: string;
  pageHeading: string;
  pageSubtitle: string;
};

@Injectable()
export class HomeService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * =========================================================
   * buildDashboard
   * =========================================================
   * ¿Qué hace?
   * - Arma toda la data del home de indicadores.
   * - Replica la lógica del PHP:
   *   - modo gerencia/admin
   *   - modo normal
   *   - filtro por fechas
   *   - filtro por división
   *   - cálculo de promedio, mejor, peor y semanas
   */
  async buildDashboard(
    user: AuthUser,
    filters: HomeMetricsFilterDto,
  ): Promise<HomeDashboardData> {
    const { from, to } = this.normalizeDateRange(filters.from, filters.to);

    const userFullName = this.getFullName(user);
    const cargoName = String(user.cargoNombre ?? '').trim();

    /**
     * Detectar si el usuario entra a modo gerencia.
     * Igual que en el PHP, usamos keywords.
     */
    const isGerencia = this.detectGerencia(cargoName, String(user.nivel ?? ''));

    /**
     * División seleccionada solo aplica para gerencia.
     */
    const selectedDivisionId = isGerencia ? Number(filters.divisionId ?? 0) : 0;

    /**
     * Cargar divisiones si aplica.
     */
    const allDivisions = isGerencia ? await this.getAllDivisions() : [];

    /**
     * Nombre de división seleccionada.
     */
    const selectedDivisionName =
      isGerencia && selectedDivisionId > 0
        ? await this.getDivisionNameById(selectedDivisionId)
        : '';

    /**
     * ---------------------------------------------------------
     * MODO GERENCIA
     * ---------------------------------------------------------
     */
    if (isGerencia) {
      const rows = await this.getDivisionMetricsByRange(from, to);

      /**
       * Agrupar series por división.
       */
      const seriesMap = new Map<
        number,
        { labels: string[]; values: number[]; divisionName: string }
      >();

      for (const row of rows) {
        const divisionId = Number(row.id_division ?? 0);
        const semana = String(row.semana ?? '');
        const satisfaccion = Number(row.satisfaccion_div ?? 0);
        const divisionName = String(row.nombre_division ?? '');

        if (divisionId <= 0 || semana === '') {
          continue;
        }

        if (!seriesMap.has(divisionId)) {
          seriesMap.set(divisionId, {
            labels: [],
            values: [],
            divisionName,
          });
        }

        const current = seriesMap.get(divisionId)!;
        current.labels.push(semana);
        current.values.push(satisfaccion);
      }

      /**
       * Construir cards como en PHP.
       */
      let cards = allDivisions.map((division, index) => {
        const divisionId = Number(division.id_division ?? 0);
        const divisionName = String(division.nombre_division ?? '');

        const found = seriesMap.get(divisionId);

        const labels = found?.labels ?? [];
        const values = found?.values ?? [];
        const weeksCount = values.length;

        const bestWeek = weeksCount > 0 ? Math.max(...values) : 0;
        const worstWeek = weeksCount > 0 ? Math.min(...values) : 0;
        const avgWeek =
          weeksCount > 0
            ? Number((values.reduce((a, b) => a + b, 0) / weeksCount).toFixed(2))
            : 0;

        return this.buildCard({
          index,
          divisionId,
          divisionName,
          title: `División: ${divisionName || 'N/D'}`,
          labels,
          values,
          weeksCount,
          avgWeek,
          bestWeek,
          worstWeek,
        });
      });

      /**
       * Orden como en el PHP:
       * - primero divisiones con datos
       * - luego por promedio descendente
       * - luego por nombre
       */
      cards.sort((a, b) => {
        const aHas = a.weeksCount > 0;
        const bHas = b.weeksCount > 0;

        if (aHas !== bHas) {
          return aHas ? -1 : 1;
        }

        if (aHas && bHas && a.avgWeek !== b.avgWeek) {
          return b.avgWeek - a.avgWeek;
        }

        return a.divisionName.localeCompare(b.divisionName, 'es');
      });

      /**
       * Filtrar una división si se seleccionó.
       */
      if (selectedDivisionId > 0) {
        cards = cards.filter((card) => card.divisionId === selectedDivisionId);
      }

      return {
        isGerencia: true,
        filterFrom: from,
        filterTo: to,
        selectedDivisionId,
        selectedDivisionName,
        divisionOptions: allDivisions.map((division) => ({
          id: Number(division.id_division ?? 0),
          name: String(division.nombre_division ?? ''),
          selected: Number(division.id_division ?? 0) === selectedDivisionId,
        })),
        cards,
        hasCards: cards.length > 0,
        cardsGridClass:
          cards.length === 1 ? 'metrics-grid metrics-grid--single' : 'metrics-grid',
        pageHeading: 'Indicadores por División',
        pageSubtitle: `Consulta general para ${userFullName}`,
      };
    }

    /**
     * ---------------------------------------------------------
     * MODO NORMAL
     * ---------------------------------------------------------
     */
    let userRows = await this.getUserMetricsByRange(user.idUser, from, to);

    /**
     * Igual que en PHP:
     * si no hay datos en el rango, usar últimas 3 semanas.
     */
    if (userRows.length === 0) {
      userRows = await this.getLatestWeeksUserMetrics(user.idUser, 3);
      userRows = [...userRows].reverse();
    }

    const labels = userRows.map((row) => String(row.semana ?? ''));
    const values = userRows.map((row) => Number(row.satisfaccion ?? 0));
    const weeksCount = values.length;

    const bestWeek = weeksCount > 0 ? Math.max(...values) : 0;
    const worstWeek = weeksCount > 0 ? Math.min(...values) : 0;
    const avgWeek =
      weeksCount > 0
        ? Number((values.reduce((a, b) => a + b, 0) / weeksCount).toFixed(2))
        : 0;

    /**
     * Para normal:
     * intentamos sacar la división por rango,
     * y si no existe, usamos la última del histórico.
     */
    let normalDivisionName = await this.getDivisionNameByUserRange(
      user.idUser,
      from,
      to,
    );

    if (normalDivisionName === '') {
      normalDivisionName = await this.getDivisionNameByUserLatest(user.idUser);
    }

    const singleCard = this.buildCard({
      index: 0,
      divisionId: 0,
      divisionName: normalDivisionName,
      title: 'Mi indicador',
      labels,
      values,
      weeksCount,
      avgWeek,
      bestWeek,
      worstWeek,
    });

    return {
      isGerencia: false,
      filterFrom: from,
      filterTo: to,
      selectedDivisionId: 0,
      selectedDivisionName: normalDivisionName,
      divisionOptions: [],
      cards: [singleCard],
      hasCards: true,
      cardsGridClass: 'metrics-grid metrics-grid--single',
      pageHeading: 'Indicador Personal',
      pageSubtitle: `Consulta personal de ${userFullName}`,
    };
  }

  /**
   * =========================================================
   * normalizeDateRange
   * =========================================================
   * Replica la idea del PHP:
   * - si no viene "to", usa hoy
   * - si no viene "from", usa 84 días antes
   * - si vienen invertidas, las intercambia
   */
  private normalizeDateRange(
    from?: string,
    to?: string,
  ): { from: string; to: string } {
    const isDate = (value: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(value);

    let safeTo = isDate(String(to ?? '')) ? String(to) : this.formatDate(new Date());

    let safeFrom = isDate(String(from ?? ''))
      ? String(from)
      : this.formatDate(this.addDays(new Date(safeTo), -84));

    if (safeFrom > safeTo) {
      [safeFrom, safeTo] = [safeTo, safeFrom];
    }

    return { from: safeFrom, to: safeTo };
  }

  /**
   * =========================================================
   * buildCard
   * =========================================================
   * Arma la tarjeta final que se usará en la vista.
   */
  private buildCard(params: {
    index: number;
    divisionId: number;
    divisionName: string;
    title: string;
    labels: string[];
    values: number[];
    weeksCount: number;
    avgWeek: number;
    bestWeek: number;
    worstWeek: number;
  }): MetricCard {
    const {
      index,
      divisionId,
      divisionName,
      title,
      labels,
      values,
      weeksCount,
      avgWeek,
      bestWeek,
      worstWeek,
    } = params;

    const chartId = `lineChart_${index + 1}`;
    const jsonId = `${chartId}_data`;

    return {
      divisionId,
      divisionName,
      title,
      avgWeek,
      bestWeek,
      worstWeek,
      weeksCount,
      band: this.getBandLabel(avgWeek),
      avgFmt: avgWeek.toFixed(1),
      bestFmt: bestWeek.toFixed(1),
      worstFmt: worstWeek.toFixed(1),
      chartId,
      jsonId,
      chartJson: JSON.stringify(
        {
          labels,
          values,
        },
        null,
        0,
      ),
      hasData: weeksCount > 0,
    };
  }

  /**
   * =========================================================
   * detectGerencia
   * =========================================================
   * Igual que en el PHP:
   * busca keywords del cargo.
   * También aprovecha el nivel si ya viene en JWT.
   */
  private detectGerencia(cargoName: string, nivel: string): boolean {
    const haystack = this.normalizeText(cargoName);

    const keywords = [
      'gerencia',
      'gerente',
      'asistente de gerencia',
      'presidencia',
      'direccion general',
      'dirección general',
      'administrador',
      'directorio',
      'ceo',
    ];

    if (nivel === 'N4' || nivel === 'N5') {
      return true;
    }

    return keywords.some((keyword) => haystack.includes(this.normalizeText(keyword)));
  }

  /**
   * =========================================================
   * getBandLabel
   * =========================================================
   * Misma lógica del PHP.
   */
  private getBandLabel(value: number): string {
    if (value <= 20) return 'INEXISTENCIA';
    if (value <= 39) return 'PELIGRO';
    if (value <= 69) return 'EMERGENCIA';
    if (value <= 89) return 'NORMAL';
    return 'AFLUENCIA';
  }

  /**
   * =========================================================
   * getAllDivisions
   * =========================================================
   */
  private async getAllDivisions(): Promise<DivisionRow[]> {
    const sql = `
      SELECT
        id_division,
        nombre_division
      FROM public.division
      ORDER BY nombre_division ASC
    `;

    return this.dataSource.query(sql);
  }

  /**
   * =========================================================
   * getDivisionNameById
   * =========================================================
   */
  private async getDivisionNameById(divisionId: number): Promise<string> {
    if (divisionId <= 0) {
      return '';
    }

    const sql = `
      SELECT nombre_division
      FROM public.division
      WHERE id_division = $1
      LIMIT 1
    `;

    const rows = await this.dataSource.query(sql, [divisionId]);
    const row = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;

    return String(row?.nombre_division ?? '').trim();
  }

  /**
   * =========================================================
   * getUserMetricsByRange
   * =========================================================
   */
  private async getUserMetricsByRange(
    userId: number,
    from: string,
    to: string,
  ): Promise<UserMetricRow[]> {
    const sql = `
      SELECT
        semana,
        satisfaccion
      FROM public.historico
      WHERE id_user = $1
        AND semana BETWEEN $2 AND $3
        AND satisfaccion IS NOT NULL
      ORDER BY semana ASC
    `;

    return this.dataSource.query(sql, [userId, from, to]);
  }

  /**
   * =========================================================
   * getLatestWeeksUserMetrics
   * =========================================================
   */
  private async getLatestWeeksUserMetrics(
    userId: number,
    limit = 3,
  ): Promise<UserMetricRow[]> {
    const sql = `
      SELECT
        semana,
        satisfaccion
      FROM public.historico
      WHERE id_user = $1
        AND satisfaccion IS NOT NULL
      ORDER BY semana DESC
      LIMIT $2
    `;

    return this.dataSource.query(sql, [userId, limit]);
  }

  /**
   * =========================================================
   * getDivisionMetricsByRange
   * =========================================================
   * Igual que en el PHP:
   * usa historico_division.
   */
  private async getDivisionMetricsByRange(
    from: string,
    to: string,
  ): Promise<DivisionMetricRow[]> {
    const sql = `
      SELECT
        hd.id_division,
        d.nombre_division,
        hd.semana,
        ROUND(COALESCE(hd.satisfaccion, 0)::numeric, 2) AS satisfaccion_div
      FROM public.historico_division hd
      JOIN public.division d ON d.id_division = hd.id_division
      WHERE hd.id_division IS NOT NULL
        AND hd.semana BETWEEN $1 AND $2
      ORDER BY d.nombre_division ASC, hd.semana ASC
    `;

    return this.dataSource.query(sql, [from, to]);
  }

  /**
   * =========================================================
   * getDivisionNameByUserRange
   * =========================================================
   */
  private async getDivisionNameByUserRange(
    userId: number,
    from: string,
    to: string,
  ): Promise<string> {
    const sql = `
      SELECT d.nombre_division
      FROM public.historico h
      JOIN public.division d ON d.id_division = h.id_division
      WHERE h.id_user = $1
        AND h.id_division IS NOT NULL
        AND h.semana BETWEEN $2 AND $3
      ORDER BY h.semana DESC
      LIMIT 1
    `;

    const rows = await this.dataSource.query(sql, [userId, from, to]);
    const row = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;

    return String(row?.nombre_division ?? '').trim();
  }

  /**
   * =========================================================
   * getDivisionNameByUserLatest
   * =========================================================
   */
  private async getDivisionNameByUserLatest(userId: number): Promise<string> {
    const sql = `
      SELECT d.nombre_division
      FROM public.historico h
      JOIN public.division d ON d.id_division = h.id_division
      WHERE h.id_user = $1
        AND h.id_division IS NOT NULL
      ORDER BY h.semana DESC
      LIMIT 1
    `;

    const rows = await this.dataSource.query(sql, [userId]);
    const row = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;

    return String(row?.nombre_division ?? '').trim();
  }

  /**
   * =========================================================
   * getFullName
   * =========================================================
   */
  private getFullName(user: AuthUser): string {
    const fullName = `${String(user.nombres ?? '').trim()} ${String(user.apellidos ?? '').trim()}`.trim();
    return fullName === '' ? 'Usuario' : fullName;
  }

  /**
   * =========================================================
   * normalizeText
   * =========================================================
   */
  private normalizeText(value: string): string {
    return String(value ?? '')
      .trim()
      .toLowerCase()
      .replace(/[áàäâ]/g, 'a')
      .replace(/[éèëê]/g, 'e')
      .replace(/[íìïî]/g, 'i')
      .replace(/[óòöô]/g, 'o')
      .replace(/[úùüû]/g, 'u')
      .replace(/ñ/g, 'n');
  }

  /**
   * =========================================================
   * addDays
   * =========================================================
   */
  private addDays(date: Date, days: number): Date {
    const clone = new Date(date);
    clone.setDate(clone.getDate() + days);
    return clone;
  }

  /**
   * =========================================================
   * formatDate
   * =========================================================
   * Devuelve YYYY-MM-DD.
   */
  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}