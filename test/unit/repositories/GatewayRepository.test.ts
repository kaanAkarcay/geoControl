import { AppDataSource } from "@database";
import { GatewayRepository } from "@repositories/GatewayRepository";
import { GatewayDAO } from "@dao/GatewayDAO";
import { NetworkDAO } from "@dao/NetworkDAO";
import { SensorDAO } from "@dao/SensorDAO";

// Mock TypeORM's Repository
jest.mock("@database", () => ({
  AppDataSource: {
    getRepository: jest.fn(),
    manager: {
      transaction: jest.fn()
    }
  }
}));

describe("GatewayRepository", () => {
  let gatewayRepository: GatewayRepository;
  let mockRepository: any;
  let mockNetworkRepository: any;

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

  const mockSensor: SensorDAO = {
    macAddress: "AA:BB:CC:DD:EE:FF",
    name: "Test Sensor",
    description: "Test Description",
    variable: "temperature",
    unit: "Celsius",
    gateway: mockGateway,
    measurements: []
  };

  beforeEach(() => {
    jest.clearAllMocks();

    mockRepository = {
      find: jest.fn(),
      findOne: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      execute: jest.fn(),
      query: jest.fn()
    };

    mockNetworkRepository = {
      findOne: jest.fn().mockResolvedValue({ code: "TEST_NETWORK" })
    };

    (AppDataSource.getRepository as jest.Mock).mockImplementation((entity) => {
      if (entity === "NetworkDAO") {
        return mockNetworkRepository;
      }
      return mockRepository;
    });

    (AppDataSource.manager.transaction as jest.Mock).mockImplementation(async (callback) => {
      return callback(mockRepository);
    });

    gatewayRepository = new GatewayRepository();
  });

  describe("getAllGateways", () => {
    it("should return all gateways for a network", async () => {
      // Arrange
      const mockGateways = [mockGateway];
      mockRepository.find.mockResolvedValue(mockGateways);

      // Act
      const result = await gatewayRepository.getAllGateways("TEST_NETWORK");

      // Assert
      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { networkCode: "TEST_NETWORK" },
        relations: ["sensors"]
      });
      expect(result).toEqual(mockGateways);
    });

    it("should return empty array when no gateways exist", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([]);

      // Act
      const result = await gatewayRepository.getAllGateways("TEST_NETWORK");

      // Assert
      expect(result).toEqual([]);
    });
  });

  describe("getGatewayByMacAddress", () => {
    it("should return gateway when found", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([mockGateway]);

      // Act
      const result = await gatewayRepository.getGatewayByMacAddress("00:11:22:33:44:55");

      // Assert
      expect(mockRepository.find).toHaveBeenCalledWith({
        where: { macAddress: "00:11:22:33:44:55" },
        relations: ["sensors", "network"],
        select: {
          macAddress: true,
          name: true,
          description: true,
          networkCode: true,
          sensors: true
        }
      });
      expect(result).toEqual(mockGateway);
    });

    it("should throw error when gateway not found", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([]);

      // Act & Assert
      await expect(
        gatewayRepository.getGatewayByMacAddress("00:11:22:33:44:55")
      ).rejects.toThrow("Gateway with MAC address '00:11:22:33:44:55' not found");
    });
  });

  describe("createGateway", () => {
    it("should create new gateway successfully", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([]);
      mockRepository.save.mockResolvedValue(mockGateway);

      // Act
      const result = await gatewayRepository.createGateway(
        "00:11:22:33:44:55",
        "Test Gateway",
        "Test Description",
        "TEST_NETWORK"
      );

      // Assert
      expect(mockRepository.save).toHaveBeenCalledWith({
        macAddress: "00:11:22:33:44:55",
        name: "Test Gateway",
        description: "Test Description",
        networkCode: "TEST_NETWORK"
      });
      expect(result).toEqual(mockGateway);
    });

    it("should throw error when gateway with same MAC already exists", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([mockGateway]);

      // Act & Assert
      await expect(
        gatewayRepository.createGateway(
          "00:11:22:33:44:55",
          "Test Gateway",
          "Test Description",
          "TEST_NETWORK"
        )
      ).rejects.toThrow("Gateway with MAC address '00:11:22:33:44:55' already exists");
    });
  });

  describe("updateGateway", () => {
    it("should update gateway successfully", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([mockGateway]);
      const updatedGateway = { ...mockGateway, name: "Updated Gateway" };
      mockRepository.save.mockResolvedValue(updatedGateway);

      // Act
      const result = await gatewayRepository.updateGateway(
        "TEST_NETWORK",
        "00:11:22:33:44:55",
        "Updated Gateway",
        undefined,
        undefined
      );

      // Assert
      expect(result).toEqual(updatedGateway);
      expect(result.name).toBe("Updated Gateway");
    });

    it("should update gateway description", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([mockGateway]);
      const updatedGateway = { 
        ...mockGateway, 
        description: "Updated Description" 
      };
      mockRepository.save.mockResolvedValue(updatedGateway);

      // Act
      const result = await gatewayRepository.updateGateway(
        "TEST_NETWORK",
        "00:11:22:33:44:55",
        undefined,
        "Updated Description",
        undefined
      );

      // Assert
      expect(result).toEqual(updatedGateway);
      expect(result.description).toBe("Updated Description");
    });

    it("should update both name and description", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([mockGateway]);
      const updatedGateway = { 
        ...mockGateway, 
        name: "Updated Gateway",
        description: "Updated Description" 
      };
      mockRepository.save.mockResolvedValue(updatedGateway);

      // Act
      const result = await gatewayRepository.updateGateway(
        "TEST_NETWORK",
        "00:11:22:33:44:55",
        "Updated Gateway",
        "Updated Description",
        undefined
      );

      // Assert
      expect(result).toEqual(updatedGateway);
      expect(result.name).toBe("Updated Gateway");
      expect(result.description).toBe("Updated Description");
    });

    it("should throw error when gateway not found", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([]);

      // Act & Assert
      await expect(
        gatewayRepository.updateGateway("TEST_NETWORK", "00:11:22:33:44:55", "New Name", undefined, undefined)
      ).rejects.toThrow("Gateway with MAC address '00:11:22:33:44:55' not found");
    });
  });

  describe("deleteGateway", () => {
    it("should delete gateway successfully", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([mockGateway]);
      mockRepository.remove.mockResolvedValue(mockGateway);

      // Act
      await gatewayRepository.deleteGateway("00:11:22:33:44:55", "TEST_NETWORK");

      // Assert
      expect(mockRepository.remove).toHaveBeenCalledWith(mockGateway);
    });

    it("should throw error when gateway not found", async () => {
      // Arrange
      mockRepository.find.mockResolvedValue([]);

      // Act & Assert
      await expect(
        gatewayRepository.deleteGateway("00:11:22:33:44:55", "TEST_NETWORK")
      ).rejects.toThrow("Gateway with MAC address '00:11:22:33:44:55' not found");
    });
  });
}); 