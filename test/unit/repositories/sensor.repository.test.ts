import { SensorRepository } from "@repositories/SensorRepository";
import { AppDataSource } from "@database";
import { SensorDAO } from "@dao/SensorDAO";
import { GatewayDAO } from "@dao/GatewayDAO";

jest.mock("@database", () => ({
  AppDataSource: {
    getRepository: jest.fn(),
    manager: {
      transaction: jest.fn()
    }
  }
}));

describe("SensorRepository", () => {
  let sensorRepository: SensorRepository;
  let mockRepository: any;

  const mockGateway: GatewayDAO = {
    macAddress: "11:22:33:44:55:66"
  } as GatewayDAO;

  const mockSensor: SensorDAO = {
    macAddress: "00:11:22:33:44:55",
    name: "Pressure",
    variable: "pressure",
    unit: "bar",
    gateway: mockGateway
  } as SensorDAO;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRepository = {
      find: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
      createQueryBuilder: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      execute: jest.fn()
    };

    (AppDataSource.getRepository as jest.Mock).mockReturnValue(mockRepository);
    (AppDataSource.manager.transaction as jest.Mock).mockImplementation(async (callback) => {
      return callback(mockRepository);
    });

    sensorRepository = new SensorRepository();
  });

  describe("getAllSensors", () => {
    it("should return array of sensors", async () => {
      mockRepository.find.mockResolvedValue([mockSensor]);

      const sensors = await sensorRepository.getAllSensors();

      expect(mockRepository.find).toHaveBeenCalled();
      expect(sensors).toEqual([mockSensor]);
    });

    it("should return empty array if no sensors", async () => {
      mockRepository.find.mockResolvedValue([]);

      const sensors = await sensorRepository.getAllSensors();

      expect(sensors).toEqual([]);
    });
  });

  describe("getSensorByMacAddress", () => {
    it("should return sensor when found", async () => {
      mockRepository.find.mockResolvedValue([mockSensor]);

      const result = await sensorRepository.getSensorByMac("00:11:22:33:44:55");

      expect(mockRepository.find).toHaveBeenCalledWith({ where: { macAddress: "00:11:22:33:44:55" }, relations: ["gateway"] });
      expect(result).toEqual(mockSensor);
    });

    it("should throw error when sensor not found", async () => {
      mockRepository.find.mockResolvedValue([]);

      await expect(sensorRepository.getSensorByMac("00:11:22:33:44:55"))
        .rejects.toThrow("Sensor with MAC address '00:11:22:33:44:55' not found");
    });
  });

  describe("createSensor", () => {
    it("should save sensor successfully", async () => {
      mockRepository.find.mockResolvedValue([]);
      mockRepository.save.mockResolvedValue(mockSensor);

      const sensorToCreate: Partial<SensorDAO> & { gateway: GatewayDAO } = {
        macAddress: "00:11:22:33:44:55",
        name: "Pressure",
        variable: "pressure",
        unit: "bar",
        gateway: mockGateway
      };

      const result = await sensorRepository.createSensor(sensorToCreate);

      expect(mockRepository.find).toHaveBeenCalledWith({ where: { macAddress: sensorToCreate.macAddress } });
      expect(mockRepository.save).toHaveBeenCalledWith(sensorToCreate);
      expect(result).toEqual(mockSensor);
    });

    it("should throw error if sensor with same MAC exists", async () => {
      mockRepository.find.mockResolvedValue([mockSensor]);

      const sensorToCreate = {
        macAddress: "00:11:22:33:44:55",
        gateway: mockGateway
      } as Partial<SensorDAO> & { gateway: GatewayDAO };

      await expect(sensorRepository.createSensor(sensorToCreate))
        .rejects.toThrow("Sensor with MAC address '00:11:22:33:44:55' already exists");
    });
  });

  describe("updateSensor", () => {
    it("should update sensor successfully", async () => {
      mockRepository.save.mockResolvedValue({ ...mockSensor, name: "Updated Pressure" });

      const updatedSensor = { ...mockSensor, name: "Updated Pressure" };

      const result = await sensorRepository.updateSensor(updatedSensor);

      expect(mockRepository.save).toHaveBeenCalledWith(updatedSensor);
      expect(result.name).toBe("Updated Pressure");
    });
  });

  describe("deleteSensor", () => {
    it("should delete sensor successfully", async () => {
      mockRepository.find.mockResolvedValue([mockSensor]);
      mockRepository.remove.mockResolvedValue(mockSensor);

      await sensorRepository.deleteSensor("00:11:22:33:44:55");

      expect(mockRepository.find).toHaveBeenCalledWith({ where: { macAddress: "00:11:22:33:44:55" }, relations: ["gateway"] });
      expect(mockRepository.remove).toHaveBeenCalledWith(mockSensor);
    });

    it("should throw error if sensor to delete not found", async () => {
      mockRepository.find.mockResolvedValue([]);

      await expect(sensorRepository.deleteSensor("00:11:22:33:44:55"))
        .rejects.toThrow("Sensor with MAC address '00:11:22:33:44:55' not found");
    });
  });
});
