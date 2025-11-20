import { AppDataSource } from "@database";
import { NetworkRepository } from "@repositories/networkRepository";
import { NetworkDAO } from "@models/dao/NetworkDAO";
import { GatewayDAO } from "@dao/GatewayDAO";
import { Repository } from "typeorm";
import { NotFoundError } from "@models/errors/NotFoundError";

// Mock TypeORM's Repository
jest.mock("@database", () => ({
  AppDataSource: {
    getRepository: jest.fn(),
    manager: {
      transaction: jest.fn((callback) => {
        const transactionManager = {
          query: jest.fn(),
          remove: jest.fn()
        };
        return callback(transactionManager);
      })
    }
  }
}));

describe("NetworkRepository", () => {
  let networkRepository: NetworkRepository;
  let mockRepository: jest.Mocked<Repository<NetworkDAO>>;
  let mockTransactionManager: any;

  // Sample test data
  const mockNetwork: NetworkDAO = {
    code: "TEST_NETWORK",
    name: "Test Network",
    description: "Test Description",
    gateways: []
  };

  const mockGateway: GatewayDAO = {
    macAddress: "00:11:22:33:44:55",
    name: "Test Gateway",
    description: "Test Description",
    networkCode: "TEST_NETWORK",
    network: mockNetwork,
    sensors: []
  };

  beforeEach(() => {
    // Reset all mocks before each test
    jest.clearAllMocks();

    // Setup mock repository methods
    mockRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      remove: jest.fn()
    } as any;

    mockTransactionManager = {
      query: jest.fn(),
      remove: jest.fn()
    };

    // Setup AppDataSource mock
    (AppDataSource.getRepository as jest.Mock).mockReturnValue(mockRepository);
    (AppDataSource.manager.transaction as jest.Mock).mockImplementation((callback) => {
      return callback(mockTransactionManager);
    });

    // Create repository instance
    networkRepository = new NetworkRepository();
  });

  describe("findAll", () => {
    it("should return all networks with their gateways and sensors", async () => {
      const mockNetworks = [
        { ...mockNetwork, gateways: [mockGateway] }
      ];
      mockRepository.find.mockResolvedValue(mockNetworks);

      const result = await networkRepository.findAll();

      expect(mockRepository.find).toHaveBeenCalledWith({
        relations: ["gateways", "gateways.sensors"]
      });
      expect(result).toEqual(mockNetworks);
    });
  });

  describe("findByCode", () => {
    it("should return a network by its code", async () => {
      const mockNetwork = { code: "TEST_NETWORK" };
      mockRepository.findOne.mockResolvedValue(mockNetwork as NetworkDAO);

      const result = await networkRepository.findByCode("TEST_NETWORK");

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { code: "TEST_NETWORK" },
        relations: ["gateways", "gateways.sensors", "gateways.sensors.measurements"]
      });
      expect(result).toBe(mockNetwork);
    });

    it("should return null if network is not found", async () => {
      mockRepository.findOne.mockResolvedValue(null);

      const result = await networkRepository.findByCode("NON_EXISTENT");

      expect(result).toBeNull();
    });
  });

  describe("create", () => {
    it("should create a new network", async () => {
      mockRepository.save.mockResolvedValue(mockNetwork);

      const result = await networkRepository.create(mockNetwork);

      expect(mockRepository.save).toHaveBeenCalledWith(mockNetwork);
      expect(result).toEqual(mockNetwork);
    });
  });

  describe("update", () => {
    it("should update an existing network", async () => {
      const updateData = {
        name: "Updated Network",
        description: "Updated Description"
      };

      await networkRepository.update("TEST_NETWORK", updateData);

      expect(mockRepository.update).toHaveBeenCalledWith("TEST_NETWORK", updateData);
    });
  });

  describe("delete", () => {
    it("should delete a network and its related entities", async () => {
      const mockNetwork = {
        code: "TEST_NETWORK",
        gateways: [
          {
            macAddress: "GATEWAY1",
            sensors: [
              { macAddress: "SENSOR1" },
              { macAddress: "SENSOR2" }
            ]
          },
          {
            macAddress: "GATEWAY2",
            sensors: [
              { macAddress: "SENSOR3" }
            ]
          }
        ]
      };
      mockRepository.findOne.mockResolvedValue(mockNetwork as NetworkDAO);

      await networkRepository.delete("TEST_NETWORK");

      expect(mockRepository.findOne).toHaveBeenCalledWith({
        where: { code: "TEST_NETWORK" },
        relations: ["gateways", "gateways.sensors", "gateways.sensors.measurements"]
      });

      // Verify measurements deletion
      expect(mockTransactionManager.query).toHaveBeenCalledWith(
        'DELETE FROM measurements WHERE "sensorMacAddress" = $1',
        ["SENSOR1"]
      );
      expect(mockTransactionManager.query).toHaveBeenCalledWith(
        'DELETE FROM measurements WHERE "sensorMacAddress" = $1',
        ["SENSOR2"]
      );
      expect(mockTransactionManager.query).toHaveBeenCalledWith(
        'DELETE FROM measurements WHERE "sensorMacAddress" = $1',
        ["SENSOR3"]
      );

      // Verify sensors deletion
      expect(mockTransactionManager.query).toHaveBeenCalledWith(
        'DELETE FROM sensors WHERE "gatewayMacAddress" = $1',
        ["GATEWAY1"]
      );
      expect(mockTransactionManager.query).toHaveBeenCalledWith(
        'DELETE FROM sensors WHERE "gatewayMacAddress" = $1',
        ["GATEWAY2"]
      );

      // Verify gateways deletion
      expect(mockTransactionManager.query).toHaveBeenCalledWith(
        'DELETE FROM gateways WHERE "networkCode" = $1',
        ["TEST_NETWORK"]
      );

      // Verify network deletion
      expect(mockTransactionManager.remove).toHaveBeenCalledWith(mockNetwork);
    });

    it("should throw NotFoundError if network does not exist", async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(networkRepository.delete("NON_EXISTENT")).rejects.toThrow(
        new NotFoundError("Network with code NON_EXISTENT not found")
      );
    });
  });
}); 