 
import { Entity, PrimaryColumn, Column, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { NetworkDAO } from "./NetworkDAO";
import { SensorDAO } from "./SensorDAO";


@Entity("gateways")
export class GatewayDAO {
  @PrimaryColumn({ nullable: false })
  macAddress: string;

  @Column({ nullable: false })
  name: string;

  @Column({ nullable: true })
  description: string;

  @ManyToOne(() => NetworkDAO, network => network.gateways)
  @JoinColumn({ name: "networkCode" })
  network: NetworkDAO;

  @Column({ nullable: false })
  networkCode: string;

  @OneToMany(() => SensorDAO, sensor => sensor.gateway)
  sensors: SensorDAO[];
}  