// Mock repositories
const mockMeasurementRepo = {
  getMeasurementsBySensorMacAddress: jest.fn(),
  getStatsBySensorMacAddress: jest.fn(),
  getOutliersBySensorMacAddress: jest.fn(),
  getMeasurementsByNetwork: jest.fn(),
  getStatsByNetwork: jest.fn(),
  getOutliersByNetwork: jest.fn(),
  addMeasurements: jest.fn(),
  addMeasurement: jest.fn()
};

const mockNetworkRepo = {
  findByCode: jest.fn()
};

const mockGatewayRepo = {
  getGatewayByMacAddress: jest.fn()
};

const mockSensorRepo = {
  getSensorByMac: jest.fn(),
  getSensorsByNetwork: jest.fn()
};

// Mock repositories in the route file
jest.mock("@repositories/MeasurementRepository", () => ({
  MeasurementRepository: jest.fn().mockImplementation(() => mockMeasurementRepo)
}));

jest.mock("@repositories/networkRepository", () => ({
  NetworkRepository: jest.fn().mockImplementation(() => mockNetworkRepo)
}));

jest.mock("@repositories/GatewayRepository", () => ({
  GatewayRepository: jest.fn().mockImplementation(() => mockGatewayRepo)
}));

jest.mock("@repositories/SensorRepository", () => ({
  SensorRepository: jest.fn().mockImplementation(() => mockSensorRepo)
}));

// Mock auth service
jest.mock("@services/authService", () => ({
  processToken: jest.fn()
}));

import { Request, Response, NextFunction } from "express";
import * as authService from "@services/authService";
import { MeasurementRepository } from "@repositories/MeasurementRepository";
import { NetworkRepository } from "@repositories/networkRepository";
import { GatewayRepository } from "@repositories/GatewayRepository";
import { SensorRepository } from "@repositories/SensorRepository";
import { authenticateUser } from "@middlewares/authMiddleware";
import AppError from "@models/errors/AppError";
import { CONFIG } from "@config";
import measurementRoutes from "@routes/measurementRoutes";
import { NotFoundError } from "@models/errors/NotFoundError";

jest.mock("@services/authService");
jest.mock("@repositories/MeasurementRepository");
jest.mock("@repositories/networkRepository");
jest.mock("@repositories/GatewayRepository");
jest.mock("@repositories/SensorRepository");

