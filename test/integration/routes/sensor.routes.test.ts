import request from "supertest";
import { app } from "@app";
import * as authService from "@services/authService";
import * as sensorController from "@controllers/sensorController";
import { UserType } from "@models/UserType";
import { CONFIG } from "@config";
import { Sensor as SensorDTO } from "@dto/Sensor";
import { UnauthorizedError } from "@models/errors/UnauthorizedError";
import { InsufficientRightsError } from "@models/errors/InsufficientRightsError";
import { NetworkRepository } from "@repositories/networkRepository";
import { GatewayRepository } from "@repositories/GatewayRepository";

jest.mock("@services/authService");
jest.mock("@controllers/sensorController");
jest.mock("@repositories/networkRepository");
jest.mock("@repositories/GatewayRepository");

describe("SensorRoutes integration", () => {
  const testNetworkCode = "TEST_NETWORK";
  const gatewayMac = "11:22:33:44:55:66";
  const sensorMac = "00:11:22:33:44:55";
  const token = "Bearer faketoken";

  const mockSensor: SensorDTO = {
    macAddress: sensorMac,
    name: "Test Sensor",
    description: "Testing",
    variable: "temperature",
    unit: "Celsius"
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (NetworkRepository.prototype.findByCode as jest.Mock).mockResolvedValue({ code: testNetworkCode });
    (GatewayRepository.prototype.getGatewayByMacAddress as jest.Mock).mockResolvedValue({ 
      macAddress: gatewayMac,
      networkCode: testNetworkCode
    });
    (sensorController.getAllSensors as jest.Mock).mockResolvedValue([mockSensor]);
    (sensorController.getSensor as jest.Mock).mockResolvedValue(mockSensor);
    (sensorController.createSensor as jest.Mock).mockResolvedValue(undefined);
    (sensorController.updateSensor as jest.Mock).mockResolvedValue(undefined);
    (sensorController.deleteSensor as jest.Mock).mockResolvedValue(undefined);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /api/v1/networks/:networkCode/gateways/:gatewayMac/sensors", () => {
    it("should return 200 with sensors", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .get(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([mockSensor]);
    });

    it("should return 401 if not authorized", async () => {
      (authService.processToken as jest.Mock).mockImplementation(() => {
        throw new UnauthorizedError("Unauthorized");
      });

      const response = await request(app)
        .get(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", "Bearer invalid");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("POST /api/v1/networks/:networkCode/gateways/:gatewayMac/sensors", () => {
    it("should create a sensor (Admin/Operator)", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue({ type: UserType.Operator });

      const response = await request(app)
        .post(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", token)
        .send(mockSensor);

      expect(response.status).toBe(201);
      expect(sensorController.createSensor).toHaveBeenCalled();
    });

    it("should return 403 if viewer tries to create", async () => {
      (authService.processToken as jest.Mock).mockImplementation(() => {
        throw new InsufficientRightsError("Forbidden: Viewer cannot create");
      });

      const response = await request(app)
        .post(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", token)
        .send(mockSensor);

      expect(response.status).toBe(403);
      expect(response.body.message).toMatch(/Forbidden/);
    });
  });

  describe("GET /api/v1/networks/:networkCode/gateways/:gatewayMac/sensors/:sensorMac", () => {
    it("should return a sensor", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .get(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/${sensorMac}`)
        .set("Authorization", token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockSensor);
    });
  });

  describe("PATCH /api/v1/networks/:networkCode/gateways/:gatewayMac/sensors/:sensorMac", () => {
    it("should update a sensor", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue({ type: UserType.Admin });

      const response = await request(app)
        .patch(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/${sensorMac}`)
        .set("Authorization", token)
        .send({ 
          name: "Updated Sensor", 
          description: "Updated desc",
          macAddress: sensorMac 
        });

      expect(response.status).toBe(204);
    });
  });

  describe("DELETE /api/v1/networks/:networkCode/gateways/:gatewayMac/sensors/:sensorMac", () => {
    it("should delete a sensor", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue({ type: UserType.Admin });

      const response = await request(app)
        .delete(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/${sensorMac}`)
        .set("Authorization", token);

      expect(response.status).toBe(204);
    });
  });
});
