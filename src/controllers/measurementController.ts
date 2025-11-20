import { Request, Response } from "express";
import { MeasurementRepository } from "@repositories/MeasurementRepository";
import { MeasurementDAO } from "@models/dao/MeasurementDAO";
import { NetworkRepository } from "@repositories/networkRepository";
import { GatewayRepository } from "@repositories/GatewayRepository";
import { SensorRepository } from "@repositories/SensorRepository";
import AppError from "@models/errors/AppError";
import { NotFoundError } from "@models/errors/NotFoundError";

interface TimeRangeQuery {
    startDate?: string;
    endDate?: string;
}

function validateTimeRange(query: TimeRangeQuery): { start?: Date; end?: Date } | undefined {
    if (!query.startDate && !query.endDate) {
        return undefined;
    }

    const start = query.startDate ? new Date(query.startDate) : undefined;
    const end = query.endDate ? new Date(query.endDate) : undefined;

    if (start && isNaN(start.getTime())) {
        throw new AppError("Invalid startDate format. Use ISO 8601 format", 400);
    }

    if (end && isNaN(end.getTime())) {
        throw new AppError("Invalid endDate format. Use ISO 8601 format", 400);
    }

    if (start && end && start > end) {
        throw new AppError("startDate must be before endDate", 400);
    }

    return { start, end };
}

export async function getMeasurementsBySensor(req: Request, res: Response) {
    const { networkCode, gatewayMac, sensorMac } = req.params;
    const timeRange = validateTimeRange(req.query);

    // Validate network existence
    const networkRepo = new NetworkRepository();
    const network = await networkRepo.findByCode(networkCode);
    if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
    }

    // Validate gateway existence and relationship with network
    const gatewayRepo = new GatewayRepository();
    const gateway = await gatewayRepo.getGatewayByMacAddress(gatewayMac, networkCode);
    if (!gateway) {
        throw new NotFoundError(`Gateway with MAC address ${gatewayMac} not found`);
    }

    // Validate sensor existence and relationship with gateway
    const sensorRepo = new SensorRepository();
    const sensor = await sensorRepo.getSensorByMac(sensorMac);
    if (!sensor) {
        throw new NotFoundError(`Sensor with MAC address ${sensorMac} not found`);
    }
    if (!sensor.gateway || sensor.gateway.macAddress !== gatewayMac) {
        throw new NotFoundError(`Sensor ${sensorMac} does not belong to gateway ${gatewayMac}`);
    }

    if (!sensorMac.match(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/)) {
        throw new AppError("Invalid MAC address format", 400);
    }

    const repo = new MeasurementRepository();
    const measurements = await repo.getMeasurementsBySensorMacAddress(sensorMac, timeRange?.start, timeRange?.end);
    res.json(measurements);
}

export async function getStatsBySensor(req: Request, res: Response) {
    const { sensorMac } = req.params;
    const timeRange = validateTimeRange(req.query);

    if (!sensorMac.match(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/)) {
        throw new AppError("Invalid MAC address format", 400);
    }

    const repo = new MeasurementRepository();
    const stats = await repo.getStatsBySensorMacAddress(sensorMac, timeRange?.start, timeRange?.end);
    res.json(stats);
}

export async function getOutliersBySensor(req: Request, res: Response) {
    const { sensorMac } = req.params;
    const timeRange = validateTimeRange(req.query);

    if (!sensorMac.match(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/)) {
        throw new AppError("Invalid MAC address format", 400);
    }

    const repo = new MeasurementRepository();
    const outliers = await repo.getOutliersBySensorMacAddress(sensorMac, timeRange?.start, timeRange?.end);
    res.json(outliers);
}

export async function getMeasurementsByNetwork(req: Request, res: Response) {
    const { networkCode } = req.params;
    const timeRange = validateTimeRange(req.query);

    if (!networkCode || networkCode.trim().length === 0) {
        throw new AppError("Network code is required", 400);
    }

    const repo = new MeasurementRepository();
    const measurements = await repo.getMeasurementsByNetwork(networkCode, timeRange?.start, timeRange?.end);
    res.json(measurements);
}

export async function getStatsByNetwork(req: Request, res: Response) {
    const { networkCode } = req.params;
    const timeRange = validateTimeRange(req.query);

    if (!networkCode || networkCode.trim().length === 0) {
        throw new AppError("Network code is required", 400);
    }

    const repo = new MeasurementRepository();
    const stats = await repo.getStatsByNetwork(networkCode, timeRange?.start, timeRange?.end);
    res.json(stats);
}

export async function getOutliersByNetwork(req: Request, res: Response) {
    const { networkCode } = req.params;
    const timeRange = validateTimeRange(req.query);

    if (!networkCode || networkCode.trim().length === 0) {
        throw new AppError("Network code is required", 400);
    }

    const repo = new MeasurementRepository();
    const outliers = await repo.getOutliersByNetwork(networkCode, timeRange?.start, timeRange?.end);
    res.json(outliers);
}

export async function addMeasurement(req: Request, res: Response) {
    const { networkCode, gatewayMac, sensorMac } = req.params;
    const measurements = Array.isArray(req.body) ? req.body : [req.body];

    // Validate network existence
    const networkRepo = new NetworkRepository();
    const network = await networkRepo.findByCode(networkCode);
    if (!network) {
        throw new NotFoundError(`Network with code ${networkCode} not found`);
    }

    // Validate gateway existence and relationship with network
    const gatewayRepo = new GatewayRepository();
    const gateway = await gatewayRepo.getGatewayByMacAddress(gatewayMac, networkCode);
    if (!gateway) {
        throw new NotFoundError(`Gateway with MAC address ${gatewayMac} not found`);
    }

    // Validate sensor existence and relationship with gateway
    const sensorRepo = new SensorRepository();
    const sensor = await sensorRepo.getSensorByMac(sensorMac);
    if (!sensor) {
        throw new NotFoundError(`Sensor with MAC address ${sensorMac} not found`);
    }
    if (!sensor.gateway || sensor.gateway.macAddress !== gatewayMac) {
        throw new NotFoundError(`Sensor ${sensorMac} does not belong to gateway ${gatewayMac}`);
    }

    if (!sensorMac.match(/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/)) {
        throw new AppError("Invalid MAC address format", 400);
    }

    const validatedMeasurements = measurements.map(measurement => {
        const { value, createdAt } = measurement;

        if (value === undefined || value === null) {
            throw new AppError("Value is required", 400);
        }

        if (typeof value !== 'number') {
            throw new AppError("Value must be a number", 400);
        }

        if (!createdAt) {
            throw new AppError("createdAt is required", 400);
        }

        // Parse the date and convert to UTC
        const timestamp = new Date(createdAt);
        if (isNaN(timestamp.getTime())) {
            throw new AppError("Invalid createdAt format. Use ISO 8601 format", 400);
        }

        return {
            sensorMacAddress: sensorMac,
            value,
            createdAt: timestamp,
            isOutlier: false // Will be calculated by the repository
        } as Partial<MeasurementDAO>;
    });

    const repo = new MeasurementRepository();
    const results = await repo.addMeasurements(validatedMeasurements);
    res.status(201).json(results);
}
