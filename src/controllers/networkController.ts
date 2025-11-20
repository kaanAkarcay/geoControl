import { Request, Response, NextFunction } from "express";
import { NetworkRepository } from "@repositories/networkRepository";
import { NetworkDAO } from "@models/dao/NetworkDAO";
import { Network as NetworkDTO } from "@models/dto/Network";
import { mapNetworkDAOToDTO } from "@services/mapperService";
import { ConflictError } from "../models/errors/ConflictError";
import { NotFoundError } from "../models/errors/NotFoundError";
import { AppError } from "../models/errors/AppError";

export class NetworkController {
  private repository: NetworkRepository;

  constructor() {
    this.repository = new NetworkRepository();
  }

  getAllNetworks = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const networks = await this.repository.findAll();
      res.json(networks.map(mapNetworkDAOToDTO));
    } catch (error) {
      next(error);
    }
  };

  createNetwork = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { code, name, description } = req.body;

      if (!code || typeof code !== 'string') {
        throw new AppError("Network code is required and must be a string", 400);
      }
      if (!name || typeof name !== 'string') {
        throw new AppError("Network name is required and must be a string", 400);
      }
      if (description !== undefined && typeof description !== 'string') {
        throw new AppError("Network description must be a string", 400);
      }

      const existingNetwork = await this.repository.findByCode(code);
      if (existingNetwork) {
        throw new ConflictError(`Network with code ${code} already exists`);
      }

      const network = new NetworkDAO();
      network.code = code;
      network.name = name;
      network.description = description;

      await this.repository.create(network);
      res.status(201).send();
    } catch (error) {
      next(error);
    }
  };

  getNetworkByCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { networkCode } = req.params;
      const network = await this.repository.findByCode(networkCode);

      if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      res.json(mapNetworkDAOToDTO(network));
    } catch (error) {
      next(error);
    }
  };

  updateNetwork = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { networkCode } = req.params;
      const { code, name, description } = req.body;

      if (code === "") {
        throw new AppError("Network code cannot be empty", 400);
      }
      if (code !== undefined && typeof code !== 'string') {
        throw new AppError("Network code must be a string", 400);
      }
      if (name !== undefined && typeof name !== 'string') {
        throw new AppError("Network name must be a string", 400);
      }
      if (description !== undefined && typeof description !== 'string') {
        throw new AppError("Network description must be a string", 400);
      }

      const existingNetwork = await this.repository.findByCode(networkCode);
      if (!existingNetwork) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      // If code is being changed, check if new code already exists
      if (code && code !== networkCode) {
        const networkWithNewCode = await this.repository.findByCode(code);
        if (networkWithNewCode) {
          throw new ConflictError(`Network with code ${code} already exists`);
        }
      }

      await this.repository.update(networkCode, { code, name, description });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };

  deleteNetwork = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { networkCode } = req.params;

      const existingNetwork = await this.repository.findByCode(networkCode);
      if (!existingNetwork) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
      }

      await this.repository.delete(networkCode);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  };
} 