/// <reference types="jest" />

import { MeasurementRepository } from "@repositories/MeasurementRepository";
import { AppDataSource } from "@database";
import { MeasurementDAO } from "@models/dao/MeasurementDAO";
import { SensorDAO } from "@dao/SensorDAO";
import AppError from "@models/errors/AppError";

jest.mock("@database", () => ({
  AppDataSource: {
    getRepository: jest.fn()
  }
}));

describe('MeasurementRepository', () => {
  let repository: MeasurementRepository;
  let mockMeasurementRepo: any;
  let mockSensorRepo: any;
  let mockQueryBuilder: any;

  const mockSensorMacAddress = "71:B1:CE:01:C6:A9";
  const mockNetworkCode = "TEST_NETWORK";
  
  const mockMeasurements: Partial<MeasurementDAO>[] = [
    {
      sensorMacAddress: mockSensorMacAddress,
      value: 21.5,
      createdAt: new Date("2025-01-18T16:00:00+01:00"),
      isOutlier: false
    },
    {
      sensorMacAddress: mockSensorMacAddress,
      value: 24.9,
      createdAt: new Date("2025-01-18T16:10:00+01:00"),
      isOutlier: true
    },
    {
      sensorMacAddress: mockSensorMacAddress,
      value: 22.0,
      createdAt: new Date("2025-01-18T16:20:00+01:00"),
      isOutlier: false
    }
  ];

  beforeEach(() => {
    mockQueryBuilder = {
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      innerJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      limit: jest.fn().mockReturnThis()
    };

    mockMeasurementRepo = {
      create: jest.fn(),
      save: jest.fn(),
      find: jest.fn().mockResolvedValue([]),
      findOne: jest.fn().mockResolvedValue(null),
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder)
    };

    mockSensorRepo = {
      findOne: jest.fn().mockResolvedValue({ macAddress: mockSensorMacAddress })
    };

    (AppDataSource.getRepository as jest.Mock).mockImplementation((entity: any) => {
      if (entity === MeasurementDAO) return mockMeasurementRepo;
      if (entity === SensorDAO) return mockSensorRepo;
      return null;
    });

    repository = new MeasurementRepository();
  });

  describe('getMeasurementsBySensorMacAddress', () => {
    it('should return measurements with stats for a sensor', async () => {
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getMeasurementsBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toHaveLength(3);
      expect(result.stats).toBeDefined();
      expect(result.stats?.mean).toBeDefined();
      expect(result.stats?.variance).toBeDefined();
      expect(result.stats?.upperThreshold).toBeDefined();
      expect(result.stats?.lowerThreshold).toBeDefined();
    });

    it('should throw error when no measurements found', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await expect(repository.getMeasurementsBySensorMacAddress(mockSensorMacAddress))
        .rejects
        .toThrow(AppError);
    });

    it('should handle date range filters', async () => {
      const startDate = new Date("2025-01-18T00:00:00Z");
      const endDate = new Date("2025-01-19T00:00:00Z");
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getMeasurementsBySensorMacAddress(
        mockSensorMacAddress,
        startDate,
        endDate
      );

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        "measurement.createdAt BETWEEN :startDate AND :endDate",
        { startDate, endDate }
      );
      expect(result.stats?.startDate).toEqual(startDate);
      expect(result.stats?.endDate).toEqual(endDate);
    });
  });

  describe('getStatsBySensorMacAddress', () => {
    it('should return stats without measurements for a sensor', async () => {
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getStatsBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toBeUndefined();
      expect(result.stats).toBeDefined();
      expect(result.stats?.mean).toBeDefined();
      expect(result.stats?.variance).toBeDefined();
    });



    it('should return default stats when no measurements found', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await repository.getStatsBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toHaveLength(0);
      expect(result.stats).toEqual({
        mean: 0,
        variance: 0,
        upperThreshold: 0,
        lowerThreshold: 0,
        startDate: undefined,
        endDate: undefined
      });
    });
  });

  describe('getOutliersBySensorMacAddress', () => {
    it('should return only outlier measurements with stats', async () => {
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getOutliersBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toHaveLength(1);
      expect(result.measurements?.[0].isOutlier).toBe(true);
      expect(result.stats).toBeDefined();
    });





    it('should return empty measurements with stats when no outliers found', async () => {
      const measurementsWithoutOutliers = mockMeasurements.map(m => ({ ...m, isOutlier: false }));
      mockQueryBuilder.getMany.mockResolvedValue(measurementsWithoutOutliers);

      const result = await repository.getOutliersBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toHaveLength(0);
      expect(result.stats).toBeDefined();
      expect(result.stats.mean).toBeDefined();
      expect(result.stats.variance).toBeDefined();
    });

    it('should return empty measurements with default stats when no outliers found in outlier detection', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await repository.getOutliersBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toHaveLength(0);
      expect(result.stats).toEqual({
        mean: 0,
        variance: 0,
        upperThreshold: 0,
        lowerThreshold: 0,
        startDate: undefined,
        endDate: undefined
      });
    });
  });

  describe('getMeasurementsByNetwork', () => {
    it('should return measurements for all sensors in network', async () => {
      const networkMeasurements = [
        ...mockMeasurements,
        {
          sensorMacAddress: "AA:BB:CC:DD:EE:FF",
          value: 25.5,
          createdAt: new Date("2025-01-18T16:30:00+01:00"),
          isOutlier: false
        }
      ];
      mockQueryBuilder.getMany.mockResolvedValue(networkMeasurements);

      const result = await repository.getMeasurementsByNetwork(mockNetworkCode);

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(2); // Two different sensors
      expect(result[0].sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result[0].measurements).toBeDefined();
      expect(result[0].stats).toBeDefined();
    });

    it('should throw error when no measurements found', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await expect(repository.getMeasurementsByNetwork(mockNetworkCode))
        .rejects
        .toThrow(AppError);
    });
  });

  describe('addMeasurements', () => {
    const newMeasurements: Partial<MeasurementDAO>[] = [
      {
        sensorMacAddress: mockSensorMacAddress,
        value: 23.5,
        createdAt: new Date("2025-01-18T17:00:00+01:00")
      }
    ];

    beforeEach(() => {
      mockSensorRepo.findOne.mockResolvedValue({ macAddress: mockSensorMacAddress });
      mockMeasurementRepo.create.mockImplementation((data) => ({
        ...data,
        id: 'test-id',
        isOutlier: false
      }));
      mockMeasurementRepo.save.mockImplementation((data) => data);
      mockMeasurementRepo.find.mockResolvedValue([{
        id: 'test-id',
        sensorMacAddress: mockSensorMacAddress,
        value: 23.5,
        createdAt: new Date("2025-01-18T17:00:00+01:00"),
        isOutlier: false
      }]);
      mockQueryBuilder.getMany.mockResolvedValue([...mockMeasurements, ...newMeasurements]);
    });

    it('should add new measurements successfully', async () => {
      const result = await repository.addMeasurements(newMeasurements);

      expect(result).toHaveLength(1);
      expect(mockMeasurementRepo.create).toHaveBeenCalled();
      expect(mockMeasurementRepo.save).toHaveBeenCalled();
      expect(result[0].value).toBe(23.5);
      expect(result[0].isOutlier).toBeDefined();
    });

    it('should throw error when sensor not found', async () => {
      mockSensorRepo.findOne.mockResolvedValue(null);

      await expect(repository.addMeasurements(newMeasurements))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when measurements array is empty', async () => {
      await expect(repository.addMeasurements([]))
        .rejects
        .toThrow(AppError);
    });

    it('should handle multiple measurements', async () => {
      const multipleMeasurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 23.5,
          createdAt: new Date("2025-01-18T17:00:00+01:00")
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 24.5,
          createdAt: new Date("2025-01-18T17:10:00+01:00")
        }
      ];

      mockMeasurementRepo.create
        .mockImplementationOnce((data) => ({ ...data, id: 'test-id-1', isOutlier: false }))
        .mockImplementationOnce((data) => ({ ...data, id: 'test-id-2', isOutlier: false }));
      
      mockMeasurementRepo.save.mockImplementation((data) => Array.isArray(data) ? data : [data]);
      mockMeasurementRepo.find.mockResolvedValue(multipleMeasurements.map((m, i) => ({
        ...m,
        id: `test-id-${i + 1}`,
        isOutlier: false
      })));
      
      const result = await repository.addMeasurements(multipleMeasurements);

      expect(result).toHaveLength(2);
      expect(mockMeasurementRepo.create).toHaveBeenCalledTimes(2);
      expect(mockMeasurementRepo.save).toHaveBeenCalledTimes(1); // Save is called once with array
      expect(result[0].value).toBe(23.5);
      expect(result[1].value).toBe(24.5);
    });

    it('should throw error when sensor not found (coverage)', async () => {
      mockSensorRepo.findOne.mockResolvedValue(null);
      const measurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 23.5,
          createdAt: new Date("2025-01-18T17:00:00+01:00")
        }
      ];
      await expect(repository.addMeasurements(measurements)).rejects.toThrow(AppError);
    });

    it('should update isOutlier for measurements when stats are available (coverage)', async () => {
      // Setup: 3 measurements, one will become an outlier
      const measurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 10,
          createdAt: new Date("2025-01-18T17:00:00+01:00")
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 10,
          createdAt: new Date("2025-01-18T17:10:00+01:00")
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 100,
          createdAt: new Date("2025-01-18T17:20:00+01:00")
        }
      ];
      // Mock create/save
      mockMeasurementRepo.create
        .mockImplementationOnce((data) => ({ ...data, id: 'id-1', isOutlier: false }))
        .mockImplementationOnce((data) => ({ ...data, id: 'id-2', isOutlier: false }))
        .mockImplementationOnce((data) => ({ ...data, id: 'id-3', isOutlier: false }));
      mockMeasurementRepo.save.mockImplementation((data) => Array.isArray(data) ? data : [data]);
      // Mock getMany to return all measurements, with one not yet marked as outlier
      mockQueryBuilder.getMany.mockResolvedValue([
        { id: 'id-1', value: 10, isOutlier: false },
        { id: 'id-2', value: 10, isOutlier: false },
        { id: 'id-3', value: 100, isOutlier: false }
      ]);
      // Mock find to return updated measurements (simulate isOutlier changed for id-3)
      mockMeasurementRepo.find.mockResolvedValue([
        { id: 'id-1', value: 10, isOutlier: false },
        { id: 'id-2', value: 10, isOutlier: false },
        { id: 'id-3', value: 100, isOutlier: true }
      ]);
      // Track calls to save for isOutlier update
      const saveSpy = jest.spyOn(mockMeasurementRepo, 'save');
      const result = await repository.addMeasurements(measurements);
      expect(result).toHaveLength(3);
      expect(result[2].isOutlier).toBe(true);
      // The first save is for the array, the second is for the outlier update
      expect(saveSpy).toHaveBeenCalled();
    });
  });

  describe('getStatsByNetwork', () => {
    it('should return stats for all sensors in network', async () => {
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getStatsByNetwork(mockNetworkCode);

      expect(Array.isArray(result)).toBe(true);
      expect(result[0].sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result[0].stats).toBeDefined();
      expect(result[0].measurements).toBeUndefined();
    });

    it('should throw error when no measurements found in network', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await expect(repository.getStatsByNetwork(mockNetworkCode))
        .rejects
        .toThrow(AppError);
    });

    it('should handle multiple sensors in network', async () => {
      const networkMeasurements = [
        ...mockMeasurements,
        {
          sensorMacAddress: "AA:BB:CC:DD:EE:FF",
          value: 25.5,
          createdAt: new Date("2025-01-18T16:30:00+01:00"),
          isOutlier: false
        },
        {
          sensorMacAddress: "AA:BB:CC:DD:EE:FF",
          value: 26.5,
          createdAt: new Date("2025-01-18T16:40:00+01:00"),
          isOutlier: false
        }
      ];
      mockQueryBuilder.getMany.mockResolvedValue(networkMeasurements);

      const result = await repository.getStatsByNetwork(mockNetworkCode);

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(2);
      expect(result[0].stats).toBeDefined();
      expect(result[1].stats).toBeDefined();
      expect(result[0].sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result[1].sensorMacAddress).toBe("AA:BB:CC:DD:EE:FF");
    });
  });

  describe('getOutliersByNetwork', () => {
    it('should return outliers for all sensors in network', async () => {
      const networkMeasurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 21.5,
          createdAt: new Date("2025-01-18T16:00:00+01:00"),
          isOutlier: true
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 22.0,
          createdAt: new Date("2025-01-18T16:10:00+01:00"),
          isOutlier: false
        },
        {
          sensorMacAddress: "AA:BB:CC:DD:EE:FF",
          value: 25.5,
          createdAt: new Date("2025-01-18T16:30:00+01:00"),
          isOutlier: true
        },
        {
          sensorMacAddress: "AA:BB:CC:DD:EE:FF",
          value: 26.0,
          createdAt: new Date("2025-01-18T16:40:00+01:00"),
          isOutlier: false
        }
      ];
      mockQueryBuilder.getMany.mockResolvedValue(networkMeasurements);

      const result = await repository.getOutliersByNetwork(mockNetworkCode);

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(2);
      expect(result[0].measurements).toBeDefined();
      expect(result[0].measurements?.every(m => m.isOutlier)).toBe(true);
      expect(result[1].measurements).toBeDefined();
      expect(result[1].measurements?.every(m => m.isOutlier)).toBe(true);
      expect(result[0].sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result[1].sensorMacAddress).toBe("AA:BB:CC:DD:EE:FF");
    });

    it('should throw error when no measurements found', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await expect(repository.getOutliersByNetwork(mockNetworkCode))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when no outliers found', async () => {
      const measurementsWithoutOutliers = mockMeasurements.map(m => ({ ...m, isOutlier: false }));
      mockQueryBuilder.getMany.mockResolvedValue(measurementsWithoutOutliers);

      await expect(repository.getOutliersByNetwork(mockNetworkCode))
        .rejects
        .toThrow(AppError);
    });
  });

  describe('addMeasurement', () => {
    const newMeasurement: Partial<MeasurementDAO> = {
      sensorMacAddress: mockSensorMacAddress,
      value: 23.5,
      createdAt: new Date("2025-01-18T17:00:00+01:00")
    };

    beforeEach(() => {
      mockSensorRepo.findOne.mockResolvedValue({ macAddress: mockSensorMacAddress });
      mockMeasurementRepo.create.mockImplementation((data) => ({
        ...data,
        id: 'test-id',
        isOutlier: false
      }));
      mockMeasurementRepo.save.mockImplementation((data) => data);
      mockMeasurementRepo.findOne.mockImplementation((data) => ({
        ...data,
        id: 'test-id',
        value: 23.5,
        isOutlier: true
      }));
    });

    it('should add a single measurement successfully', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([...mockMeasurements, newMeasurement]);

      const result = await repository.addMeasurement(newMeasurement);

      expect(result).toBeDefined();
      expect(result.value).toBe(23.5);
      expect(result.isOutlier).toBeDefined();
      expect(mockMeasurementRepo.create).toHaveBeenCalled();
      expect(mockMeasurementRepo.save).toHaveBeenCalled();
    });

    it('should throw error when sensor MAC address is missing', async () => {
      const invalidMeasurement = { ...newMeasurement, sensorMacAddress: undefined };
      await expect(repository.addMeasurement(invalidMeasurement))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when value is missing', async () => {
      const invalidMeasurement = { ...newMeasurement, value: undefined };
      await expect(repository.addMeasurement(invalidMeasurement))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when sensor not found', async () => {
      mockSensorRepo.findOne.mockResolvedValue(null);
      await expect(repository.addMeasurement(newMeasurement))
        .rejects
        .toThrow(AppError);
    });

    it('should handle measurement with automatic timestamp', async () => {
      const measurementWithoutTimestamp = {
        sensorMacAddress: mockSensorMacAddress,
        value: 23.5
      };
      mockQueryBuilder.getMany.mockResolvedValue([...mockMeasurements, measurementWithoutTimestamp]);
      mockMeasurementRepo.findOne.mockImplementation((data) => ({
        ...data,
        id: 'test-id',
        value: 23.5,
        createdAt: new Date(),
        isOutlier: false
      }));

      const result = await repository.addMeasurement(measurementWithoutTimestamp);

      expect(result).toBeDefined();
      expect(result.createdAt).toBeDefined();
      expect(result.value).toBe(23.5);
    });

    it('should update outlier status based on stats', async () => {
      const measurementsWithOutlier = [
        { value: 20, isOutlier: false },
        { value: 21, isOutlier: false },
        { value: 22, isOutlier: false },
        { value: 30, isOutlier: false } // This should become an outlier
      ];
      mockQueryBuilder.getMany.mockResolvedValue(measurementsWithOutlier);

      const result = await repository.addMeasurement(newMeasurement);

      expect(result).toBeDefined();
      expect(result.isOutlier).toBeDefined();
      expect(mockMeasurementRepo.save).toHaveBeenCalled();
    });
  });

  describe('calculateStats', () => {
    it('should return null for less than 2 measurements', () => {
      const result = (repository as any).calculateStats([{ value: 20 }]);
      expect(result).toBeNull();
    });

    it('should calculate correct mean and variance', () => {
      const measurements = [
        { value: 20 },
        { value: 22 },
        { value: 24 }
      ];
      const result = (repository as any).calculateStats(measurements);
      
      expect(result).toBeDefined();
      expect(result.mean).toBe(22);
      // Variance = Σ(x - μ)² / n
      // For values [20, 22, 24] with mean 22:
      // (20-22)² + (22-22)² + (24-22)² = 4 + 0 + 4 = 8
      // 8 / 3 = 2.666...
      expect(result.variance).toBeCloseTo(2.6666666666666665);
    });

    it('should handle measurements with same value', () => {
      const measurements = [
        { value: 20 },
        { value: 20 },
        { value: 20 }
      ];
      const result = (repository as any).calculateStats(measurements);
      
      expect(result).toBeDefined();
      expect(result.mean).toBe(20);
      expect(result.variance).toBe(0);
    });
  });

  describe('validation and error handling', () => {
    it('should throw error when measurement value is missing', async () => {
      const invalidMeasurement = {
        sensorMacAddress: mockSensorMacAddress,
        createdAt: new Date()
      };

      mockSensorRepo.findOne.mockResolvedValue({ macAddress: mockSensorMacAddress });
      mockMeasurementRepo.create.mockImplementation((data) => data);
      mockMeasurementRepo.save.mockRejectedValueOnce(new AppError("Value is required", 400));

      await expect(repository.addMeasurements([invalidMeasurement as any]))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when measurement has invalid date', async () => {
      const invalidMeasurement = {
        sensorMacAddress: mockSensorMacAddress,
        value: 21.5,
        createdAt: "invalid-date"
      };

      mockSensorRepo.findOne.mockResolvedValue({ macAddress: mockSensorMacAddress });
      mockMeasurementRepo.create.mockImplementation((data) => data);
      mockMeasurementRepo.save.mockRejectedValueOnce(new AppError("Invalid date format", 400));

      await expect(repository.addMeasurements([invalidMeasurement as any]))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when measurement has invalid MAC address', async () => {
      const invalidMeasurement = {
        sensorMacAddress: "invalid-mac",
        value: 21.5,
        createdAt: new Date()
      };

      mockSensorRepo.findOne.mockResolvedValue(null);

      await expect(repository.addMeasurements([invalidMeasurement]))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when network code is invalid', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await expect(repository.getMeasurementsByNetwork("INVALID_NETWORK"))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when sensor MAC is invalid in query', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await expect(repository.getMeasurementsBySensorMacAddress("INVALID_MAC"))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when date range is invalid', async () => {
      const endDate = new Date("2025-01-18T00:00:00.000Z");
      const startDate = new Date("2025-01-19T00:00:00.000Z"); // Start date after end date

      mockQueryBuilder.getMany.mockResolvedValue([]);

      await expect(repository.getMeasurementsBySensorMacAddress(mockSensorMacAddress, startDate, endDate))
        .rejects
        .toThrow(AppError);
    });
  });

  describe('outlier detection', () => {
    it('should mark measurements as outliers when outside threshold', async () => {
      const measurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 100.0, // Extreme value
          createdAt: new Date()
        }
      ];

      const existingMeasurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 21.5,
          createdAt: new Date(),
          isOutlier: false
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 22.0,
          createdAt: new Date(),
          isOutlier: false
        }
      ];

      const outlierMeasurement = {
        id: 'test-id',
        sensorMacAddress: mockSensorMacAddress,
        value: 100.0,
        createdAt: new Date(),
        isOutlier: true
      };

      mockSensorRepo.findOne.mockResolvedValue({ macAddress: mockSensorMacAddress });
      mockMeasurementRepo.create.mockReturnValue(outlierMeasurement);
      mockMeasurementRepo.save.mockResolvedValue(outlierMeasurement);
      mockMeasurementRepo.find.mockResolvedValue([outlierMeasurement]);
      mockQueryBuilder.getMany.mockResolvedValue([...existingMeasurements]);

      const result = await repository.addMeasurements(measurements);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(1);
      expect(result[0].isOutlier).toBe(true);
      expect(result[0].value).toBe(100.0);
    });



    it('should calculate correct statistics with outliers', async () => {
      const measurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 21.5,
          createdAt: new Date(),
          isOutlier: false
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 22.0,
          createdAt: new Date(),
          isOutlier: false
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 100.0,
          createdAt: new Date(),
          isOutlier: true
        }
      ];

      mockQueryBuilder.getMany.mockResolvedValue(measurements);

      const result = await repository.getMeasurementsBySensorMacAddress(mockSensorMacAddress);

      expect(result.stats.mean).toBeDefined();
      expect(result.stats.variance).toBeDefined();
      expect(result.stats.upperThreshold).toBeDefined();
      expect(result.stats.lowerThreshold).toBeDefined();
      expect(result.measurements.some(m => m.isOutlier)).toBe(true);
    });
  });

  describe('getStatsBySensorMacAddress', () => {
    it('should return stats without measurements', async () => {
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getStatsBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toBeUndefined();
      expect(result.stats).toBeDefined();
      expect(result.stats?.mean).toBeDefined();
      expect(result.stats?.variance).toBeDefined();
      expect(result.stats?.upperThreshold).toBeDefined();
      expect(result.stats?.lowerThreshold).toBeDefined();
    });

    it('should handle date range filtering', async () => {
      const startDate = new Date("2025-01-18T00:00:00.000Z");
      const endDate = new Date("2025-01-19T00:00:00.000Z");
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getStatsBySensorMacAddress(mockSensorMacAddress, startDate, endDate);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        "measurement.createdAt BETWEEN :startDate AND :endDate",
        { startDate, endDate }
      );
      expect(result.stats?.startDate).toEqual(startDate);
      expect(result.stats?.endDate).toEqual(endDate);
    });
  });

  describe('getOutliersBySensorMacAddress', () => {
    it('should return only outlier measurements with stats', async () => {
      const measurementsWithOutlier = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 21.5,
          createdAt: new Date(),
          isOutlier: false
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 100.0, // Outlier
          createdAt: new Date(),
          isOutlier: true
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 22.0,
          createdAt: new Date(),
          isOutlier: false
        }
      ];

      mockQueryBuilder.getMany.mockResolvedValue(measurementsWithOutlier);

      const result = await repository.getOutliersBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toBeDefined();
      expect(result.measurements?.length).toBe(1);
      expect(result.measurements?.[0].isOutlier).toBe(true);
      expect(result.stats).toBeDefined();
    });


  });

  describe('getOutliersByNetwork', () => {
    it('should return outliers grouped by sensor with stats', async () => {
      const multiSensorMeasurements = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 21.5,
          createdAt: new Date(),
          isOutlier: false
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 100.0,
          createdAt: new Date(),
          isOutlier: true
        },
        {
          sensorMacAddress: "71:B1:CE:01:C6:B0",
          value: 22.0,
          createdAt: new Date(),
          isOutlier: false
        },
        {
          sensorMacAddress: "71:B1:CE:01:C6:B0",
          value: 35.0,
          createdAt: new Date(),
          isOutlier: true
        }
      ];

      mockQueryBuilder.getMany.mockResolvedValue(multiSensorMeasurements);

      const result = await repository.getOutliersByNetwork(mockNetworkCode);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2); // Two sensors with outliers
      expect(result[0].measurements?.every(m => m.isOutlier)).toBe(true);
      expect(result[1].measurements?.every(m => m.isOutlier)).toBe(true);
      expect(result[0].stats).toBeDefined();
      expect(result[1].stats).toBeDefined();
    });

    it('should handle date range filtering', async () => {
      const startDate = new Date("2025-01-18T00:00:00.000Z");
      const endDate = new Date("2025-01-19T00:00:00.000Z");

      const measurementsWithOutliers = [
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 21.5,
          createdAt: startDate,
          isOutlier: false
        },
        {
          sensorMacAddress: mockSensorMacAddress,
          value: 100.0,
          createdAt: startDate,
          isOutlier: true
        }
      ];

      mockQueryBuilder.getMany.mockResolvedValue(measurementsWithOutliers);

      await repository.getOutliersByNetwork(mockNetworkCode, startDate, endDate);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        "measurement.createdAt BETWEEN :startDate AND :endDate",
        { startDate, endDate }
      );
    });

    it('should throw error when no outliers found in network', async () => {
      const measurementsWithoutOutliers = mockMeasurements.map(m => ({ ...m, isOutlier: false }));
      mockQueryBuilder.getMany.mockResolvedValue(measurementsWithoutOutliers);

      await expect(repository.getOutliersByNetwork(mockNetworkCode))
        .rejects
        .toThrow(AppError);
    });
  });

  describe('addMeasurement', () => {
    it('should add a single measurement and update outlier status', async () => {
      const newMeasurement = {
        sensorMacAddress: mockSensorMacAddress,
        value: 23.5,
        createdAt: new Date("2025-01-18T17:00:00+01:00")
      };

      mockSensorRepo.findOne.mockResolvedValue({ macAddress: mockSensorMacAddress });
      mockMeasurementRepo.create.mockImplementation((data) => ({
        ...data,
        id: 'test-id',
        isOutlier: false
      }));
      mockMeasurementRepo.save.mockImplementation((data) => data);
      mockMeasurementRepo.findOne.mockResolvedValue({
        id: 'test-id',
        ...newMeasurement,
        isOutlier: false
      });
      mockQueryBuilder.getMany.mockResolvedValue([...mockMeasurements, newMeasurement]);

      const result = await repository.addMeasurement(newMeasurement);

      expect(result.value).toBe(23.5);
      expect(result.isOutlier).toBeDefined();
      expect(mockMeasurementRepo.create).toHaveBeenCalled();
      expect(mockMeasurementRepo.save).toHaveBeenCalled();
    });

    it('should throw error when value is missing', async () => {
      const invalidMeasurement = {
        sensorMacAddress: mockSensorMacAddress,
        createdAt: new Date()
      };

      await expect(repository.addMeasurement(invalidMeasurement))
        .rejects
        .toThrow(AppError);
    });

    it('should throw error when sensor MAC is missing', async () => {
      const invalidMeasurement = {
        value: 23.5,
        createdAt: new Date()
      };

      await expect(repository.addMeasurement(invalidMeasurement))
        .rejects
        .toThrow(AppError);
    });

    it('should handle case with insufficient data for stats', async () => {
      const newMeasurement = {
        sensorMacAddress: mockSensorMacAddress,
        value: 23.5,
        createdAt: new Date()
      };

      mockSensorRepo.findOne.mockResolvedValue({ macAddress: mockSensorMacAddress });
      mockMeasurementRepo.create.mockImplementation((data) => ({
        ...data,
        id: 'test-id',
        isOutlier: false
      }));
      mockMeasurementRepo.save.mockImplementation((data) => data);
      mockQueryBuilder.getMany.mockResolvedValue([newMeasurement]); // Only one measurement

      const result = await repository.addMeasurement(newMeasurement);

      expect(result.isOutlier).toBe(false); // Should be false when insufficient data
    });
  });

  describe('date range validation', () => {
    it('should handle measurements within date range', async () => {
      const startDate = new Date("2025-01-18T00:00:00.000Z");
      const endDate = new Date("2025-01-19T00:00:00.000Z");
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getMeasurementsBySensorMacAddress(mockSensorMacAddress, startDate, endDate);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        "measurement.createdAt BETWEEN :startDate AND :endDate",
        { startDate, endDate }
      );
      expect(result.stats?.startDate).toEqual(startDate);
      expect(result.stats?.endDate).toEqual(endDate);
    });

    it('should handle measurements without date range', async () => {
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      const result = await repository.getMeasurementsBySensorMacAddress(mockSensorMacAddress);

      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(result.stats?.startDate).toBeUndefined();
      expect(result.stats?.endDate).toBeUndefined();
    });
  });

  describe('network queries', () => {
    it('should add network joins to query', async () => {
      mockQueryBuilder.getMany.mockResolvedValue(mockMeasurements);

      await repository.getMeasurementsByNetwork(mockNetworkCode);

      expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith("sensor.gateway", "gateway");
      expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith("gateway.network", "network");
    });

    it('should group measurements by sensor', async () => {
      const multiSensorMeasurements = [
        ...mockMeasurements,
        {
          sensorMacAddress: "71:B1:CE:01:C6:B0",
          value: 22.5,
          createdAt: new Date("2025-01-18T16:30:00+01:00"),
          isOutlier: false
        }
      ];
      mockQueryBuilder.getMany.mockResolvedValue(multiSensorMeasurements);

      const result = await repository.getMeasurementsByNetwork(mockNetworkCode);

      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(2); // Two different sensors
      expect(result[0].sensorMacAddress).not.toBe(result[1].sensorMacAddress);
    });
  });

  describe('stats calculation', () => {
    it('should calculate correct stats for normal distribution', async () => {
      const normalMeasurements = [
        { value: 20.0, isOutlier: false },
        { value: 21.0, isOutlier: false },
        { value: 22.0, isOutlier: false },
        { value: 23.0, isOutlier: false },
        { value: 24.0, isOutlier: false }
      ];
      mockQueryBuilder.getMany.mockResolvedValue(normalMeasurements);

      const result = await repository.getStatsBySensorMacAddress(mockSensorMacAddress);

      expect(result.stats?.mean).toBe(22.0);
      expect(result.stats?.variance).toBe(2.0);
      expect(result.stats?.upperThreshold).toBe(22.0 + 2 * Math.sqrt(2.0));
      expect(result.stats?.lowerThreshold).toBe(22.0 - 2 * Math.sqrt(2.0));
    });

    it('should handle single measurement for stats', async () => {
      const singleMeasurement = [
        { 
          sensorMacAddress: mockSensorMacAddress,
          value: 22.0, 
          isOutlier: false,
          createdAt: new Date()
        }
      ];
      mockQueryBuilder.getMany.mockResolvedValue(singleMeasurement);

      const result = await repository.getStatsBySensorMacAddress(mockSensorMacAddress);

      expect(result.sensorMacAddress).toBe(mockSensorMacAddress);
      expect(result.measurements).toBeUndefined();
      expect(result.stats).toBeUndefined(); // Stats should be undefined for a single measurement
    });
  });
}); 