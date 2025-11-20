import { AppDataSource } from "@database";
import { Repository } from "typeorm";
import { GatewayDAO } from "@dao/GatewayDAO";
import { findOrThrowNotFound, throwConflictIfFound } from "@utils";
import { NotFoundError } from "@models/errors/NotFoundError";
import { ConflictError } from "@models/errors/ConflictError";

export class GatewayRepository {
  private repo: Repository<GatewayDAO>;

  constructor() {
    this.repo = AppDataSource.getRepository(GatewayDAO);
  }

  private async checkNetworkExists(networkCode: string): Promise<void> {
    const networkRepo = AppDataSource.getRepository("NetworkDAO");
    const network = await networkRepo.findOne({ where: { code: networkCode } });
    if (!network) {
      throw new NotFoundError(`Network with code '${networkCode}' not found`);
    }
  }

  async getAllGateways(networkCode: string): Promise<GatewayDAO[]> {
    await this.checkNetworkExists(networkCode);
    return this.repo.find({
      where: { networkCode },
      relations: ["sensors"]
    });
  }

  async getGatewayByMacAddress(macAddress: string, networkCode?: string): Promise<GatewayDAO> {
    const gateway = await findOrThrowNotFound(
      await this.repo.find({
        where: { macAddress },
        relations: ["sensors", "network"],
        select: {
          macAddress: true,
          name: true,
          description: true,
          networkCode: true,
          sensors: true
        }
      }),
      () => true,
      `Gateway with MAC address '${macAddress}' not found`
    );

    if (networkCode && gateway.networkCode !== networkCode) {
      throw new NotFoundError(`Gateway with MAC address '${macAddress}' not found in network '${networkCode}'`);
    }

    return gateway;
  }

  async createGateway(
    macAddress: string,
    name: string,
    description: string | undefined,
    networkCode: string
  ): Promise<GatewayDAO> {
    await this.checkNetworkExists(networkCode);
    
    throwConflictIfFound(
      await this.repo.find({ where: { macAddress } }),
      () => true,
      `Gateway with MAC address '${macAddress}' already exists`
    );

    return this.repo.save({
      macAddress,
      name,
      description,
      networkCode
    });
  }

  async updateGateway(
    networkCode: string,
    macAddress: string,
    name: string | undefined,
    description: string | undefined,
    newMacAddress: string | undefined
  ): Promise<GatewayDAO> {
    await this.checkNetworkExists(networkCode);
    const gateway = await this.getGatewayByMacAddress(macAddress, networkCode);

    if (newMacAddress && newMacAddress !== macAddress) {
      const existingGateway = await this.repo.findOne({
        where: { macAddress: newMacAddress }
      });
      if (existingGateway) {
        throw new ConflictError(`Gateway with MAC address '${newMacAddress}' already exists`);
      }

      // Use a transaction to ensure atomicity
      return await AppDataSource.manager.transaction(async transactionalEntityManager => {
        // Create new gateway with new MAC and all existing relationships
        const newGateway = transactionalEntityManager.create(GatewayDAO, {
          macAddress: newMacAddress,
          name: name || gateway.name,
          description: description || gateway.description,
          networkCode: networkCode,
          sensors: gateway.sensors,
          network: gateway.network
        });

        // Save the new gateway first to establish relationships
        const savedGateway = await transactionalEntityManager.save(newGateway);

        // Update all related sensors to point to the new gateway
        if (gateway.sensors && gateway.sensors.length > 0) {
          for (const sensor of gateway.sensors) {
            sensor.gateway = savedGateway;
            await transactionalEntityManager.save(sensor);
          }
        }

        // Remove old gateway after relationships are updated
        await transactionalEntityManager.remove(gateway);

        return savedGateway;
      });
    }

    if (name !== undefined) {
      gateway.name = name;
    }
    if (description !== undefined) {
      gateway.description = description;
    }

    return this.repo.save(gateway);
  }

  async deleteGateway(macAddress: string, networkCode: string): Promise<void> {
    await this.checkNetworkExists(networkCode);
    const gateway = await this.getGatewayByMacAddress(macAddress, networkCode);

    // Use a transaction to ensure atomicity
    await AppDataSource.manager.transaction(async transactionalEntityManager => {
      // Delete all related sensors and their measurements first
      if (gateway.sensors && gateway.sensors.length > 0) {
        for (const sensor of gateway.sensors) {
          // Delete all measurements for this sensor
          await transactionalEntityManager.query(
            'DELETE FROM measurements WHERE "sensorMacAddress" = $1',
            [sensor.macAddress]
          );
          // Delete the sensor
          await transactionalEntityManager.remove(sensor);
        }
      }

      // Finally delete the gateway
      await transactionalEntityManager.remove(gateway);
    });
  }
}
