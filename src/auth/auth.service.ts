import {
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import type { Request } from 'express';
import { Repository } from 'typeorm';
import { LoginDto } from './dto/login.dto';
import type { AuthUser } from './interfaces/auth-user.interface';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * =========================================================
   * authenticate
   * =========================================================
   * Este método replica casi 1:1 la lógica del PHP.
   *
   * Flujo:
   * 1. Limpia cédula y password.
   * 2. Valida que vengan datos.
   * 3. Valida formato de cédula.
   * 4. Busca usuario con SQL parecido al PHP.
   * 5. Verifica si está activo.
   * 6. Verifica contraseña bcrypt.
   * 7. Calcula nivel.
   * 8. Genera JWT.
   * 9. Devuelve token + usuario limpio.
   */
  async authenticate(loginDto: LoginDto) {
    /**
     * ---------------------------------------------------------
     * 1) Limpiar datos
     * ---------------------------------------------------------
     * Se hace igual que en PHP: trim a cédula y password.
     */
    const cedula = String(loginDto.cedula ?? '').trim();
    const password = String(loginDto.password ?? '').trim();

    /**
     * ---------------------------------------------------------
     * 2) Validación básica de campos
     * ---------------------------------------------------------
     */
    if (cedula === '' || password === '') {
      throw new UnauthorizedException('Completa cédula y password.');
    }

    /**
     * ---------------------------------------------------------
     * 3) Validación de cédula
     * ---------------------------------------------------------
     * Igual que en tu PHP:
     * - solo números
     * - longitud 10
     */
    if (!/^\d+$/.test(cedula)) {
      throw new UnauthorizedException(
        'La cédula debe contener solo números.',
      );
    }

    if (cedula.length !== 10) {
      throw new UnauthorizedException(
        'La cédula debe tener 10 dígitos.',
      );
    }

    /**
     * ---------------------------------------------------------
     * 4) Buscar usuario igual que en el PHP
     * ---------------------------------------------------------
     * Aquí evitamos depender de relaciones TypeORM por ahora.
     * Usamos una consulta SQL casi idéntica a la que ya funciona
     * en CodeIgniter.
     *
     * Esto reduce muchísimo el riesgo de que falle por:
     * - alias diferentes
     * - relación cargo mal resuelta
     * - columnas con nombres distintos
     */
    const sql = `
      SELECT
        u.id_user,
        u.nombres,
        u.apellidos,
        u.cedula,
        u.password,
        (CASE WHEN u.activo THEN 1 ELSE 0 END) AS activo_int,
        c.id_area AS id_area,
        u.id_agencias,
        u.id_cargo,
        c.nombre_cargo AS nombre_cargo
      FROM public."USER" u
      LEFT JOIN public.cargo c
        ON c.id_cargo = u.id_cargo
      WHERE u.cedula = $1
      LIMIT 1
    `;

    /**
     * userRow será un objeto plano que se parece al array
     * que devolvía tu modelo PHP.
     */
    const rows = await this.userRepository.query(sql, [cedula]);
    const userRow = Array.isArray(rows) && rows.length > 0 ? rows[0] : null;

    if (!userRow) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    /**
     * ---------------------------------------------------------
     * 5) Verificar estado activo
     * ---------------------------------------------------------
     * Igual que en tu PHP:
     * activo_int debe equivaler a 1.
     */
    if (!this.isUserActive(userRow)) {
      throw new UnauthorizedException(
        'Usuario deshabilitado. Contacta al administrador.',
      );
    }

    /**
     * ---------------------------------------------------------
     * 6) Verificar password
     * ---------------------------------------------------------
     * En PHP se usa password_verify().
     * Aquí usamos bcryptjs compareSync.
     *
     * IMPORTANTE:
     * - Tu hash viene con prefijo $2y$
     * - En Node lo normalizamos para compararlo.
     */
    const passwordOk = this.verifyPassword(
      password,
      String(userRow.password ?? ''),
    );

    if (!passwordOk) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    /**
     * ---------------------------------------------------------
     * 7) Calcular nivel
     * ---------------------------------------------------------
     * Igual que tu lógica PHP.
     */
    const cargoNombre = String(userRow.nombre_cargo ?? '');
    const areaId =
      userRow.id_area == null ? null : Number(userRow.id_area);

    const nivel = this.resolveNivel(cargoNombre, areaId);

    /**
     * ---------------------------------------------------------
     * 8) Armar payload JWT
     * ---------------------------------------------------------
     * Aquí guardamos lo necesario para el home y futuras rutas.
     */
    const payload: AuthUser & { sub: number } = {
      sub: Number(userRow.id_user),
      idUser: Number(userRow.id_user),
      cedula: String(userRow.cedula ?? ''),
      nombres: String(userRow.nombres ?? ''),
      apellidos: String(userRow.apellidos ?? ''),
      idAgencias:
        userRow.id_agencias == null ? null : Number(userRow.id_agencias),
      idCargo:
        userRow.id_cargo == null ? null : Number(userRow.id_cargo),
      idArea: areaId,
      cargoNombre,
      nivel,
    };

    /**
     * Generamos el token.
     */
    const accessToken = await this.jwtService.signAsync(payload);

    /**
     * ---------------------------------------------------------
     * 9) Respuesta final
     * ---------------------------------------------------------
     * Devuelve el token y los datos limpios del usuario.
     */
    return {
      accessToken,
      user: {
        idUser: Number(userRow.id_user),
        nombres: String(userRow.nombres ?? ''),
        apellidos: String(userRow.apellidos ?? ''),
        cedula: String(userRow.cedula ?? ''),
        idAgencias:
          userRow.id_agencias == null ? null : Number(userRow.id_agencias),
        idCargo:
          userRow.id_cargo == null ? null : Number(userRow.id_cargo),
        idArea: areaId,
        cargoNombre,
        nivel,
      },
    };
  }

  /**
   * =========================================================
   * getUserFromRequest
   * =========================================================
   * Detecta sesión actual leyendo cookie o Authorization.
   */
  async getUserFromRequest(req: Request): Promise<AuthUser | null> {
    const token = this.extractTokenFromRequest(req);

    if (!token) {
      return null;
    }

    try {
      const payload =
        await this.jwtService.verifyAsync<Record<string, unknown>>(token);

      return {
        idUser: Number(payload.sub),
        cedula: String(payload.cedula ?? ''),
        nombres: String(payload.nombres ?? ''),
        apellidos: String(payload.apellidos ?? ''),
        idAgencias:
          payload.idAgencias == null ? null : Number(payload.idAgencias),
        idCargo: payload.idCargo == null ? null : Number(payload.idCargo),
        idArea: payload.idArea == null ? null : Number(payload.idArea),
        cargoNombre: String(payload.cargoNombre ?? ''),
        nivel: String(payload.nivel ?? 'N1'),
      };
    } catch {
      return null;
    }
  }

  /**
   * =========================================================
   * extractTokenFromRequest
   * =========================================================
   * Busca primero en cookie y luego en Authorization.
   */
  private extractTokenFromRequest(req: Request): string | null {
    const fromCookie = req.cookies?.access_token;
    if (fromCookie) {
      return String(fromCookie);
    }

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.substring(7).trim();
    }

    return null;
  }

  /**
   * =========================================================
   * isUserActive
   * =========================================================
   * Replica exactamente la lógica PHP:
   * activo_int debe ser 1.
   */
  private isUserActive(user: Record<string, unknown>): boolean {
    return Number(user.activo_int ?? 0) === 1;
  }

  /**
   * =========================================================
   * verifyPassword
   * =========================================================
   * Verifica la contraseña contra el hash almacenado.
   *
   * Se normaliza el hash de PHP ($2y$) para Node.
   */
  private verifyPassword(
    plainPassword: string,
    storedHash: string,
  ): boolean {
    if (!storedHash) {
      return false;
    }

    const normalizedHash = this.normalizePhpBcryptHash(storedHash);

    try {
      return bcrypt.compareSync(plainPassword, normalizedHash);
    } catch {
      return false;
    }
  }

  /**
   * =========================================================
   * normalizePhpBcryptHash
   * =========================================================
   * Convierte hashes bcrypt de PHP con prefijo $2y$
   * a un prefijo compatible en Node.
   */
  private normalizePhpBcryptHash(hash: string): string {
    if (hash.startsWith('$2y$')) {
      return `$2b$${hash.slice(4)}`;
    }

    return hash;
  }

  /**
   * =========================================================
   * resolveNivel
   * =========================================================
   * Mantiene la lógica base del proyecto PHP.
   */
  resolveNivel(cargoNombre: string, areaId: number | null = null): string {
    const cargo = this.normalizeText(cargoNombre);

    // ---------------------------------------------------------
    // Nivel N5
    // ---------------------------------------------------------
    if (cargo !== '' && cargo.includes('admin')) return 'N5';
    if (cargo !== '' && cargo.includes('administrador')) return 'N5';
    if (cargo !== '' && cargo.includes('mantenimiento')) return 'N5';

    // ---------------------------------------------------------
    // Nivel N4
    // ---------------------------------------------------------
    if (cargo !== '' && cargo.includes('gerente')) return 'N4';
    if (cargo !== '' && cargo.includes('subgerente')) return 'N4';

    // ---------------------------------------------------------
    // Nivel N3
    // ---------------------------------------------------------
    if (cargo !== '' && cargo.includes('jefe de division')) return 'N3';
    if (cargo !== '' && cargo.includes('division')) return 'N3';

    // ---------------------------------------------------------
    // Nivel N2
    // ---------------------------------------------------------
    if (cargo !== '' && cargo.includes('jefe de area')) return 'N2';
    if (cargo !== '' && cargo.includes('area')) return 'N2';

    void areaId;
    return 'N1';
  }

  /**
   * =========================================================
   * normalizeText
   * =========================================================
   * Normaliza minúsculas y tildes para comparar textos.
   */
  private normalizeText(text: string): string {
    return String(text)
      .trim()
      .toLowerCase()
      .replace(/[áàäâ]/g, 'a')
      .replace(/[éèëê]/g, 'e')
      .replace(/[íìïî]/g, 'i')
      .replace(/[óòöô]/g, 'o')
      .replace(/[úùüû]/g, 'u')
      .replace(/ñ/g, 'n');
  }
}