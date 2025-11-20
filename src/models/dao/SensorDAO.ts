import { Column, Entity, ManyToOne, OneToMany, PrimaryColumn } from "typeorm";
import { GatewayDAO } from "./GatewayDAO";
import { MeasurementDAO } from "./MeasurementDAO";

@Entity("sensors")
export class SensorDAO {
  @PrimaryColumn()
  macAddress: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description?: string;

  @Column()
  variable: string;

  @Column()
  unit: string;

  @ManyToOne(() => GatewayDAO, gateway => gateway.sensors)
  gateway: GatewayDAO;

  @OneToMany(() => MeasurementDAO, measurement => measurement.sensor)
  measurements: MeasurementDAO[];
}
