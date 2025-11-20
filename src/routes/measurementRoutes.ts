import { CONFIG } from "@config";
import AppError from "@models/errors/AppError";
import { Router } from "express";
import { MeasurementRepository } from "@repositories/MeasurementRepository";
import { MeasurementDAO } from "@models/dao/MeasurementDAO";
import { authenticateUser } from "@middlewares/authMiddleware";
import { NetworkRepository } from "@repositories/networkRepository";
import { GatewayRepository } from "@repositories/GatewayRepository";
import { SensorRepository } from "@repositories/SensorRepository";
import { NotFoundError } from "@models/errors/NotFoundError";

const router = Router();
const repository = new MeasurementRepository();
const networkRepo = new NetworkRepository();
const gatewayRepo = new GatewayRepository();
const sensorRepo = new SensorRepository();

// Store measurements for a sensor (Admin & Operator)
router.post(
  CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/measurements",
  authenticateUser(["admin", "operator"]),
  async (req, res, next) => {
    try {
      const measurements = Array.isArray(req.body) ? req.body : [req.body];

      if (!measurements.length) {
        throw new AppError('Request body must contain at least one measurement', 400);
      }

      // Validate each measurement
      measurements.forEach((measurement, index) => {
        const { value, createdAt } = measurement;
        if (value === undefined || typeof value !== 'number') {
          throw new AppError(`Value is required and must be a number at index ${index}`, 400);
        }
        if (!createdAt) {
          throw new AppError(`createdAt is required at index ${index}`, 400);
        }
      });

      const { networkCode, gatewayMac, sensorMac } = req.params;

      // Check network exists
      const network = await networkRepo.findByCode(networkCode);
      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      // Check gateway exists and belongs to network
      const gateway = await gatewayRepo.getGatewayByMacAddress(gatewayMac, networkCode);
      if (!gateway) {
        throw new NotFoundError(`Gateway with MAC address ${gatewayMac} not found in network ${networkCode}`);
      }

      const measurementDAOs: Partial<MeasurementDAO>[] = measurements.map(m => ({
        sensorMacAddress: sensorMac,
        value: m.value,
        createdAt: new Date(m.createdAt)
      }));

      const result = await repository.addMeasurements(measurementDAOs);
      // If only one measurement was sent, return it as an object instead of an array
      res.status(201).json(Array.isArray(req.body) ? result : result[0]);
    } catch (error) {
      next(error);
    }
  }
);

