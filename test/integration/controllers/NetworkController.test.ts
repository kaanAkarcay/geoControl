import { Request, Response, NextFunction } from "express";
import { NetworkController } from "@controllers/networkController";
import { NetworkRepository } from "@repositories/networkRepository";
import { NetworkDAO } from "@dao/NetworkDAO";
import { ConflictError } from "@models/errors/ConflictError";
import { NotFoundError } from "@models/errors/NotFoundError";
import { AppDataSource } from "@database";
import { beforeAllE2e, afterAllE2e } from "@test/e2e/lifecycle";

describe("NetworkController Integration", () => {
  let networkController: NetworkController;
  let networkRepository: NetworkRepository;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  const testNetwork: NetworkDAO = {
    code: "TEST_NETWORK",
    name: "Test Network",
    description: "Test Description",
    gateways: []
  };

  beforeAll(async () => {
    await beforeAllE2e();
    networkRepository = new NetworkRepository();
    networkController = new NetworkController();
  });

  afterAll(async () => {
    await afterAllE2e();
  });

  beforeEach(() => {
    mockRequest = {
      params: {},
      body: {}
    };
    mockResponse = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
      send: jest.fn()
    };
    mockNext = jest.fn();
  });

  describe("getAllNetworks", () => {
    it("should return all networks", async () => {
      // Create a test network first
      await networkRepository.create(testNetwork);

      await networkController.getAllNetworks(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.json).toHaveBeenCalled();
      const responseData = (mockResponse.json as jest.Mock).mock.calls[0][0];
      expect(Array.isArray(responseData)).toBe(true);
      expect(responseData[0]).toMatchObject({
        code: testNetwork.code,
        name: testNetwork.name,
        description: testNetwork.description
      });
    });
  });

  describe("createNetwork", () => {
    it("should create a new network", async () => {
      mockRequest.body = {
        code: "NEW_NETWORK",
        name: "New Network",
        description: "New Description"
      };

      await networkController.createNetwork(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.send).toHaveBeenCalled();

      // Verify the network was created
      const createdNetwork = await networkRepository.findByCode("NEW_NETWORK");
      expect(createdNetwork).toMatchObject(mockRequest.body);
    });

    it("should handle duplicate network code", async () => {
      // First create a network
      await networkRepository.create(testNetwork);

      // Try to create another network with the same code
      mockRequest.body = {
        code: testNetwork.code,
        name: "Duplicate Network",
        description: "Should fail"
      };

      await networkController.createNetwork(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(
        expect.any(ConflictError)
      );
    });
  });

  describe("getNetworkByCode", () => {
    it("should return a network by code", async () => {
      // Create a test network first
      await networkRepository.create(testNetwork);

      mockRequest.params = { networkCode: testNetwork.code };

      await networkController.getNetworkByCode(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          code: testNetwork.code,
          name: testNetwork.name,
          description: testNetwork.description
        })
      );
    });

    it("should handle non-existent network", async () => {
      mockRequest.params = { networkCode: "NON_EXISTENT" };

      await networkController.getNetworkByCode(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(
        expect.any(NotFoundError)
      );
    });
  });

  describe("updateNetwork", () => {
    it("should update an existing network", async () => {
      // Create a test network first
      await networkRepository.create(testNetwork);

      mockRequest.params = { networkCode: testNetwork.code };
      mockRequest.body = {
        name: "Updated Network",
        description: "Updated Description"
      };

      await networkController.updateNetwork(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();

      // Verify the update
      const updatedNetwork = await networkRepository.findByCode(testNetwork.code);
      expect(updatedNetwork).toMatchObject({
        code: testNetwork.code,
        name: "Updated Network",
        description: "Updated Description"
      });
    });

    it("should handle non-existent network", async () => {
      mockRequest.params = { networkCode: "NON_EXISTENT" };
      mockRequest.body = {
        name: "Should Fail"
      };

      await networkController.updateNetwork(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(
        expect.any(NotFoundError)
      );
    });

    it("should handle duplicate network code when changing code", async () => {
      // Create two test networks
      await networkRepository.create(testNetwork);
      await networkRepository.create({
        ...testNetwork,
        code: "EXISTING_NETWORK"
      });

      mockRequest.params = { networkCode: testNetwork.code };
      mockRequest.body = {
        code: "EXISTING_NETWORK"
      };

      await networkController.updateNetwork(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(
        expect.any(ConflictError)
      );
    });
  });

  describe("deleteNetwork", () => {
    it("should delete an existing network", async () => {
      // Create a test network first
      await networkRepository.create(testNetwork);

      mockRequest.params = { networkCode: testNetwork.code };

      await networkController.deleteNetwork(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockResponse.status).toHaveBeenCalledWith(204);
      expect(mockResponse.send).toHaveBeenCalled();

      // Verify the deletion
      const deletedNetwork = await networkRepository.findByCode(testNetwork.code);
      expect(deletedNetwork).toBeNull();
    });

    it("should handle non-existent network", async () => {
      mockRequest.params = { networkCode: "NON_EXISTENT" };

      await networkController.deleteNetwork(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockNext).toHaveBeenCalledWith(
        expect.any(NotFoundError)
      );
    });
  });
}); 