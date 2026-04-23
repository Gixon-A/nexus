import { IsNotEmpty, Matches, MinLength } from 'class-validator';

/**
 * =========================================================
 * LoginDto
 * =========================================================
 * Define y valida los datos permitidos para iniciar sesión.
 */
export class LoginDto {
  /**
   * Cédula como string para conservar ceros a la izquierda.
   */
  @IsNotEmpty({ message: 'La cédula es obligatoria.' })
  @Matches(/^\d{10}$/, {
    message: 'La cédula debe tener exactamente 10 dígitos numéricos.',
  })
  cedula!: string;

  /**
   * Contraseña obligatoria.
   * La validación real contra el hash se hace en el servicio.
   */
  @IsNotEmpty({ message: 'La contraseña es obligatoria.' })
  @MinLength(1, { message: 'La contraseña es obligatoria.' })
  password!: string;
}