// Retrieve measurements for a specific sensor
router.get(
  CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/measurements",
  authenticateUser(),
  async (req, res, next) => {
    try {
      const { networkCode, gatewayMac, sensorMac } = req.params;

      // Check network exists
      const network = await networkRepo.findByCode(networkCode);
      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      // Check gateway exists and belongs to network
      const gateway = await gatewayRepo.getGatewayByMacAddress(gatewayMac, networkCode);
      if (!gateway) {
        throw new NotFoundError(`Gateway with MAC address ${gatewayMac} not found in network ${networkCode}`);
      }

      // Check sensor exists
      const sensor = await sensorRepo.getSensorByMac(sensorMac);
      if (!sensor) {
        throw new NotFoundError(`Sensor with MAC address ${sensorMac} not found`);
      }

      const { startDate, endDate } = req.query;

      let start = startDate ? new Date(startDate as string) : undefined;
      let end = endDate ? new Date(endDate as string) : undefined;

      // Handle inverted dates by swapping them
      if (start && end && start > end) {
        [start, end] = [end, start];
      }

      try {
        const measurements = await repository.getMeasurementsBySensorMacAddress(
          sensorMac,
          start,
          end
        );

        // If dates were inverted, return empty measurements
        if (startDate && endDate && new Date(startDate as string) > new Date(endDate as string)) {
          res.json({
            sensorMacAddress: sensorMac,
            measurements: [],
            stats: {
              startDate: start,
              endDate: end,
              mean: 0,
              variance: 0,
              upperThreshold: 0,
              lowerThreshold: 0
            }
          });
          return;
        }

        res.json(measurements);
      } catch (error) {
        // If no measurements found, return empty response with 200
        if (error instanceof NotFoundError) {
          res.json({
            sensorMacAddress: sensorMac,
            measurements: [],
            stats: {
              startDate: start,
              endDate: end,
              mean: 0,
              variance: 0,
              upperThreshold: 0,
              lowerThreshold: 0
            }
          });
          return;
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({
          code: 404,
          name: "NotFoundError",
          message: error.message
        });
        return;
      }
      next(error);
    }
  }
);

// Retrieve statistics for a specific sensor
router.get(
  CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/stats",
  authenticateUser(),
  async (req, res, next) => {
    try {
      const { networkCode, gatewayMac, sensorMac } = req.params;

      // Check network exists
      const network = await networkRepo.findByCode(networkCode);
      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      // Check gateway exists and belongs to network
      const gateway = await gatewayRepo.getGatewayByMacAddress(gatewayMac, networkCode);
      if (!gateway) {
        throw new NotFoundError(`Gateway with MAC address ${gatewayMac} not found in network ${networkCode}`);
      }

      // Check sensor exists
      const sensor = await sensorRepo.getSensorByMac(sensorMac);
      if (!sensor) {
        throw new NotFoundError(`Sensor with MAC address ${sensorMac} not found`);
      }

      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;

      try {
        const stats = await repository.getStatsBySensorMacAddress(
          sensorMac,
          start,
          end
        );
        res.json(stats.stats);
      } catch (error) {
        if (error instanceof NotFoundError) {
          // Return default stats with 200 if no measurements found
          res.json({
            mean: 0,
            variance: 0,
            upperThreshold: 0,
            lowerThreshold: 0,
            startDate: start,
            endDate: end
          });
          return;
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({
          code: 404,
          name: "NotFoundError",
          message: error.message
        });
        return;
      }
      next(error);
    }
  }
);

// Retrieve only outliers for a specific sensor
router.get(
  CONFIG.ROUTES.V1_SENSORS + "/:sensorMac/outliers",
  authenticateUser(),
  async (req, res, next) => {
    try {
      const { networkCode, gatewayMac, sensorMac } = req.params;

      // Check network exists
      const network = await networkRepo.findByCode(networkCode);
      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      // Check gateway exists and belongs to network
      const gateway = await gatewayRepo.getGatewayByMacAddress(gatewayMac, networkCode);
      if (!gateway) {
        throw new NotFoundError(`Gateway with MAC address ${gatewayMac} not found in network ${networkCode}`);
      }

      // Check sensor exists
      const sensor = await sensorRepo.getSensorByMac(sensorMac);
      if (!sensor) {
        throw new NotFoundError(`Sensor with MAC address ${sensorMac} not found`);
      }

      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;

      try {
        const outliers = await repository.getOutliersBySensorMacAddress(
          sensorMac,
          start,
          end
        );
        res.json(outliers);
      } catch (error) {
        if (error instanceof NotFoundError) {
          res.status(404).json({
            code: 404,
            name: "NotFoundError",
            message: error.message
          });
          return;
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({
          code: 404,
          name: "NotFoundError",
          message: error.message
        });
        return;
      }
      next(error);
    }
  }
);

// Retrieve measurements for a set of sensors of a specific network
router.get(
  CONFIG.ROUTES.V1_NETWORKS + "/:networkCode/measurements",
  authenticateUser(),
  async (req, res, next) => {
    try {
      const { networkCode } = req.params;

      // Check network exists
      const network = await networkRepo.findByCode(networkCode);
      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;

      try {
        const measurements = await repository.getMeasurementsByNetwork(
          networkCode,
          start,
          end
        );
        res.json(measurements);
      } catch (error) {
        // If no measurements found, return empty array with 200
        if (error instanceof NotFoundError) {
          res.json([]);
          return;
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({
          code: 404,
          name: "NotFoundError",
          message: error.message
        });
        return;
      }
      next(error);
    }
  }
);

// Retrieve statistics for a set of sensors of a specific network
router.get(
  CONFIG.ROUTES.V1_NETWORKS + "/:networkCode/stats",
  authenticateUser(),
  async (req, res, next) => {
    try {
      const { networkCode } = req.params;

      // Check network exists
      const network = await networkRepo.findByCode(networkCode);
      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;

      try {
        const stats = await repository.getStatsByNetwork(
          networkCode,
          start,
          end
        );
        res.json(stats);
      } catch (error) {
        // If no measurements found, get all sensors in the network and return default stats
        if (error instanceof NotFoundError) {
          const sensors = await sensorRepo.getSensorsByNetwork(networkCode);
          const response = sensors.map(sensor => ({
            sensorMacAddress: sensor.macAddress,
            measurements: [],
            stats: {
              mean: 0,
              variance: 0,
              upperThreshold: 0,
              lowerThreshold: 0,
              startDate: start,
              endDate: end
            }
          }));
          res.json(response);
          return;
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({
          code: 404,
          name: "NotFoundError",
          message: error.message
        });
        return;
      }
      next(error);
    }
  }
);

// Retrieve only outliers for a set of sensors of a specific network
router.get(
  CONFIG.ROUTES.V1_NETWORKS + "/:networkCode/outliers",
  authenticateUser(),
  async (req, res, next) => {
    try {
      const { networkCode } = req.params;

      // Check network exists
      const network = await networkRepo.findByCode(networkCode);
      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate as string) : undefined;
      const end = endDate ? new Date(endDate as string) : undefined;

      try {
        const outliers = await repository.getOutliersByNetwork(
          networkCode,
          start,
          end
        );

        // Filter out measurements from deleted sensors but keep the sensor MAC address
        const validOutliers = (await Promise.all(outliers.map(async (outlier) => {
          const sensor = await sensorRepo.getSensorByMac(outlier.sensorMacAddress);
          if (sensor === null) {
            return {
              sensorMacAddress: outlier.sensorMacAddress,
              measurements: [],
              stats: {
                mean: 0,
                variance: 0,
                upperThreshold: 0,
                lowerThreshold: 0,
                startDate: start,
                endDate: end
              }
            };
          }
          return outlier;
        })));

        res.json(validOutliers);
      } catch (error) {
        // If no outliers found, return sensor with empty measurements
        if (error instanceof AppError && error.status === 404) {
          // Get all sensors in the network
          const sensors = await sensorRepo.getSensorsByNetwork(networkCode);
          const response = sensors.map(sensor => ({
            sensorMacAddress: sensor.macAddress,
            measurements: [],
            stats: {
              mean: 0,
              variance: 0,
              upperThreshold: 0,
              lowerThreshold: 0,
              startDate: start,
              endDate: end
            }
          }));
          res.json(response);
          return;
        }
        throw error;
      }
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({
          code: 404,
          name: "NotFoundError",
          message: error.message
        });
        return;
      }
      next(error);
    }
  }
);

export default router;
