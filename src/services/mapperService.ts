import { Token as TokenDTO } from "@dto/Token";
import { User as UserDTO } from "@dto/User";
import { UserDAO } from "@models/dao/UserDAO";
import { ErrorDTO } from "@models/dto/ErrorDTO";
import { UserType } from "@models/UserType";
import { SensorDAO } from "@dao/SensorDAO";
import { Sensor as SensorDTO } from "@dto/Sensor";
import { NetworkDAO } from "@models/dao/NetworkDAO";
import { Network as NetworkDTO } from "@models/dto/Network";
import { GatewayDAO } from "@models/dao/GatewayDAO";
import { Gateway as GatewayDTO } from "@models/dto/Gateway";

export function mapSensorDAOToDTO(dao: SensorDAO): SensorDTO {
  return {
    macAddress: dao.macAddress,
    name: dao.name,
    description: dao.description,
    variable: dao.variable,
    unit: dao.unit
  };
}

export function createErrorDTO(
  code: number,
  message?: string,
  name?: string
): ErrorDTO {
  return removeNullAttributes({
    code,
    name,
    message
  }) as ErrorDTO;
}

export function createTokenDTO(token: string): TokenDTO {
  return removeNullAttributes({
    token: token
  }) as TokenDTO;
}

export function createUserDTO(
  username: string,
  type: UserType,
  password?: string
): UserDTO {
  return removeNullAttributes({
    username,
    type,
    password
  }) as UserDTO;
}

export function mapUserDAOToDTO(userDAO: UserDAO): UserDTO {
  return createUserDTO(userDAO.username, userDAO.type);
}

export function mapGatewayDAOToDTO(dao: GatewayDAO): GatewayDTO {
  return {
    macAddress: dao.macAddress,
    name: dao.name,
    description: dao.description,
    networkCode: dao.networkCode,
    sensors: dao.sensors?.map(mapSensorDAOToDTO)
  };
}

export function mapNetworkDAOToDTO(dao: NetworkDAO): NetworkDTO {
  return {
    code: dao.code,
    name: dao.name,
    description: dao.description,
    gateways: dao.gateways?.map(mapGatewayDAOToDTO)
  };
}

function removeNullAttributes<T>(dto: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(dto).filter(
      ([_, value]) =>
        value !== null &&
        value !== undefined &&
        (!Array.isArray(value) || value.length > 0)
    )
  ) as Partial<T>;
}
