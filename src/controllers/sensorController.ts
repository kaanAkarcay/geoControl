import { Sensor as SensorDTO } from "@dto/Sensor";
import { SensorRepository } from "@repositories/SensorRepository";
import { GatewayRepository } from "@repositories/GatewayRepository";
import { mapSensorDAOToDTO } from "@services/mapperService";
import { NotFoundError } from "@models/errors/NotFoundError";
import { ConflictError } from "@models/errors/ConflictError";
import { AppError } from "@models/errors/AppError";

export async function getAllSensors(
  gatewayMacAddress: string,
  sensorRepo: SensorRepository = new SensorRepository(),
  gatewayRepo: GatewayRepository = new GatewayRepository()
): Promise<SensorDTO[]> {
  // Verify gateway exists
  await gatewayRepo.getGatewayByMacAddress(gatewayMacAddress);

  const sensors = await sensorRepo.getSensorsByGateway(gatewayMacAddress);
  return sensors.map(mapSensorDAOToDTO);
}

export async function getSensor(
  macAddress: string,
  sensorRepo: SensorRepository = new SensorRepository()
): Promise<SensorDTO> {
  const sensorDAO = await sensorRepo.getSensorByMac(macAddress);
  return mapSensorDAOToDTO(sensorDAO);
}

export async function createSensor(
  gatewayMacAddress: string,
  macAddress: string,
  name: string,
  description: string | undefined,
  variable: string,
  unit: string,
  sensorRepo: SensorRepository = new SensorRepository(),
  gatewayRepo: GatewayRepository = new GatewayRepository()
): Promise<void> {
  if (!macAddress) {
    throw new AppError("MAC address is required", 400);
  }

  if (!name) {
    throw new AppError("Name is required", 400);
  }

  if (!variable) {
    throw new AppError("Variable is required", 400);
  }

  if (!unit) {
    throw new AppError("Unit is required", 400);
  }

  const gateway = await gatewayRepo.getGatewayByMacAddress(gatewayMacAddress);

  const existingSensor = await sensorRepo.findByMac(macAddress);
  if (existingSensor) {
    throw new ConflictError(`Sensor with MAC address ${macAddress} already exists`);
  }

  await sensorRepo.createSensor({
    macAddress,
    name,
    description,
    variable,
    unit,
    gateway,
  });
}

export async function updateSensor(
  macAddress: string,
  newMacAddress: string,
  name: string | undefined,
  description: string | undefined,
  variable: string | undefined,
  unit: string | undefined,
  sensorRepo: SensorRepository = new SensorRepository()
): Promise<void> {
  if (!macAddress) {
    throw new AppError("MAC address is required", 400);
  }

  if (!newMacAddress) {
    throw new AppError("New MAC address is required", 400);
  }

  if (name !== undefined && typeof name !== 'string') {
    throw new AppError("Name must be a string", 400);
  }

  if (description !== undefined && typeof description !== 'string') {
    throw new AppError("Description must be a string", 400);
  }

  if (variable !== undefined && typeof variable !== 'string') {
    throw new AppError("Variable must be a string", 400);
  }

  if (unit !== undefined && typeof unit !== 'string') {
    throw new AppError("Unit must be a string", 400);
  }

  const sensor = await sensorRepo.getSensorByMac(macAddress);

  if (!sensor) {
    throw new NotFoundError(`Sensor with MAC address ${macAddress} not found`);
  }

  // Check if new MAC address already exists
  if (newMacAddress !== macAddress) {
    const existingSensor = await sensorRepo.findByMac(newMacAddress);
    if (existingSensor) {
      throw new ConflictError(`Sensor with MAC address ${newMacAddress} already exists`);
    }
  }

  // Update sensor fields
  sensor.macAddress = newMacAddress;
  if (name !== undefined) sensor.name = name;
  if (description !== undefined) sensor.description = description;
  if (variable !== undefined) sensor.variable = variable;
  if (unit !== undefined) sensor.unit = unit;

  await sensorRepo.updateSensor(sensor, macAddress);
}

export async function deleteSensor(
  macAddress: string,
  sensorRepo: SensorRepository = new SensorRepository()
): Promise<void> {
  await sensorRepo.deleteSensor(macAddress);
}
