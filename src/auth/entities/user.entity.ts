import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CargoEntity } from './cargo.entity';

/**
 * =========================================================
 * UserEntity
 * =========================================================
 * Representa la tabla `public."USER"`.
 *
 * Nota:
 * - El nombre de la tabla está en mayúsculas porque así viene
 *   definida en PostgreSQL.
 */
@Entity({ name: 'USER', schema: 'public' })
export class UserEntity {
  /**
   * ID principal del usuario.
   */
  @PrimaryGeneratedColumn({ name: 'id_user' })
  idUser!: number;

  /**
   * Nombres del usuario.
   */
  @Column({ name: 'nombres', type: 'varchar' })
  nombres!: string;

  /**
   * Apellidos del usuario.
   */
  @Column({ name: 'apellidos', type: 'varchar' })
  apellidos!: string;

  /**
   * Cédula como texto para no perder ceros iniciales.
   */
  @Column({ name: 'cedula', type: 'varchar' })
  cedula!: string;

  /**
   * Hash de la contraseña.
   */
  @Column({ name: 'password', type: 'varchar' })
  password!: string;

  /**
   * Estado activo/inactivo del usuario.
   */
  @Column({ name: 'activo', type: 'boolean', default: true })
  activo!: boolean;

  /**
   * Agencia del usuario, si aplica.
   */
  @Column({ name: 'id_agencias', type: 'int', nullable: true })
  idAgencias!: number | null;

  /**
   * Cargo asociado al usuario.
   */
  @Column({ name: 'id_cargo', type: 'int', nullable: true })
  idCargo!: number | null;

  /**
   * Relación con cargo para obtener el nombre del cargo y el área.
   */
  @ManyToOne(() => CargoEntity, { nullable: true, eager: false })
  @JoinColumn({ name: 'id_cargo', referencedColumnName: 'idCargo' })
  cargo!: CargoEntity | null;
}
