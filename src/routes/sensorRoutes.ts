import { Router, Request, Response, NextFunction } from "express";
import * as sensorController from "@controllers/sensorController";
import { authenticateUser } from "@middlewares/authMiddleware";
import { UserType } from "@models/UserType";
import measurementRoutes from "./measurementRoutes";
import { NetworkRepository } from "@repositories/networkRepository";
import { GatewayRepository } from "@repositories/GatewayRepository";
import { NotFoundError } from "@models/errors/NotFoundError";
import { AppError } from "@models/errors/AppError";

const router = Router({ mergeParams: true });
const networkRepo = new NetworkRepository();
const gatewayRepo = new GatewayRepository();

// Middleware to check network and gateway existence
const checkNetworkAndGateway = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const networkCode = req.params.networkCode;
    const gatewayMac = req.params.gatewayMac;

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

    next();
  } catch (error) {
    next(error);
  }
};

// Method not allowed handler for root path
router.all("", (req: Request, res: Response, next: NextFunction) => {
  if (!["GET", "POST"].includes(req.method)) {
    res.status(405).json({ message: "Method not allowed" });
    return;
  }
  next();
});

// Get all sensors (Any authenticated user)
router.get("", authenticateUser(), checkNetworkAndGateway, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const gatewayMacAddress = req.params.gatewayMac;
    res.json(await sensorController.getAllSensors(gatewayMacAddress));
  } catch (error) {
    next(error);
  }
});

// Create a new sensor (Admin & Operator)
router.post("", 
  authenticateUser([UserType.Admin, UserType.Operator]),
  checkNetworkAndGateway,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const gatewayMacAddress = req.params.gatewayMac;
      console.log('Request body:', req.body);
      console.log('Gateway MAC from params:', gatewayMacAddress);
      const { macAddress, name, description, variable, unit } = req.body;
      console.log('Extracted MAC address:', macAddress);
      
      if (!macAddress) {
        throw new AppError("MAC address is required", 400);
      }

      if (!variable || !unit) {
        throw new AppError("Variable and unit are required fields", 400);
      }
      
      await sensorController.createSensor(
        gatewayMacAddress, 
        macAddress, 
        name, 
        description,
        variable,
        unit
      );
      res.status(201).send();
    } catch (error) {
      next(error);
    }
  }
);

// Method not allowed handler for sensor MAC path
router.all("/:sensorMac", (req: Request, res: Response, next: NextFunction) => {
  if (!["GET", "PATCH", "DELETE"].includes(req.method)) {
    res.status(405).json({ message: "Method not allowed" });
    return;
  }
  next();
});

// Get a specific sensor (Any authenticated user)
router.get("/:sensorMac", authenticateUser(), checkNetworkAndGateway, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sensorMac = req.params.sensorMac;
    res.json(await sensorController.getSensor(sensorMac));
  } catch (error) {
    next(error);
  }
});

// Update a sensor (Admin & Operator)
router.patch("/:sensorMac", 
  authenticateUser([UserType.Admin, UserType.Operator]),
  checkNetworkAndGateway,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sensorMac = req.params.sensorMac;
      const { macAddress, name, description, variable, unit } = req.body;
      
      if (!macAddress) {
        throw new AppError("MAC address is required", 400);
      }

      await sensorController.updateSensor(sensorMac, macAddress, name, description, variable, unit);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

// Delete a sensor (Admin & Operator)
router.delete("/:sensorMac", 
  authenticateUser([UserType.Admin, UserType.Operator]),
  checkNetworkAndGateway,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const sensorMac = req.params.sensorMac;
      await sensorController.deleteSensor(sensorMac);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

// Nested measurement routes
router.use("/:sensorMac/measurements", measurementRoutes);

export default router;
