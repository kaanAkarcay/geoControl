import * as sensorController from "@controllers/sensorController";
import { SensorRepository } from "@repositories/SensorRepository";
import { GatewayRepository } from "@repositories/GatewayRepository";

describe("SensorController", () => {
  const mockGatewayMac = "11:22:33:44:55:66";
  const mockSensorMac = "00:11:22:33:44:55";

  const sensorData = {
    macAddress: mockSensorMac,
    name: "Test Sensor",
    description: "Test Desc",
    variable: "temperature",
    unit: "Celsius"
  };

  const mockNetwork = {
    code: "MockNetworkCode123",
    name: "Mock Network",
    description: "Mock Network Description",
    gateways: []
  };

  const mockGateway = {
    macAddress: mockGatewayMac,
    name: "Mock Gateway",
    description: "Mock Gateway Description",
    network: mockNetwork,
    networkCode: mockNetwork.code,
    sensors: []
  };

  let sensorRepositoryMock: jest.Mocked<SensorRepository>;
  let gatewayRepositoryMock: jest.Mocked<GatewayRepository>;

  beforeEach(() => {
    sensorRepositoryMock = {
      createSensor: jest.fn(),
      findByMac: jest.fn(),
      getSensorByMac: jest.fn(),
      getSensorsByGateway: jest.fn(),
      updateSensor: jest.fn(),
      deleteSensor: jest.fn(),
    } as any;

    gatewayRepositoryMock = {
      getGatewayByMacAddress: jest.fn(),
    } as any;
  });

  it("createSensor should call repositories correctly", async () => {
    gatewayRepositoryMock.getGatewayByMacAddress.mockResolvedValue(mockGateway);
    sensorRepositoryMock.findByMac.mockResolvedValue(null);
    sensorRepositoryMock.createSensor.mockResolvedValue(undefined);

    await sensorController.createSensor(
      mockGatewayMac,
      sensorData.macAddress,
      sensorData.name,
      sensorData.description,
      sensorData.variable,
      sensorData.unit,
      sensorRepositoryMock,
      gatewayRepositoryMock
    );

    expect(gatewayRepositoryMock.getGatewayByMacAddress).toHaveBeenCalledWith(mockGatewayMac);
    expect(sensorRepositoryMock.createSensor).toHaveBeenCalledWith(
      expect.objectContaining({
        macAddress: mockSensorMac,
        gateway: mockGateway
      })
    );
  });

  it("getSensor should return mapped sensor", async () => {
    sensorRepositoryMock.getSensorByMac.mockResolvedValue(sensorData as any);

    const result = await sensorController.getSensor(
      mockSensorMac,
      sensorRepositoryMock
    );

    expect(result.macAddress).toBe(mockSensorMac);
  });

  it("getAllSensors should return sensor list", async () => {
    gatewayRepositoryMock.getGatewayByMacAddress.mockResolvedValue(mockGateway);
    sensorRepositoryMock.getSensorsByGateway.mockResolvedValue([sensorData as any]);

    const result = await sensorController.getAllSensors(
      mockGatewayMac,
      sensorRepositoryMock,
      gatewayRepositoryMock
    );

    expect(result).toHaveLength(1);
    expect(result[0].macAddress).toBe(mockSensorMac);
  });

  it("updateSensor should call repository", async () => {
    const existingSensor = {
      macAddress: mockSensorMac,
      name: "Old Name",
      description: "Old Desc",
    } as any;

    sensorRepositoryMock.getSensorByMac.mockResolvedValue(existingSensor);
    sensorRepositoryMock.updateSensor.mockResolvedValue(undefined);

    const newName = "Updated Name";
    const newDescription = "Updated Desc";

    await sensorController.updateSensor(
      mockSensorMac,
      mockSensorMac,
      newName,
      newDescription,
      undefined,
      undefined,
      sensorRepositoryMock
    );

    expect(sensorRepositoryMock.updateSensor).toHaveBeenCalledWith(
      expect.objectContaining({
        macAddress: mockSensorMac,
        name: newName,
        description: newDescription
      }),
      mockSensorMac
    );
  });

  it("deleteSensor should call repository", async () => {
    sensorRepositoryMock.deleteSensor.mockResolvedValue(undefined);

    await sensorController.deleteSensor(
      mockSensorMac,
      sensorRepositoryMock
    );

    expect(sensorRepositoryMock.deleteSensor).toHaveBeenCalledWith(mockSensorMac);
  });
});
