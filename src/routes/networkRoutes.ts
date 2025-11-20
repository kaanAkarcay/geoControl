import { Router } from "express";
import { NetworkController } from "@controllers/networkController";
import { authenticateUser } from "@middlewares/authMiddleware";
import { UserType } from "@models/UserType";

const router = Router();
const networkController = new NetworkController();

// Handle unsupported methods for root path
router.all("", (req, res, next) => {
  if (!["GET", "POST"].includes(req.method)) {
    res.status(405).json({ code: 405, name: "MethodNotAllowed", message: "Method not allowed" });
    return;
  }
  next();
});

// Get all networks (Any authenticated user)
router.get("", authenticateUser(), networkController.getAllNetworks);

// Create a new network (Admin & Operator)
router.post("", 
  authenticateUser([UserType.Admin, UserType.Operator]), 
  networkController.createNetwork
);

// Handle unsupported methods for /:networkCode
router.all("/:networkCode", (req, res, next) => {
  if (!["GET", "PATCH", "DELETE"].includes(req.method)) {
    res.status(405).json({ code: 405, name: "MethodNotAllowed", message: "Method not allowed" });
    return;
  }
  next();
});

// Get a specific network (Any authenticated user)
router.get("/:networkCode", authenticateUser(), networkController.getNetworkByCode);

// Update a network (Admin & Operator)
router.patch("/:networkCode", 
  authenticateUser([UserType.Admin, UserType.Operator]), 
  networkController.updateNetwork
);

// Delete a network (Admin & Operator)
router.delete("/:networkCode", 
  authenticateUser([UserType.Admin, UserType.Operator]), 
  networkController.deleteNetwork
);

export default router;
