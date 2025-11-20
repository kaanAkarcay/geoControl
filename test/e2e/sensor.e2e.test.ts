import request from "supertest";
import { app } from "@app";
import { generateToken } from "@services/authService";
import { beforeAllE2e, afterAllE2e, TEST_USERS } from "@test/e2e/lifecycle";
import { GatewayRepository } from "@repositories/GatewayRepository";
import { NetworkRepository } from "@repositories/networkRepository";
import { CONFIG } from "@config";

describe("Sensor API (e2e)", () => {
  let adminToken: string;
  let operatorToken: string;
  let viewerToken: string;
  let testNetworkCode = "SENSOR_NET";
  let gatewayMac = "11:22:33:44:55:66";
  let sensorMac = "00:11:22:33:44:55";

  beforeAll(async () => {
    await beforeAllE2e();

    adminToken = generateToken(TEST_USERS.admin);
    operatorToken = generateToken(TEST_USERS.operator);
    viewerToken = generateToken(TEST_USERS.viewer);

    const networkRepo = new NetworkRepository();
    await networkRepo.create({
      code: testNetworkCode,
      name: "Sensor Network",
      description: "Used in sensor E2E test",
      gateways: []
    });

    const gatewayRepo = new GatewayRepository();
    await gatewayRepo.createGateway(
      gatewayMac,
      "Gateway for Sensors",
      "Testing sensors",
      testNetworkCode
    );
  });

  afterAll(async () => {
    await afterAllE2e();
  });

  const sensorPayload = {
    macAddress: sensorMac,
    name: "Test Sensor",
    description: "E2E Sensor",
    variable: "temperature",
    unit: "Celsius"
  };

  describe("GET /gateways/:networkCode/:gatewayMac/sensors", () => {
    it("should return 200 for any authenticated user", async () => {
      const res = await request(app)
        .get(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("should return 401 for unauthenticated request", async () => {
      const res = await request(app)
        .get(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac));
      expect(res.status).toBe(401);
    });
  });

  describe("POST /gateways/:networkCode/:gatewayMac/sensors", () => {
    it("should create sensor with operator", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", `Bearer ${operatorToken}`)
        .send(sensorPayload);

      expect(res.status).toBe(201);
    });

    it("should return 409 when duplicate MAC", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", `Bearer ${adminToken}`)
        .send(sensorPayload);

      expect(res.status).toBe(409);
    });

    it("should return 403 for viewer", async () => {
      const res = await request(app)
        .post(CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac))
        .set("Authorization", `Bearer ${viewerToken}`)
        .send({
          ...sensorPayload,
          macAddress: "AA:BB:CC:DD:EE:FF"
        });

      expect(res.status).toBe(403);
    });
  });

  describe("GET /gateways/:networkCode/:gatewayMac/sensors/:sensorMac", () => {
    it("should get existing sensor", async () => {
      const res = await request(app)
        .get(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/${sensorMac}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.macAddress).toBe(sensorMac);
    });

    it("should return 404 for non-existent sensor", async () => {
      const res = await request(app)
        .get(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/FF:FF:FF:FF:FF:FF`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /gateways/:networkCode/:gatewayMac/sensors/:sensorMac", () => {
    it("should update sensor (admin)", async () => {
      const res = await request(app)
        .patch(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/${sensorMac}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated Sensor",
          description: "Updated via test",
          macAddress: sensorMac
        });

      expect(res.status).toBe(204);
    });

    it("should return 403 for viewer", async () => {
      const res = await request(app)
        .patch(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/${sensorMac}`)
        .set("Authorization", `Bearer ${viewerToken}`)
        .send({ name: "Fail" });

      expect(res.status).toBe(403);
    });
  });

  describe("DELETE /gateways/:networkCode/:gatewayMac/sensors/:sensorMac", () => {
    it("should delete sensor (admin)", async () => {
      const res = await request(app)
        .delete(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/${sensorMac}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
    });

    it("should return 403 for viewer", async () => {
      const res = await request(app)
        .delete(`${CONFIG.ROUTES.V1_SENSORS.replace(":networkCode", testNetworkCode).replace(":gatewayMac", gatewayMac)}/AA:BB:CC:DD:EE:FF`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(403);
    });
  });
});
