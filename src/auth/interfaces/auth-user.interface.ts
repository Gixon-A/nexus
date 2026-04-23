/**
 * =========================================================
 * AuthUser
 * =========================================================
 * Interface del usuario que quedará disponible en req.user
 * después de pasar por JwtStrategy.
 */
export interface AuthUser {
  idUser: number;
  cedula: string;
  nombres: string;
  apellidos: string;
  idAgencias: number | null;
  idCargo: number | null;
  idArea: number | null;
  cargoNombre: string;
  nivel: string;
}
