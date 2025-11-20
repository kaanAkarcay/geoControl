import { Entity, Column } from "typeorm";

@Entity("stats")
export class StatsDAO {
  @Column({ nullable: false })
  startDate?: Date;

  @Column({ nullable: false })
  endDate?: Date;

  @Column({ nullable: false })
  mean: number;

  @Column({ nullable: false })
  variance: number;

  @Column({ nullable: false })
  upperThreshold: number;

  @Column({ nullable: false })
  lowerThreshold: number;

}