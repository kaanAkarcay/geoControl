import { AppDataSource } from "@database";
import { MeasurementDAO } from "@models/dao/MeasurementDAO";
import { SensorDAO } from "@dao/SensorDAO";
import { Repository, FindOptionsWhere, Between, SelectQueryBuilder, In } from "typeorm";
import AppError from "@models/errors/AppError";
import { NotFoundError } from "@models/errors/NotFoundError";
import { Measurement } from "@models/dto/Measurement";
import { Measurements } from "@models/dto/Measurements";
import { Stats } from "@models/dto/Stats";

export class MeasurementRepository {
    private repository: Repository<MeasurementDAO>;

    constructor() {
        this.repository = AppDataSource.getRepository(MeasurementDAO);
    }

    private createBaseQuery(): SelectQueryBuilder<MeasurementDAO> {
        return this.repository
            .createQueryBuilder("measurement")
            .leftJoinAndSelect("measurement.sensor", "sensor");
    }

    private addTimeRangeFilter(
        query: SelectQueryBuilder<MeasurementDAO>,
        startDate?: Date,
        endDate?: Date
    ): SelectQueryBuilder<MeasurementDAO> {
        if (startDate && endDate) {
            // If dates are inverted, throw an error
            if (startDate > endDate) {
                throw new AppError("startDate must be before endDate", 400);
            }
            query.andWhere("measurement.createdAt BETWEEN :startDate AND :endDate", {
                startDate,
                endDate
            });
        }
        return query;
    }

    private addNetworkJoins(query: SelectQueryBuilder<MeasurementDAO>): SelectQueryBuilder<MeasurementDAO> {
        return query
            .innerJoin("sensor.gateway", "gateway")
            .innerJoin("gateway.network", "network");
    }

    private mapToDTO(measurements: MeasurementDAO[], startDate?: Date, endDate?: Date, includeMeasurements: boolean = true): Measurements {
        const stats = this.calculateStats(measurements);
        const response: Measurements = {
            sensorMacAddress: measurements[0]?.sensorMacAddress || ''
        };

        if (includeMeasurements) {
            const mappedMeasurements: Measurement[] = measurements.map(m => ({
                createdAt: m.createdAt,
                value: m.value,
                isOutlier: m.isOutlier
            }));
            response.measurements = mappedMeasurements;
        }

        // Always include stats when measurements are included
        if (stats || includeMeasurements) {
            response.stats = {
                mean: stats?.mean || 0,
                variance: stats?.variance || 0,
                upperThreshold: stats ? stats.mean + 2 * Math.sqrt(stats.variance) : 0,
                lowerThreshold: stats ? stats.mean - 2 * Math.sqrt(stats.variance) : 0,
                startDate,
                endDate
            };
        }

        return response;
    }

