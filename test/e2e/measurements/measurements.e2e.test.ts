import request from "supertest";
import { app } from "@app";
import { AppDataSource } from "@database";
import { NetworkDAO } from "@dao/NetworkDAO";
import { GatewayDAO } from "@dao/GatewayDAO";
import { SensorDAO } from "@dao/SensorDAO";
import { MeasurementDAO } from "@models/dao/MeasurementDAO";
import { beforeAllE2e, afterAllE2e } from "@test/e2e/lifecycle";
import * as authService from "@services/authService";
import { CONFIG } from "@config";
import { UnauthorizedError } from "@models/errors/UnauthorizedError";
import { InsufficientRightsError } from "@models/errors/InsufficientRightsError";

jest.mock("@services/authService");

describe("Measurements API (e2e)", () => {
  const adminToken = "Bearer admin-token";
  const viewerToken = "Bearer viewer-token";
  const testNetworkCode = "TEST_NETWORK";
  const testGatewayMac = "00:11:22:33:44:55";
  const testSensorMac = "AA:BB:CC:DD:EE:FF";
  const measurement = {
    value: 21.5,
    createdAt: "2025-01-18T15:00:00.000Z"
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (authService.processToken as jest.Mock).mockImplementation((token, allowedRoles = []) => {
      if (!token) {
        throw new UnauthorizedError("Unauthorized: No token provided");
      }
      if (token === adminToken) {
        if (allowedRoles.length === 0 || allowedRoles.includes("admin")) {
          return Promise.resolve();
        }
        throw new InsufficientRightsError("Forbidden: Insufficient rights");
      }
      if (token === viewerToken) {
        if (allowedRoles.length === 0) {
          return Promise.resolve();
        }
        throw new InsufficientRightsError("Forbidden: Insufficient rights");
      }
      throw new UnauthorizedError("Invalid token");
    });
  });

  beforeAll(async () => {
    await beforeAllE2e();

    // Create test network
    const networkRepo = AppDataSource.getRepository(NetworkDAO);
    const network = await networkRepo.save({
      code: testNetworkCode,
      name: "Test Network",
      description: "Test Network Description"
    });

    // Create test gateway
    const gatewayRepo = AppDataSource.getRepository(GatewayDAO);
    const gateway = await gatewayRepo.save({
      macAddress: testGatewayMac,
      name: "Test Gateway",
      description: "Test Gateway Description",
      network
    });

    // Create test sensor
    const sensorRepo = AppDataSource.getRepository(SensorDAO);
    const sensor = await sensorRepo.save({
      macAddress: testSensorMac,
      name: "Test Sensor",
      description: "Test Description",
      variable: "temperature",
      unit: "C",
      gateway
    });

    // Create initial test measurements
    const measurementRepo = AppDataSource.getRepository(MeasurementDAO);
    await measurementRepo.save([{
      sensor,
      value: measurement.value,
      createdAt: new Date(measurement.createdAt),
      isOutlier: false,
      sensorMacAddress: testSensorMac
    }]);
  });

  afterAll(async () => {
    // Clean up test data in reverse order
    const measurementRepo = AppDataSource.getRepository(MeasurementDAO);
    await measurementRepo.delete({ sensorMacAddress: testSensorMac });

    const sensorRepo = AppDataSource.getRepository(SensorDAO);
    await sensorRepo.delete({ macAddress: testSensorMac });

    const gatewayRepo = AppDataSource.getRepository(GatewayDAO);
    await gatewayRepo.delete({ macAddress: testGatewayMac });

    const networkRepo = AppDataSource.getRepository(NetworkDAO);
    await networkRepo.delete({ code: testNetworkCode });

    await afterAllE2e();
  });

  describe("POST /measurements", () => {
    it("should store measurement (admin/operator)", async () => {
      const res = await request(app)
        .post(`${CONFIG.ROUTES.V1_SENSORS}/${testSensorMac}/measurements`.replace(":networkCode", testNetworkCode).replace(":gatewayMac", testGatewayMac))
        .set("Authorization", adminToken)
        .send([measurement]);

      expect(res.status).toBe(201);
      expect(res.body[0]).toMatchObject({
        value: measurement.value,
        createdAt: measurement.createdAt,
        isOutlier: false
      });
    });

    it("should reject measurement from viewer", async () => {
      const res = await request(app)
        .post(`${CONFIG.ROUTES.V1_SENSORS}/${testSensorMac}/measurements`.replace(":networkCode", testNetworkCode).replace(":gatewayMac", testGatewayMac))
        .set("Authorization", viewerToken)
        .send([measurement]);

      expect(res.status).toBe(403);
      expect(res.body).toMatchObject({
        code: 403,
        name: "InsufficientRightsError",
        message: "Forbidden: Insufficient rights"
      });
    });

    it("should reject unauthorized request", async () => {
      const res = await request(app)
        .post(`${CONFIG.ROUTES.V1_SENSORS}/${testSensorMac}/measurements`.replace(":networkCode", testNetworkCode).replace(":gatewayMac", testGatewayMac))
        .send([measurement]);

      expect(res.status).toBe(401);
      expect(res.body).toMatchObject({
        code: 401,
        name: "UnauthorizedError",
        message: "Unauthorized: No token provided"
      });
    });
  });

  describe("GET /measurements", () => {
    it("should get sensor measurements (any authenticated user)", async () => {
      const res = await request(app)
        .get(`${CONFIG.ROUTES.V1_SENSORS}/${testSensorMac}/measurements`.replace(":networkCode", testNetworkCode).replace(":gatewayMac", testGatewayMac))
        .set("Authorization", viewerToken);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        sensorMacAddress: testSensorMac,
        measurements: expect.arrayContaining([
          expect.objectContaining({
            value: measurement.value,
            createdAt: measurement.createdAt,
            isOutlier: false
          })
        ])
      });
    });

    it("should get network measurements (any authenticated user)", async () => {
      const res = await request(app)
        .get(`${CONFIG.ROUTES.V1_NETWORKS}/${testNetworkCode}/measurements`)
        .set("Authorization", viewerToken);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toMatchObject({
        sensorMacAddress: testSensorMac,
        measurements: expect.arrayContaining([
          expect.objectContaining({
            value: measurement.value,
            createdAt: measurement.createdAt,
            isOutlier: false
          })
        ])
      });
    });

    it("should get measurements with date range", async () => {
      const startDate = "2025-01-18T00:00:00.000Z";
      const endDate = "2025-01-19T00:00:00.000Z";

      const res = await request(app)
        .get(`${CONFIG.ROUTES.V1_NETWORKS}/${testNetworkCode}/measurements`)
        .query({ startDate, endDate })
        .set("Authorization", viewerToken);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toMatchObject({
        sensorMacAddress: testSensorMac,
        measurements: expect.arrayContaining([
          expect.objectContaining({
            value: measurement.value,
            createdAt: measurement.createdAt,
            isOutlier: false
          })
        ])
      });
    });
  });

  describe("GET /stats", () => {
    it("should get network stats (any authenticated user)", async () => {
      const res = await request(app)
        .get(`${CONFIG.ROUTES.V1_NETWORKS}/${testNetworkCode}/stats`)
        .set("Authorization", viewerToken);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toMatchObject({
        sensorMacAddress: testSensorMac,
        stats: expect.objectContaining({
          mean: expect.any(Number),
          variance: expect.any(Number),
          upperThreshold: expect.any(Number),
          lowerThreshold: expect.any(Number)
        })
      });
      expect(res.body[0].measurements).toBeUndefined();
    });
  });
});
