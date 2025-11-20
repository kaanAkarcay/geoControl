import { AppDataSource } from "@database";
import { Repository } from "typeorm";
import { SensorDAO } from "@dao/SensorDAO";
import { GatewayDAO } from "@dao/GatewayDAO";
import { MeasurementDAO } from "@dao/MeasurementDAO";
import { findOrThrowNotFound, throwConflictIfFound } from "@utils";

export class SensorRepository {
  private repo: Repository<SensorDAO>;
  private measurementRepo: Repository<MeasurementDAO>;
  
  constructor() {
    this.repo = AppDataSource.getRepository(SensorDAO);
    this.measurementRepo = AppDataSource.getRepository(MeasurementDAO);
  }

  async getAllSensors(): Promise<SensorDAO[]> {
    return this.repo.find({ relations: ["gateway"] }); 
  }

  async getSensorsByGateway(gatewayMacAddress: string): Promise<SensorDAO[]> {
    return this.repo.find({
      where: { gateway: { macAddress: gatewayMacAddress } },
      relations: ["gateway"]
    });
  }

  async findByMac(macAddress: string): Promise<SensorDAO | null> {
    return this.repo.findOne({
      where: { macAddress },
      relations: ["gateway"]
    });
  }

  async getSensorByMac(macAddress: string): Promise<SensorDAO> {
    return findOrThrowNotFound(
      await this.repo.find({ where: { macAddress }, relations: ["gateway"] }),
      () => true,
      `Sensor with MAC address '${macAddress}' not found`
    );
  }

  async createSensor(sensor: Partial<SensorDAO> & { gateway: GatewayDAO }): Promise<SensorDAO> {
    throwConflictIfFound(
      await this.repo.find({ where: { macAddress: sensor.macAddress } }),
      () => true,
      `Sensor with MAC address '${sensor.macAddress}' already exists`
    );

    return this.repo.save(sensor);
  }

  async updateSensor(sensor: SensorDAO, oldMacAddress?: string): Promise<SensorDAO> {
    // If no MAC change, just save
    if (!oldMacAddress || sensor.macAddress === oldMacAddress) {
      return this.repo.save(sensor);
    }

    // MAC address is changing
    return AppDataSource.manager.transaction(async transactionalEntityManager => {
      // Save the updated sensor with the new MAC first
      const savedSensor = await transactionalEntityManager.save(sensor);

      // Update all related measurements
      await transactionalEntityManager
        .createQueryBuilder()
        .update("measurements")
        .set({ sensorMacAddress: sensor.macAddress })
        .where("sensorMacAddress = :oldMacAddress", { oldMacAddress })
        .execute();

      // Remove the old sensor entry
      const oldSensor = await transactionalEntityManager.findOne(SensorDAO, { where: { macAddress: oldMacAddress } });
      if (oldSensor) {
        await transactionalEntityManager.remove(oldSensor);
      }

      return savedSensor;
    });
  }

  async deleteSensor(macAddress: string): Promise<void> {
    const sensor = await this.getSensorByMac(macAddress);
    
    // Use a transaction to ensure atomicity
    await AppDataSource.manager.transaction(async transactionalEntityManager => {
      // Delete all measurements first
      await transactionalEntityManager
        .createQueryBuilder()
        .delete()
        .from("measurements")
        .where("sensorMacAddress = :macAddress", { macAddress })
        .execute();

      await this.measurementRepo.delete({ sensorMacAddress: macAddress });
      // Then delete the sensor
      await transactionalEntityManager.remove(sensor);
    });
  }

  async getSensorsByNetwork(networkCode: string): Promise<SensorDAO[]> {
    return this.repo
      .createQueryBuilder("sensor")
      .innerJoin("sensor.gateway", "gateway")
      .innerJoin("gateway.network", "network")
      .where("network.code = :networkCode", { networkCode })
      .getMany();
  }
}