describe("MeasurementRoutes integration", () => {
  const testNetworkCode = "TEST_NETWORK";
  const testGatewayMac = "AA:BB:CC:DD:EE:00";
  const testSensorMac = "AA:BB:CC:DD:EE:FF";

  const testMeasurements = [
    {
      sensorMacAddress: testSensorMac,
      value: 21.5,
      createdAt: new Date("2025-01-18T15:00:00+01:00"),
      isOutlier: false
    },
    {
      sensorMacAddress: testSensorMac,
      value: 100,
      createdAt: new Date("2025-01-18T16:00:00+01:00"),
      isOutlier: true
    }
  ];

  const mockStats = {
    startDate: new Date("2025-01-18T00:00:00.000Z"),
    endDate: new Date("2025-01-19T00:00:00.000Z"),
    mean: 60.75,
    variance: 1521.125,
    upperThreshold: 100,
    lowerThreshold: 21.5
  };

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Mock network repository to return a valid network
    mockNetworkRepo.findByCode.mockResolvedValue({ code: testNetworkCode });
    
    // Mock gateway repository to return a valid gateway
    mockGatewayRepo.getGatewayByMacAddress.mockResolvedValue({ macAddress: testGatewayMac });
    
    // Mock sensor repository to return a valid sensor
    mockSensorRepo.getSensorByMac.mockResolvedValue({ macAddress: testSensorMac });
    
    // Mock auth service
    (authService.processToken as jest.Mock).mockResolvedValue({ roles: ["viewer"] });
  });

  describe("POST /measurements", () => {
    const postHandler = measurementRoutes.stack.find(
      layer => layer.route?.path === CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/measurements" && 
      layer.route?.stack.some(s => s.method === "post")
    )?.route?.stack[1].handle;

    it("should validate empty measurements array", async () => {
      (authService.processToken as jest.Mock).mockResolvedValueOnce({ roles: ["admin"] });

      const request = {
        body: [],
        params: { sensorMac: testSensorMac },
        headers: { authorization: "Bearer admin-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await postHandler(request, response, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Request body must contain at least one measurement",
          status: 400
        })
      );
    });

    it("should validate measurement value and createdAt", async () => {
      (authService.processToken as jest.Mock).mockResolvedValueOnce({ roles: ["admin"] });

      const invalidMeasurements = [
        {
          sensorMacAddress: testSensorMac,
          value: "not a number",
          createdAt: new Date()
        }
      ];

      const request = {
        body: invalidMeasurements,
        params: { sensorMac: testSensorMac },
        headers: { authorization: "Bearer admin-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await postHandler(request, response, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "Value is required and must be a number at index 0",
          status: 400
        })
      );

      // Test missing createdAt
      const missingCreatedAt = [
        {
          sensorMacAddress: testSensorMac,
          value: 21.5
        }
      ];

      const request2 = {
        body: missingCreatedAt,
        params: { sensorMac: testSensorMac },
        headers: { authorization: "Bearer admin-token" }
      } as unknown as Request;

      await postHandler(request2, response, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "createdAt is required at index 0",
          status: 400
        })
      );
    });
  });

  describe("GET endpoints", () => {
    const dateRange = {
      startDate: "2025-01-18T00:00:00.000Z",
      endDate: "2025-01-19T00:00:00.000Z"
    };

    const getMeasurementsHandler = measurementRoutes.stack.find(
      layer => layer.route?.path === CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/measurements" && 
      layer.route?.stack.some(s => s.method === "get")
    )?.route?.stack[1].handle;

    const getStatsHandler = measurementRoutes.stack.find(
      layer => layer.route?.path === CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/stats" && 
      layer.route?.stack.some(s => s.method === "get")
    )?.route?.stack[1].handle;

    const getOutliersHandler = measurementRoutes.stack.find(
      layer => layer.route?.path === CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/outliers" && 
      layer.route?.stack.some(s => s.method === "get")
    )?.route?.stack[1].handle;

    const getNetworkMeasurementsHandler = measurementRoutes.stack.find(
      layer => layer.route?.path === CONFIG.ROUTES.V1_NETWORKS + "/:networkCode/measurements" && 
      layer.route?.stack.some(s => s.method === "get")
    )?.route?.stack[1].handle;

    const getNetworkStatsHandler = measurementRoutes.stack.find(
      layer => layer.route?.path === CONFIG.ROUTES.V1_NETWORKS + "/:networkCode/stats" && 
      layer.route?.stack.some(s => s.method === "get")
    )?.route?.stack[1].handle;

    const getNetworkOutliersHandler = measurementRoutes.stack.find(
      layer => layer.route?.path === CONFIG.ROUTES.V1_NETWORKS + "/:networkCode/outliers" && 
      layer.route?.stack.some(s => s.method === "get")
    )?.route?.stack[1].handle;

    it("should handle errors in measurements route", async () => {
      // Mock measurement repository to throw an error
      const testError = new AppError("Test error", 500);
      mockMeasurementRepo.getMeasurementsBySensorMacAddress.mockRejectedValue(testError);

      const request = {
        params: { networkCode: testNetworkCode, gatewayMac: testGatewayMac, sensorMac: testSensorMac },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getMeasurementsHandler(request, response, next);
      expect(next).toHaveBeenCalledWith(testError);
    });

    it("should handle inverted dates in measurements route", async () => {
      // Mock repository to return measurements
      mockMeasurementRepo.getMeasurementsBySensorMacAddress.mockResolvedValue({
        sensorMacAddress: testSensorMac,
        measurements: [],
        stats: {
          startDate: new Date("2025-01-18T00:00:00.000Z"),
          endDate: new Date("2025-01-19T00:00:00.000Z"),
          mean: 0,
          variance: 0,
          upperThreshold: 0,
          lowerThreshold: 0
        }
      });

      const request = {
        params: { networkCode: testNetworkCode, gatewayMac: testGatewayMac, sensorMac: testSensorMac },
        query: {
          startDate: "2025-01-19T00:00:00.000Z",  // Later date
          endDate: "2025-01-18T00:00:00.000Z"     // Earlier date
        },
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getMeasurementsHandler(request, response, next);

      expect(response.json).toHaveBeenCalledWith({
        sensorMacAddress: testSensorMac,
        measurements: [],
        stats: {
          startDate: new Date("2025-01-18T00:00:00.000Z"),
          endDate: new Date("2025-01-19T00:00:00.000Z"),
          mean: 0,
          variance: 0,
          upperThreshold: 0,
          lowerThreshold: 0
        }
      });
    });

    it("should handle missing measurements in stats route", async () => {
      mockMeasurementRepo.getStatsBySensorMacAddress.mockRejectedValue(new NotFoundError("No measurements found"));

      const request = {
        params: { networkCode: testNetworkCode, gatewayMac: testGatewayMac, sensorMac: testSensorMac },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getStatsHandler(request, response, next);

      expect(response.json).toHaveBeenCalledWith({
        mean: 0,
        variance: 0,
        upperThreshold: 0,
        lowerThreshold: 0,
        startDate: new Date(dateRange.startDate),
        endDate: new Date(dateRange.endDate)
      });
    });

    it("should handle missing measurements in network stats route", async () => {
      mockMeasurementRepo.getStatsByNetwork.mockRejectedValue(new NotFoundError("No measurements found"));
      mockSensorRepo.getSensorsByNetwork.mockResolvedValue([{ macAddress: testSensorMac }]);

      const request = {
        params: { networkCode: testNetworkCode },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getNetworkStatsHandler(request, response, next);

      expect(response.json).toHaveBeenCalledWith([{
        sensorMacAddress: testSensorMac,
        measurements: [],
        stats: {
          mean: 0,
          variance: 0,
          upperThreshold: 0,
          lowerThreshold: 0,
          startDate: new Date(dateRange.startDate),
          endDate: new Date(dateRange.endDate)
        }
      }]);
    });

    it("should handle missing measurements in network outliers route", async () => {
      mockMeasurementRepo.getOutliersByNetwork.mockRejectedValue(new AppError("No measurements found", 404));
      mockSensorRepo.getSensorsByNetwork.mockResolvedValue([{ macAddress: testSensorMac }]);

      const request = {
        params: { networkCode: testNetworkCode },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getNetworkOutliersHandler(request, response, next);

      expect(response.json).toHaveBeenCalledWith([{
        sensorMacAddress: testSensorMac,
        measurements: [],
        stats: {
          mean: 0,
          variance: 0,
          upperThreshold: 0,
          lowerThreshold: 0,
          startDate: new Date(dateRange.startDate),
          endDate: new Date(dateRange.endDate)
        }
      }]);
    });

    it("should handle deleted sensors in network outliers route", async () => {
      const deletedSensorMac = "AA:BB:CC:DD:EE:DD";
      mockMeasurementRepo.getOutliersByNetwork.mockResolvedValue([
        {
          sensorMacAddress: testSensorMac,
          measurements: testMeasurements,
          stats: mockStats
        },
        {
          sensorMacAddress: deletedSensorMac,
          measurements: testMeasurements,
          stats: mockStats
        }
      ]);
      
      // Mock sensor repository to return null for deleted sensor
      mockSensorRepo.getSensorByMac
        .mockResolvedValueOnce({ macAddress: testSensorMac })  // First sensor exists
        .mockResolvedValueOnce(null);  // Second sensor was deleted

      const request = {
        params: { networkCode: testNetworkCode },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getNetworkOutliersHandler(request, response, next);

      expect(response.json).toHaveBeenCalledWith([
        {
          sensorMacAddress: testSensorMac,
          measurements: testMeasurements,
          stats: mockStats
        },
        {
          sensorMacAddress: deletedSensorMac,
          measurements: [],
          stats: {
            mean: 0,
            variance: 0,
            upperThreshold: 0,
            lowerThreshold: 0,
            startDate: new Date(dateRange.startDate),
            endDate: new Date(dateRange.endDate)
          }
        }
      ]);
    });

    it("should handle missing measurements in network measurements route", async () => {
      mockMeasurementRepo.getMeasurementsByNetwork.mockRejectedValue(new NotFoundError("No measurements found"));

      const request = {
        params: { networkCode: testNetworkCode },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getNetworkMeasurementsHandler(request, response, next);

      expect(response.json).toHaveBeenCalledWith([]);
    });

    it("should handle stats route", async () => {
      mockMeasurementRepo.getStatsBySensorMacAddress.mockResolvedValue({
        sensorMacAddress: testSensorMac,
        measurements: [],
        stats: mockStats
      });

      const request = {
        params: { 
          networkCode: testNetworkCode,
          gatewayMac: testGatewayMac,
          sensorMac: testSensorMac 
        },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getStatsHandler(request, response, next);
      expect(response.json).toHaveBeenCalledWith(mockStats);
    });

    it("should handle outliers route", async () => {
      mockMeasurementRepo.getOutliersBySensorMacAddress.mockResolvedValue({
        sensorMacAddress: testSensorMac,
        measurements: [testMeasurements[1]],
        stats: mockStats
      });

      const request = {
        params: { 
          networkCode: testNetworkCode,
          gatewayMac: testGatewayMac,
          sensorMac: testSensorMac 
        },
        query: dateRange,
        headers: { authorization: "Bearer viewer-token" }
      } as unknown as Request;

      const response = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      } as unknown as Response;

      const next = jest.fn();

      await getOutliersHandler(request, response, next);
      expect(response.json).toHaveBeenCalledWith({
        sensorMacAddress: testSensorMac,
        measurements: [testMeasurements[1]],
        stats: mockStats
      });
    });

    it("should handle network routes", async () => {
      const networkHandlers = [
        {
          handler: getNetworkMeasurementsHandler,
          method: "getMeasurementsByNetwork",
          returnValue: [{ networkCode: testNetworkCode, measurements: testMeasurements }]
        },
        {
          handler: getNetworkStatsHandler,
          method: "getStatsByNetwork",
          returnValue: [{ networkCode: testNetworkCode, stats: mockStats }]
        },
        {
          handler: getNetworkOutliersHandler,
          method: "getOutliersByNetwork",
          returnValue: [{ networkCode: testNetworkCode, outliers: [testMeasurements[1]] }]
        }
      ];

      for (const { handler, method, returnValue } of networkHandlers) {
        // Reset all mocks before each test case
        jest.clearAllMocks();
        
        // Mock network repository to return a valid network
        mockNetworkRepo.findByCode.mockResolvedValue({ code: testNetworkCode });
        
        // Mock auth service
        (authService.processToken as jest.Mock).mockResolvedValue({ roles: ["viewer"] });
        
        // Mock measurement repository
        mockMeasurementRepo[method].mockResolvedValue(returnValue);

        const request = {
          params: { networkCode: testNetworkCode },
          query: dateRange,
          headers: { authorization: "Bearer viewer-token" }
        } as unknown as Request;

        const response = {
          status: jest.fn().mockReturnThis(),
          json: jest.fn()
        } as unknown as Response;

        const next = jest.fn();

        await handler(request, response, next);
        expect(response.json).toHaveBeenCalledWith(returnValue);

        // Test error handling
        const testError = new AppError("Test error", 500);
        mockMeasurementRepo[method].mockRejectedValue(testError);
        await handler(request, response, next);
        expect(next).toHaveBeenCalledWith(testError);
      }
    });
  });
});

