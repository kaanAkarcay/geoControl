import { Router, Request, Response, NextFunction } from "express";
import * as gatewayController from "@controllers/gatewayController";
import { authenticateUser } from "@middlewares/authMiddleware";
import { UserType } from "@models/UserType";
import sensorRoutes from "./sensorRoutes";

const router = Router({ mergeParams: true });

// Method not allowed handler for root path
router.all("", (req: Request, res: Response, next: NextFunction) => {
  if (!["GET", "POST"].includes(req.method)) {
    res.status(405).json({ code: 405, name: "MethodNotAllowed", message: "Method not allowed" });
    return;
  }
  next();
});

// Get all gateways (Any authenticated user)
router.get("", authenticateUser(), async (req, res, next) => {
  try {
    const networkCode = req.params.networkCode;
    res.json(await gatewayController.getAllGateways(networkCode));
  } catch (error) {
    next(error);
  }
});

// Create a new gateway (Admin & Operator)
router.post("", 
  authenticateUser([UserType.Admin, UserType.Operator]), 
  async (req, res, next) => {
    try {
      const networkCode = req.params.networkCode;
      const gateway = await gatewayController.createGateway(networkCode, req.body);
      res.status(201).json(gateway);
    } catch (error) {
      next(error);
    }
  }
);

// Handle unsupported methods for /:gatewayMac
router.all("/:gatewayMac", (req, res, next) => {
  if (!["GET", "PATCH", "DELETE"].includes(req.method)) {
    res.status(405).json({ code: 405, name: "MethodNotAllowed", message: "Method not allowed" });
    return;
  }
  next();
});

// Get a specific gateway (Any authenticated user)
router.get("/:gatewayMac", authenticateUser(), async (req, res, next) => {
  try {
    const networkCode = req.params.networkCode;
    const gatewayMac = req.params.gatewayMac;
    res.json(await gatewayController.getGateway(gatewayMac, networkCode));
  } catch (error) {
    next(error);
  }
});

// Update a gateway (Admin & Operator)
router.patch("/:gatewayMac", 
  authenticateUser([UserType.Admin, UserType.Operator]), 
  async (req, res, next) => {
    try {
      const networkCode = req.params.networkCode;
      const gatewayMac = req.params.gatewayMac;
      const gateway = await gatewayController.updateGateway(networkCode, gatewayMac, req.body);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

// Delete a gateway (Admin & Operator)
router.delete("/:gatewayMac", 
  authenticateUser([UserType.Admin, UserType.Operator]), 
  async (req, res, next) => {
    try {
      const networkCode = req.params.networkCode;
      const gatewayMac = req.params.gatewayMac;
      await gatewayController.deleteGateway(networkCode, gatewayMac);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);

// Nested sensor routes
router.use("/:gatewayMac/sensors", sensorRoutes);

export default router;
