import request from "supertest";
import { app } from "@app";
import { generateToken } from "@services/authService";
import { beforeAllE2e, afterAllE2e, TEST_USERS } from "@test/e2e/lifecycle";
import { NetworkRepository } from "@repositories/networkRepository";
import { CONFIG } from "@config";

describe("Gateway API (e2e)", () => {
  let adminToken: string;
  let operatorToken: string;
  let viewerToken: string;
  let testNetworkCode: string;

  beforeAll(async () => {
    await beforeAllE2e();
    
    // Generate tokens for different user types
    adminToken = generateToken(TEST_USERS.admin);
    operatorToken = generateToken(TEST_USERS.operator);
    viewerToken = generateToken(TEST_USERS.viewer);

    // Create a test network
    const networkRepo = new NetworkRepository();
    testNetworkCode = "TEST_NETWORK";
    await networkRepo.create({
      code: testNetworkCode,
      name: "Test Network",
      description: "Network for E2E testing",
      gateways: []
    });
  });

  afterAll(async () => {
    await afterAllE2e();
  });

  describe("GET /networks/:networkCode/gateways", () => {
    it("should get all gateways for a network (any authenticated user)", async () => {
      const res = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("should return 401 when unauthorized", async () => {
      const res = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode));

      expect(res.status).toBe(401);
    });
  });

  describe("POST /networks/:networkCode/gateways", () => {
    const testGateway = {
      macAddress: "00:11:22:33:44:55",
      name: "Test Gateway",
      description: "Gateway for E2E testing"
    };

    it("should create gateway (admin)", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", `Bearer ${adminToken}`)
        .send(testGateway);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject(testGateway);
      expect(res.body.networkCode).toBe(testNetworkCode);
    });

    it("should create gateway (operator)", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", `Bearer ${operatorToken}`)
        .send({
          ...testGateway,
          macAddress: "AA:BB:CC:DD:EE:FF"
        });

      expect(res.status).toBe(201);
    });

    it("should return 403 when viewer tries to create", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", `Bearer ${viewerToken}`)
        .send(testGateway);

      expect(res.status).toBe(403);
    });

    it("should return 409 when creating duplicate MAC", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", `Bearer ${adminToken}`)
        .send(testGateway);

      expect(res.status).toBe(409);
    });

    it("should return 400 when macAddress is missing", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode))
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "No MAC Gateway",
          description: "Should fail"
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/MAC address is required/);
    });
  });

  describe("GET /networks/:networkCode/gateways/:gatewayMac", () => {
    it("should get gateway by MAC (any authenticated user)", async () => {
      const res = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.macAddress).toBe("00:11:22:33:44:55");
    });

    it("should return 404 for non-existent gateway", async () => {
      const res = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/FF:FF:FF:FF:FF:FF")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /networks/:networkCode/gateways/:gatewayMac", () => {
    it("should update gateway (admin)", async () => {
      const res = await request(app)
        .patch(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated Gateway",
          description: "Updated description"
        });

      expect(res.status).toBe(204);

      // Verify update
      const getRes = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(getRes.body.name).toBe("Updated Gateway");
      expect(getRes.body.description).toBe("Updated description");
    });

    it("should return 403 when viewer tries to update", async () => {
      const res = await request(app)
        .patch(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${viewerToken}`)
        .send({
          name: "Should Fail"
        });

      expect(res.status).toBe(403);
    });
  });

  describe("DELETE /networks/:networkCode/gateways/:gatewayMac", () => {
    it("should delete gateway (admin)", async () => {
      const res = await request(app)
        .delete(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(204);

      // Verify deletion
      const getRes = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(getRes.status).toBe(404);
    });

    it("should return 403 when viewer tries to delete", async () => {
      const res = await request(app)
        .delete(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetworkCode) + "/AA:BB:CC:DD:EE:FF")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(403);
    });
  });
}); 