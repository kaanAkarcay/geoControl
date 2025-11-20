import { Entity, Column, ManyToOne, JoinColumn, PrimaryGeneratedColumn } from "typeorm";
import { SensorDAO } from "./SensorDAO";

@Entity("measurements")
export class MeasurementDAO {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ type: "datetime", nullable: false })
    createdAt: Date;
    
    @Column({ type: "float", nullable: false })
    value: number;

    @Column({ type: "boolean", nullable: false, default: false })
    isOutlier: boolean;

    @Column({ nullable: false })
    sensorMacAddress: string;

    @ManyToOne(() => SensorDAO, sensor => sensor.measurements, { nullable: false })
    @JoinColumn({ name: "sensorMacAddress" })
    sensor: SensorDAO;
}