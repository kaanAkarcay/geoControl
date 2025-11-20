import { AppDataSource } from "@database";
import { NetworkDAO } from "@models/dao/NetworkDAO";
import { Repository } from "typeorm";
import { NotFoundError } from "@models/errors/NotFoundError";

export class NetworkRepository {
  private repository: Repository<NetworkDAO>;

  constructor() {
    this.repository = AppDataSource.getRepository(NetworkDAO);
  }

  async findAll(): Promise<NetworkDAO[]> {
    return this.repository.find({
      relations: ["gateways", "gateways.sensors"]
    });
  }

  async findByCode(code: string): Promise<NetworkDAO | null> {
    return this.repository.findOne({
      where: { code },
      relations: ["gateways", "gateways.sensors", "gateways.sensors.measurements"]
    });
  }

  async create(network: NetworkDAO): Promise<NetworkDAO> {
    return this.repository.save(network);
  }

  async update(code: string, network: Partial<NetworkDAO>): Promise<void> {
    // If code is being changed, we need to update all related entities
    if (network.code && network.code !== code) {
      await AppDataSource.transaction(async transactionalEntityManager => {
        // Get the network with all its relations
        const existingNetwork = await transactionalEntityManager.findOne(NetworkDAO, {
          where: { code },
          relations: ["gateways", "gateways.sensors", "gateways.sensors.measurements"]
        });

        if (!existingNetwork) {
          throw new Error(`Network with code ${code} not found`);
        }

        // Create a new network with the updated code
        const newNetwork = new NetworkDAO();
        newNetwork.code = network.code;
        newNetwork.name = network.name || existingNetwork.name;
        newNetwork.description = network.description || existingNetwork.description;
        newNetwork.gateways = existingNetwork.gateways;

        // Save the new network first to establish the new code
        await transactionalEntityManager.save(newNetwork);

        // Update all related gateways
        if (existingNetwork.gateways) {
          for (const gateway of existingNetwork.gateways) {
            gateway.networkCode = network.code;
            await transactionalEntityManager.save(gateway);
          }
        }

        // Remove the old network
        await transactionalEntityManager.remove(existingNetwork);
      });
    } else {
      // If code is not changing, just do a simple update
      await this.repository.update(code, network);
    }
  }

  async delete(code: string): Promise<void> {
    const network = await this.findByCode(code);

    if (!network) {
      throw new NotFoundError(`Network with code ${code} not found`);
    }

    // Use a transaction to ensure atomicity
    await AppDataSource.manager.transaction(async transactionalEntityManager => {
      // Delete all measurements first
      for (const gateway of network.gateways || []) {
        for (const sensor of gateway.sensors || []) {
          await transactionalEntityManager.query(
            'DELETE FROM measurements WHERE "sensorMacAddress" = $1',
            [sensor.macAddress]
          );
        }
      }

      // Delete all sensors
      for (const gateway of network.gateways || []) {
        await transactionalEntityManager.query(
          'DELETE FROM sensors WHERE "gatewayMacAddress" = $1',
          [gateway.macAddress]
        );
      }

      // Delete all gateways
      await transactionalEntityManager.query(
        'DELETE FROM gateways WHERE "networkCode" = $1',
        [code]
      );

      // Finally delete the network
      await transactionalEntityManager.remove(network);

      // Clean up any orphaned measurements
      await transactionalEntityManager.query(
        'DELETE FROM measurements WHERE "sensorMacAddress" NOT IN (SELECT "macAddress" FROM sensors)'
      );
    });
  }
} 