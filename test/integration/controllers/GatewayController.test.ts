import request from "supertest";
import { app } from "@app";
import { AppDataSource } from "@database";
import { GatewayDAO } from "@dao/GatewayDAO";
import { NetworkDAO } from "@dao/NetworkDAO";
import { UserDAO } from "@dao/UserDAO";
import { UserType } from "@models/UserType";
import { initializeTestDataSource, closeTestDataSource } from "@test/setup/test-datasource";
import { CONFIG } from "@config";

describe("Gateway API Integration Tests", () => {
  let testNetwork: NetworkDAO;
  let testUser: UserDAO;
  let authToken: string;

  beforeAll(async () => {
    // Initialize test database
    await initializeTestDataSource();

    // Create test network
    const networkRepo = AppDataSource.getRepository(NetworkDAO);
    testNetwork = await networkRepo.save({
      code: "TEST_NETWORK",
      name: "Test Network",
      description: "Test Description"
    });

    // Create test user
    const userRepo = AppDataSource.getRepository(UserDAO);
    testUser = await userRepo.save({
      username: "testuser",
      password: "testpass", // In a real app, this should be hashed
      type: UserType.Admin
    });

    // Get auth token
    const response = await request(app)
      .post(CONFIG.ROUTES.V1_AUTH)
      .send({
        username: "testuser",
        password: "testpass"
      });

    authToken = response.body.token;
  });

  afterAll(async () => {
    // Clean up test data
    await closeTestDataSource();
  });

  describe("GET /api/v1/networks/:networkCode/gateways", () => {
    it("should return all gateways for a network", async () => {
      // Create test gateway
      const gatewayRepo = AppDataSource.getRepository(GatewayDAO);
      await gatewayRepo.save({
        macAddress: "00:11:22:33:44:55",
        name: "Test Gateway",
        description: "Test Description",
        networkCode: testNetwork.code
      });

      const response = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code))
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({
        macAddress: "00:11:22:33:44:55",
        name: "Test Gateway",
        description: "Test Description"
      });
    });
  });

  describe("POST /api/v1/networks/:networkCode/gateways", () => {
    it("should create a new gateway", async () => {
      const response = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code))
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          macAddress: "AA:BB:CC:DD:EE:FF",
          name: "New Gateway",
          description: "New Description"
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        macAddress: "AA:BB:CC:DD:EE:FF",
        name: "New Gateway",
        description: "New Description",
        networkCode: testNetwork.code
      });
    }, 10000);

    it("should return 409 when creating gateway with existing MAC", async () => {
      const response = await request(app)
        .post(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code))
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          macAddress: "00:11:22:33:44:55",
          name: "Duplicate Gateway",
          description: "Should Fail"
        });

      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty("message", "Gateway with MAC address '00:11:22:33:44:55' already exists");
    }, 10000);
  });

  describe("GET /api/v1/networks/:networkCode/gateways/:gatewayMac", () => {
    it("should return gateway by MAC address", async () => {
      const response = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        macAddress: "00:11:22:33:44:55",
        name: "Test Gateway",
        description: "Test Description",
        networkCode: testNetwork.code
      });
    });

    it("should return 404 for non-existent gateway", async () => {
      const response = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code) + "/FF:FF:FF:FF:FF:FF")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("message", "Gateway with MAC address 'FF:FF:FF:FF:FF:FF' not found");
    }, 10000);
  });

  describe("PATCH /api/v1/networks/:networkCode/gateways/:gatewayMac", () => {
    it("should update gateway", async () => {
      const response = await request(app)
        .patch(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          name: "Updated Gateway",
          description: "Updated Description"
        });

      expect(response.status).toBe(204);

      // Verify the update by getting the gateway
      const getResponse = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${authToken}`);

      expect(getResponse.status).toBe(200);
      expect(getResponse.body).toMatchObject({
        macAddress: "00:11:22:33:44:55",
        name: "Updated Gateway",
        description: "Updated Description",
        networkCode: testNetwork.code
      });
    }, 10000);

    it("should return 404 when updating non-existent gateway", async () => {
      const response = await request(app)
        .patch(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code) + "/FF:FF:FF:FF:FF:FF")
        .set("Authorization", `Bearer ${authToken}`)
        .send({
          name: "Non-existent Gateway",
          description: "Should Fail"
        });

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty("message", "Gateway with MAC address 'FF:FF:FF:FF:FF:FF' not found");
    }, 10000);
  });

  describe("DELETE /api/v1/networks/:networkCode/gateways/:gatewayMac", () => {
    it("should delete gateway", async () => {
      const response = await request(app)
        .delete(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${authToken}`);

      expect(response.status).toBe(204);

      // Verify gateway is deleted
      const getResponse = await request(app)
        .get(CONFIG.ROUTES.V1_GATEWAYS.replace(":networkCode", testNetwork.code) + "/00:11:22:33:44:55")
        .set("Authorization", `Bearer ${authToken}`);

      expect(getResponse.status).toBe(404);
      expect(getResponse.body).toHaveProperty("message", "Gateway with MAC address '00:11:22:33:44:55' not found");
    }, 10000);
  });
}); 