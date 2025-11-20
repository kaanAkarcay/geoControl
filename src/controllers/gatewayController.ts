import { GatewayRepository } from "@repositories/GatewayRepository";
import { Gateway as GatewayDTO } from "@dto/Gateway";
import { mapGatewayDAOToDTO } from "@services/mapperService";
import { NotFoundError } from "@models/errors/NotFoundError";
import { ConflictError } from "@models/errors/ConflictError";
import { AppError } from "@models/errors/AppError";

const gatewayRepository = new GatewayRepository();

export async function getAllGateways(networkCode: string): Promise<GatewayDTO[]> {
  const gateways = await gatewayRepository.getAllGateways(networkCode);
  return gateways.map(gateway => mapGatewayDAOToDTO(gateway));
}

export async function getGateway(macAddress: string, networkCode: string): Promise<GatewayDTO> {
  const gateway = await gatewayRepository.getGatewayByMacAddress(macAddress, networkCode);
  return mapGatewayDAOToDTO(gateway);
}

export async function createGateway(networkCode: string, data: { macAddress: string; name: string; description?: string }): Promise<GatewayDTO> {
  if (!data.macAddress) {
    throw new AppError("MAC address is required", 400);
  }

  const gateway = await gatewayRepository.createGateway(
    data.macAddress,
    data.name,
    data.description,
    networkCode
  );
  return mapGatewayDAOToDTO(gateway);
}

export async function updateGateway(
  networkCode: string,
  macAddress: string,
  data: { name?: string; description?: string; macAddress?: string }
): Promise<void> {
  if (data.name !== undefined && typeof data.name !== 'string') {
    throw new AppError("Name must be a string", 400);
  }
  if (data.description !== undefined && typeof data.description !== 'string') {
    throw new AppError("Description must be a string", 400);
  }

  await gatewayRepository.updateGateway(
    networkCode,
    macAddress,
    data.name,
    data.description,
    data.macAddress
  );
}

export async function deleteGateway(networkCode: string, macAddress: string): Promise<void> {
  await gatewayRepository.deleteGateway(macAddress, networkCode);
} 