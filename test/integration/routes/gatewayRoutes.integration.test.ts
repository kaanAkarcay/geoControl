import request from "supertest";
import { app } from "@app";
import * as authService from "@services/authService";
import * as gatewayController from "@controllers/gatewayController";
import { UserType } from "@models/UserType";
import { Gateway as GatewayDTO } from "@dto/Gateway";
import { UnauthorizedError } from "@models/errors/UnauthorizedError";
import { InsufficientRightsError } from "@models/errors/InsufficientRightsError";
import { CONFIG } from "@config";

jest.mock("@services/authService");
jest.mock("@controllers/gatewayController");

describe("GatewayRoutes integration", () => {
  const testNetworkCode = "TEST_NETWORK";
  const testGatewayMac = "00:11:22:33:44:55";
  const token = "Bearer faketoken";

  const mockGateway: GatewayDTO = {
    macAddress: testGatewayMac,
    name: "Test Gateway",
    description: "Test Description",
    networkCode: testNetworkCode
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /api/v1/networks/:networkCode/gateways", () => {
    it("should get all gateways", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue(undefined);
      (gatewayController.getAllGateways as jest.Mock).mockResolvedValue([mockGateway]);

      const response = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([mockGateway]);
      expect(authService.processToken).toHaveBeenCalledWith(token, []);
      expect(gatewayController.getAllGateways).toHaveBeenCalledWith(testNetworkCode);
    });

    it("should return 401 when unauthorized", async () => {
      (authService.processToken as jest.Mock).mockImplementation(() => {
        throw new UnauthorizedError("Unauthorized: No token provided");
      });

      const response = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", "Bearer invalid");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("POST /api/v1/networks/:networkCode/gateways", () => {
    it("should create gateway with admin/operator role", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue(undefined);
      (gatewayController.createGateway as jest.Mock).mockResolvedValue(mockGateway);

      const response = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", token)
        .send(mockGateway);

      expect(response.status).toBe(201);
      expect(response.body).toEqual(mockGateway);
      expect(authService.processToken).toHaveBeenCalledWith(token, [UserType.Admin, UserType.Operator]);
      expect(gatewayController.createGateway).toHaveBeenCalledWith(testNetworkCode, mockGateway);
    });

    it("should return 403 when viewer tries to create", async () => {
      (authService.processToken as jest.Mock).mockImplementation(() => {
        throw new InsufficientRightsError("Forbidden: Insufficient rights");
      });

      const response = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", token)
        .send(mockGateway);

      expect(response.status).toBe(403);
      expect(response.body.message).toMatch(/Insufficient rights/);
    });
  });

  describe("GET /api/v1/networks/:networkCode/gateways/:gatewayMac", () => {
    it("should get gateway by MAC address", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue(undefined);
      (gatewayController.getGateway as jest.Mock).mockResolvedValue(mockGateway);

      const response = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + `/${testGatewayMac}`)
        .set("Authorization", token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockGateway);
      expect(authService.processToken).toHaveBeenCalledWith(token, []);
      expect(gatewayController.getGateway).toHaveBeenCalledWith(testGatewayMac, testNetworkCode);
    });

    it("should return 401 when unauthorized", async () => {
      (authService.processToken as jest.Mock).mockImplementation(() => {
        throw new UnauthorizedError("Unauthorized: No token provided");
      });

      const response = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + `/${testGatewayMac}`)
        .set("Authorization", "Bearer invalid");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("PATCH /api/v1/networks/:networkCode/gateways/:gatewayMac", () => {
    it("should update gateway with admin/operator role", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue(undefined);
      (gatewayController.updateGateway as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .patch(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + `/${testGatewayMac}`)
        .set("Authorization", token)
        .send({ name: "Updated Gateway" });

      expect(response.status).toBe(204);
      expect(authService.processToken).toHaveBeenCalledWith(token, [UserType.Admin, UserType.Operator]);
      expect(gatewayController.updateGateway).toHaveBeenCalledWith(testNetworkCode, testGatewayMac, { name: "Updated Gateway" });
    });

    it("should return 403 when viewer tries to update", async () => {
      (authService.processToken as jest.Mock).mockImplementation(() => {
        throw new InsufficientRightsError("Forbidden: Insufficient rights");
      });

      const response = await request(app)
        .patch(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + `/${testGatewayMac}`)
        .set("Authorization", token)
        .send({ name: "Updated Gateway" });

      expect(response.status).toBe(403);
      expect(response.body.message).toMatch(/Insufficient rights/);
    });
  });

  describe("DELETE /api/v1/networks/:networkCode/gateways/:gatewayMac", () => {
    it("should delete gateway with admin/operator role", async () => {
      (authService.processToken as jest.Mock).mockResolvedValue(undefined);
      (gatewayController.deleteGateway as jest.Mock).mockResolvedValue(undefined);

      const response = await request(app)
        .delete(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + `/${testGatewayMac}`)
        .set("Authorization", token);

      expect(response.status).toBe(204);
      expect(authService.processToken).toHaveBeenCalledWith(token, [UserType.Admin, UserType.Operator]);
      expect(gatewayController.deleteGateway).toHaveBeenCalledWith(testNetworkCode, testGatewayMac);
    });

    it("should return 403 when viewer tries to delete", async () => {
      (authService.processToken as jest.Mock).mockImplementation(() => {
        throw new InsufficientRightsError("Forbidden: Insufficient rights");
      });

      const response = await request(app)
        .delete(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + `/${testGatewayMac}`)
        .set("Authorization", token);

      expect(response.status).toBe(403);
      expect(response.body.message).toMatch(/Insufficient rights/);
    });
  });
}); 