    async getMeasurementsBySensorMacAddress(
        sensorMacAddress: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<Measurements> {
        const query = this.createBaseQuery()
            .where("measurement.sensorMacAddress = :sensorMacAddress", { sensorMacAddress });
        
        this.addTimeRangeFilter(query, startDate, endDate);
        query.orderBy("measurement.createdAt", "DESC");

        const measurements = await query.getMany();
        if (!measurements.length) {
            throw new NotFoundError(`No measurements found for sensor '${sensorMacAddress}'${
                startDate && endDate ? ` between ${startDate.toISOString()} and ${endDate.toISOString()}` : ''
            }`);
        }

        return this.mapToDTO(measurements, startDate, endDate, true);
    }

    async getStatsBySensorMacAddress(
        sensorMacAddress: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<Measurements> {
        const query = this.createBaseQuery()
            .where("measurement.sensorMacAddress = :sensorMacAddress", { sensorMacAddress });
        
        this.addTimeRangeFilter(query, startDate, endDate);
        query.orderBy("measurement.createdAt", "DESC");

        const measurements = await query.getMany();
        
        // If no measurements found, return empty measurements with default stats
        if (!measurements.length) {
            return {
                sensorMacAddress,
                measurements: [],
                stats: {
                    mean: 0,
                    variance: 0,
                    upperThreshold: 0,
                    lowerThreshold: 0,
                    startDate,
                    endDate
                }
            };
        }

        return this.mapToDTO(measurements, startDate, endDate, false);
    }

    async getOutliersBySensorMacAddress(
        sensorMacAddress: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<Measurements> {
        // First get all measurements to calculate stats
        const query = this.createBaseQuery()
            .where("measurement.sensorMacAddress = :sensorMacAddress", { sensorMacAddress });
        
        this.addTimeRangeFilter(query, startDate, endDate);
        query.orderBy("measurement.createdAt", "DESC");

        const allMeasurements = await query.getMany();
        
        // If no measurements found, return empty measurements with default stats
        if (!allMeasurements.length) {
            return {
                sensorMacAddress,
                measurements: [],
                stats: {
                    mean: 0,
                    variance: 0,
                    upperThreshold: 0,
                    lowerThreshold: 0,
                    startDate,
                    endDate
                }
            };
        }

        // Filter outliers but keep all measurements for stats calculation
        const outlierMeasurements = allMeasurements.filter(m => m.isOutlier);
        
        // Use all measurements for stats but only return outliers in measurements array
        const response = this.mapToDTO(allMeasurements, startDate, endDate, false);
        response.measurements = outlierMeasurements.map(m => ({
            createdAt: m.createdAt,
            value: m.value,
            isOutlier: m.isOutlier
        }));

        return response;
    }

    async getMeasurementsByNetwork(
        networkCode: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<Measurements[]> {
        const query = this.createBaseQuery();
        this.addNetworkJoins(query);
        
        query.where("network.code = :networkCode", { networkCode });
        this.addTimeRangeFilter(query, startDate, endDate);
        query.orderBy("measurement.createdAt", "DESC");

        const measurements = await query.getMany();
        
        // If no measurements found and dates are provided, return sensors with empty measurements
        if (!measurements.length && startDate && endDate) {
            // Get all sensors in the network
            const sensorsQuery = this.repository
                .createQueryBuilder("measurement")
                .select("DISTINCT measurement.sensorMacAddress")
                .innerJoin("measurement.sensor", "sensor")
                .innerJoin("sensor.gateway", "gateway")
                .innerJoin("gateway.network", "network")
                .where("network.code = :networkCode", { networkCode });
            
            const sensors = await sensorsQuery.getRawMany();
            
            // Return each sensor with empty measurements array
            return sensors.map(sensor => ({
                sensorMacAddress: sensor.sensorMacAddress,
                measurements: [],
                stats: {
                    mean: 0,
                    variance: 0,
                    upperThreshold: 0,
                    lowerThreshold: 0,
                    startDate,
                    endDate
                }
            }));
        }
        
        // If no measurements found and no dates provided, throw error (invalid network)
        if (!measurements.length) {
            throw new NotFoundError(`No measurements found for network '${networkCode}'`);
        }

        // Group measurements by sensor
        const measurementsBySensor = measurements.reduce((acc, m) => {
            if (!acc[m.sensorMacAddress]) {
                acc[m.sensorMacAddress] = [];
            }
            acc[m.sensorMacAddress].push(m);
            return acc;
        }, {} as Record<string, MeasurementDAO[]>);

        // Map each sensor's measurements to DTO
        return Object.entries(measurementsBySensor).map(([sensorMac, sensorMeasurements]) => 
            this.mapToDTO(sensorMeasurements, startDate, endDate, true)
        );
    }

    async getStatsByNetwork(
        networkCode: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<Measurements[]> {
        const query = this.createBaseQuery();
        this.addNetworkJoins(query);
        
        query.where("network.code = :networkCode", { networkCode });
        this.addTimeRangeFilter(query, startDate, endDate);
        query.orderBy("measurement.createdAt", "DESC");

        const measurements = await query.getMany();
        if (!measurements.length) {
            throw new NotFoundError(`No measurements found for network '${networkCode}'${
                startDate && endDate ? ` between ${startDate.toISOString()} and ${endDate.toISOString()}` : ''
            }`);
        }

        // Group measurements by sensor
        const measurementsBySensor = measurements.reduce((acc, m) => {
            if (!acc[m.sensorMacAddress]) {
                acc[m.sensorMacAddress] = [];
            }
            acc[m.sensorMacAddress].push(m);
            return acc;
        }, {} as Record<string, MeasurementDAO[]>);

        // Map each sensor's measurements to DTO
        return Object.entries(measurementsBySensor).map(([sensorMac, sensorMeasurements]) => 
            this.mapToDTO(sensorMeasurements, startDate, endDate, false)
        );
    }

    async getOutliersByNetwork(
        networkCode: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<Measurements[]> {
        // First get all measurements to calculate stats
        const query = this.createBaseQuery();
        this.addNetworkJoins(query);
        
        query.where("network.code = :networkCode", { networkCode });
        this.addTimeRangeFilter(query, startDate, endDate);
        query.orderBy("measurement.createdAt", "DESC");

        const allMeasurements = await query.getMany();
        if (!allMeasurements.length) {
            throw new AppError(`No measurements found for network '${networkCode}'${
                startDate && endDate ? ` between ${startDate.toISOString()} and ${endDate.toISOString()}` : ''
            }`, 404);
        }

        // Group all measurements by sensor
        const measurementsBySensor = allMeasurements.reduce((acc, m) => {
            if (!acc[m.sensorMacAddress]) {
                acc[m.sensorMacAddress] = [];
            }
            acc[m.sensorMacAddress].push(m);
            return acc;
        }, {} as Record<string, MeasurementDAO[]>);

        // For each sensor, calculate stats from all measurements but only return outliers
        const sensorsWithOutliers = Object.entries(measurementsBySensor)
            .map(([sensorMac, sensorMeasurements]) => {
                const outlierMeasurements = sensorMeasurements.filter(m => m.isOutlier);
                if (outlierMeasurements.length === 0) return null;

                // Use all measurements for stats but only return outliers in measurements array
                const response = this.mapToDTO(sensorMeasurements, startDate, endDate, false);
                response.measurements = outlierMeasurements.map(m => ({
                    createdAt: m.createdAt,
                    value: m.value,
                    isOutlier: m.isOutlier
                }));

                return response;
            })
            .filter((response): response is Measurements => response !== null);

        if (!sensorsWithOutliers.length) {
            throw new AppError(`No outlier measurements found for network '${networkCode}'${
                startDate && endDate ? ` between ${startDate.toISOString()} and ${endDate.toISOString()}` : ''
            }`, 404);
        }

        return sensorsWithOutliers;
    }

    async addMeasurement(measurement: Partial<MeasurementDAO>): Promise<Measurement> {
        if (!measurement.sensorMacAddress || measurement.value === undefined) {
            throw new AppError('Sensor MAC address and value are required', 400);
        }

        // Ensure the sensor exists
        const sensorRepo = AppDataSource.getRepository(SensorDAO);
        const sensor = await sensorRepo.findOne({ 
            where: { macAddress: measurement.sensorMacAddress } 
        });

        if (!sensor) {
            throw new NotFoundError(`Sensor with MAC address '${measurement.sensorMacAddress}' not found`);
        }

        // First save the new measurement (initially not an outlier)
        const newMeasurement = this.repository.create({
            ...measurement,
            isOutlier: false,
            sensor,
            createdAt: measurement.createdAt || new Date()
        });
        await this.repository.save(newMeasurement);

        // Get all measurements for this sensor to calculate new stats
        const query = this.createBaseQuery()
            .where("measurement.sensorMacAddress = :sensorMacAddress", { sensorMacAddress: measurement.sensorMacAddress })
            .orderBy("measurement.createdAt", "DESC");

        const allMeasurements = await query.getMany();
        const stats = this.calculateStats(allMeasurements);

        if (stats) {
            const upperThreshold = stats.mean + 2 * Math.sqrt(stats.variance);
            const lowerThreshold = stats.mean - 2 * Math.sqrt(stats.variance);

            // Update isOutlier for all measurements based on new thresholds
            await Promise.all(allMeasurements.map(async (m) => {
                const isOutlier = m.value > upperThreshold || m.value < lowerThreshold;
                if (m.isOutlier !== isOutlier) {
                    m.isOutlier = isOutlier;
                    await this.repository.save(m);
                }
            }));

            // Get the updated new measurement
            const updatedMeasurement = await this.repository.findOne({
                where: { id: newMeasurement.id }
            });

            if (!updatedMeasurement) {
                throw new AppError('Failed to retrieve updated measurement', 500);
            }

            return {
                createdAt: updatedMeasurement.createdAt,
                value: updatedMeasurement.value,
                isOutlier: updatedMeasurement.isOutlier
            };
        }

        // If there aren't enough measurements for stats, return the measurement as non-outlier
        return {
            createdAt: newMeasurement.createdAt,
            value: newMeasurement.value,
            isOutlier: false
        };
    }

    async addMeasurements(measurements: Partial<MeasurementDAO>[]): Promise<Measurement[]> {
        if (!measurements.length) {
            throw new AppError('At least one measurement is required', 400);
        }

        const sensorMacAddress = measurements[0].sensorMacAddress;
        if (!sensorMacAddress) {
            throw new AppError('Sensor MAC address is required', 400);
        }

        // Ensure the sensor exists
        const sensorRepo = AppDataSource.getRepository(SensorDAO);
        const sensor = await sensorRepo.findOne({ 
            where: { macAddress: sensorMacAddress } 
        });

        if (!sensor) {
            throw new NotFoundError(`Sensor with MAC address '${sensorMacAddress}' not found`);
        }

        // First save all measurements (initially not outliers)
        const newMeasurements = measurements.map(m => this.repository.create({
            ...m,
            isOutlier: false,
            sensor
        }));
        
        await this.repository.save(newMeasurements);

        // Get all measurements for this sensor to calculate new stats
        const query = this.createBaseQuery()
            .where("measurement.sensorMacAddress = :sensorMacAddress", { sensorMacAddress })
            .orderBy("measurement.createdAt", "DESC");

        const allMeasurements = await query.getMany();
        const stats = this.calculateStats(allMeasurements);

        if (stats) {
            const upperThreshold = stats.mean + 2 * Math.sqrt(stats.variance);
            const lowerThreshold = stats.mean - 2 * Math.sqrt(stats.variance);

            // Update isOutlier for all measurements based on new thresholds
            await Promise.all(allMeasurements.map(async (m) => {
                const isOutlier = m.value > upperThreshold || m.value < lowerThreshold;
                if (m.isOutlier !== isOutlier) {
                    m.isOutlier = isOutlier;
                    await this.repository.save(m);
                }
            }));

            // Get the updated new measurements
            const updatedMeasurements = await this.repository.find({
                where: { 
                    id: In(newMeasurements.map(m => m.id))
                }
            });

            return updatedMeasurements.map(m => ({
                createdAt: m.createdAt,
                value: m.value,
                isOutlier: m.isOutlier
            }));
        }

        // If there aren't enough measurements for stats, return the measurements as non-outliers
        return newMeasurements.map(m => ({
            createdAt: m.createdAt,
            value: m.value,
            isOutlier: false
        }));
    }

    private calculateStats(measurements: MeasurementDAO[]): { mean: number; variance: number } | null {
        if (measurements.length < 2) {
            return null; // Need at least 2 measurements to calculate variance
        }

        const values = measurements.map(m => m.value);
        const mean = values.reduce((a, b) => a + b) / values.length;
        const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;

        return { mean, variance };
    }
}
