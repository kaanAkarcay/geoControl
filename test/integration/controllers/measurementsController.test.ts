import { Request, Response, NextFunction } from "express";
import { MeasurementRepository } from "@repositories/MeasurementRepository";
import { MeasurementDAO } from "@models/dao/MeasurementDAO";
import { SensorDAO } from "@dao/SensorDAO";
import { GatewayDAO } from "@dao/GatewayDAO";
import { NetworkDAO } from "@dao/NetworkDAO";
import { beforeAllE2e, afterAllE2e } from "@test/e2e/lifecycle";
import { AppDataSource } from "@database";

describe("MeasurementRepository Integration", () => {
  let repository: MeasurementRepository;

  const testSensorMac = "AA:BB:CC:DD:EE:FF";
  const testGatewayMac = "11:22:33:44:55:66";
  const testNetworkCode = "TEST_NETWORK";
  const testMeasurements = [
    {
      sensorMacAddress: testSensorMac,
      value: 21.5,
      createdAt: new Date("2025-01-18T15:00:00.000Z"),
      isOutlier: false
    },
    {
      sensorMacAddress: testSensorMac,
      value: 22.0,
      createdAt: new Date("2025-01-18T15:10:00.000Z"),
      isOutlier: false
    }
  ];

  beforeAll(async () => {
    await beforeAllE2e();
    repository = new MeasurementRepository();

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

    // Create test measurements
    const measurementRepo = AppDataSource.getRepository(MeasurementDAO);
    await measurementRepo.save(testMeasurements.map(m => ({
      ...m,
      sensor
    })));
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

  describe("addMeasurements", () => {
    it("should add measurements successfully", async () => {
      const newMeasurements = [{
        value: 21.5,
        createdAt: new Date("2025-01-18T15:00:00.000Z")
      }];

      const result = await repository.addMeasurements(newMeasurements.map(m => ({
        ...m,
        sensorMacAddress: testSensorMac
      })));

      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toMatchObject({
        value: 21.5,
        isOutlier: expect.any(Boolean)
      });
      expect(result[0].createdAt).toEqual(newMeasurements[0].createdAt);
    });
  });

  describe("getMeasurementsBySensorMacAddress", () => {
    it("should get measurements with stats", async () => {
      const startDate = new Date("2025-01-18T00:00:00.000Z");
      const endDate = new Date("2025-01-19T00:00:00.000Z");

      const result = await repository.getMeasurementsBySensorMacAddress(
        testSensorMac,
        startDate,
        endDate
      );

      expect(result).toMatchObject({
        sensorMacAddress: testSensorMac,
        measurements: expect.arrayContaining([
          expect.objectContaining({
            value: expect.any(Number),
            createdAt: expect.any(Date),
            isOutlier: expect.any(Boolean)
          })
        ]),
        stats: expect.objectContaining({
          mean: expect.any(Number),
          variance: expect.any(Number),
          upperThreshold: expect.any(Number),
          lowerThreshold: expect.any(Number)
        })
      });

      if (startDate && endDate) {
        expect(result.stats?.startDate).toEqual(startDate);
        expect(result.stats?.endDate).toEqual(endDate);
      }
    });
  });

  describe("getMeasurementsByNetwork", () => {
    it("should get measurements for all sensors in network", async () => {
      const startDate = new Date("2025-01-18T00:00:00.000Z");
      const endDate = new Date("2025-01-19T00:00:00.000Z");

      const result = await repository.getMeasurementsByNetwork(
        testNetworkCode,
        startDate,
        endDate
      );

      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toMatchObject({
        sensorMacAddress: expect.any(String),
        measurements: expect.arrayContaining([
          expect.objectContaining({
            value: expect.any(Number),
            createdAt: expect.any(Date),
            isOutlier: expect.any(Boolean)
          })
        ]),
        stats: expect.objectContaining({
          mean: expect.any(Number),
          variance: expect.any(Number),
          upperThreshold: expect.any(Number),
          lowerThreshold: expect.any(Number)
        })
      });

      if (startDate && endDate) {
        expect(result[0].stats?.startDate).toEqual(startDate);
        expect(result[0].stats?.endDate).toEqual(endDate);
      }
    });
  });

  describe("getStatsByNetwork", () => {
    it("should get stats for all sensors in network", async () => {
      const startDate = new Date("2025-01-18T00:00:00.000Z");
      const endDate = new Date("2025-01-19T00:00:00.000Z");

      const result = await repository.getStatsByNetwork(
        testNetworkCode,
        startDate,
        endDate
      );

      expect(Array.isArray(result)).toBe(true);
      expect(result[0]).toMatchObject({
        sensorMacAddress: expect.any(String),
        stats: expect.objectContaining({
          mean: expect.any(Number),
          variance: expect.any(Number),
          upperThreshold: expect.any(Number),
          lowerThreshold: expect.any(Number)
        })
      });

      if (startDate && endDate) {
        expect(result[0].stats?.startDate).toEqual(startDate);
        expect(result[0].stats?.endDate).toEqual(endDate);
      }
      expect(result[0].measurements).toBeUndefined();
    });
  });
});
