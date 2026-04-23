import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/**
 * =========================================================
 * CargoEntity
 * =========================================================
 * Representa la tabla `cargo`.
 *
 * En esta primera migración solo usamos:
 * - id_cargo
 * - nombre_cargo
 * - id_area
 */
@Entity({ name: 'cargo', schema: 'public' })
export class CargoEntity {
  /**
   * ID principal del cargo.
   */
  @PrimaryGeneratedColumn({ name: 'id_cargo' })
  idCargo!: number;

  /**
   * Nombre visible del cargo.
   * Ejemplo: Administrador, Jefe de área, etc.
   */
  @Column({ name: 'nombre_cargo', type: 'varchar' })
  nombreCargo!: string;

  /**
   * Área asociada al cargo cuando aplica.
   */
  @Column({ name: 'id_area', type: 'int', nullable: true })
  idArea!: number | null;
}
