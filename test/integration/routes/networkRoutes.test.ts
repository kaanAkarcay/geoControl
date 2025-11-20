import request from "supertest";
import { app } from "@app";
import { generateToken } from "@services/authService";
import { beforeAllE2e, afterAllE2e, TEST_USERS } from "@test/e2e/lifecycle";
import { NetworkRepository } from "@repositories/networkRepository";

describe("Network Routes Integration", () => {
  let adminToken: string;
  let operatorToken: string;
  let viewerToken: string;
  let networkRepository: NetworkRepository;

  beforeAll(async () => {
    await beforeAllE2e();
    
    // Generate tokens for different user types
    adminToken = generateToken(TEST_USERS.admin);
    operatorToken = generateToken(TEST_USERS.operator);
    viewerToken = generateToken(TEST_USERS.viewer);

    networkRepository = new NetworkRepository();
  });

  afterAll(async () => {
    await afterAllE2e();
  });

  describe("GET /networks", () => {
    it("should get all networks (any authenticated user)", async () => {
      // Create a test network first
      await networkRepository.create({
        code: "TEST_NETWORK",
        name: "Test Network",
        description: "Network for testing",
        gateways: []
      });

      const res = await request(app)
        .get("/api/v1/networks")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toMatchObject({
        code: "TEST_NETWORK",
        name: "Test Network",
        description: "Network for testing"
      });
    });

    it("should return 401 when unauthorized", async () => {
      const res = await request(app)
        .get("/api/v1/networks");

      expect(res.status).toBe(401);
    });
  });

  describe("POST /networks", () => {
    const testNetwork = {
      code: "NEW_NETWORK",
      name: "New Network",
      description: "Network for testing"
    };

    it("should create network (admin)", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(testNetwork);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({});

      // Verify the network was created by fetching it
      const getRes = await request(app)
        .get("/api/v1/networks/NEW_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(getRes.status).toBe(200);
      expect(getRes.body).toMatchObject(testNetwork);
    });

    it("should create network (operator)", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${operatorToken}`)
        .send({
          ...testNetwork,
          code: "OPERATOR_NETWORK"
        });

      expect(res.status).toBe(201);
    });

    it("should return 403 when viewer tries to create", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${viewerToken}`)
        .send(testNetwork);

      expect(res.status).toBe(403);
    });

    it("should return 409 when creating duplicate network code", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(testNetwork);

      expect(res.status).toBe(409);
    });
  });

  describe("GET /networks/:networkCode", () => {
    it("should get network by code (any authenticated user)", async () => {
      const res = await request(app)
        .get("/api/v1/networks/TEST_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        code: "TEST_NETWORK",
        name: "Test Network",
        description: "Network for testing"
      });
    });

    it("should return 404 for non-existent network", async () => {
      const res = await request(app)
        .get("/api/v1/networks/NON_EXISTENT")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /networks/:networkCode", () => {
    it("should update network (admin)", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/TEST_NETWORK")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Updated Network",
          description: "Updated description"
        });

      expect(res.status).toBe(204);

      // Verify update
      const getRes = await request(app)
        .get("/api/v1/networks/TEST_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(getRes.body.name).toBe("Updated Network");
      expect(getRes.body.description).toBe("Updated description");
    });

    it("should update network (operator)", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/OPERATOR_NETWORK")
        .set("Authorization", `Bearer ${operatorToken}`)
        .send({
          name: "Operator Updated Network"
        });

      expect(res.status).toBe(204);
    });

    it("should return 403 when viewer tries to update", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/TEST_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`)
        .send({
          name: "Should Fail"
        });

      expect(res.status).toBe(403);
    });

    it("should return 404 for non-existent network", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/NON_EXISTENT")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
          name: "Should Fail"
        });

      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /networks/:networkCode", () => {
    it("should delete network (admin)", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/TEST_NETWORK")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(204);

      // Verify deletion
      const getRes = await request(app)
        .get("/api/v1/networks/TEST_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(getRes.status).toBe(404);
    });

    it("should delete network (operator)", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/OPERATOR_NETWORK")
        .set("Authorization", `Bearer ${operatorToken}`);

      expect(res.status).toBe(204);
    });

    it("should return 403 when viewer tries to delete", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/TEST_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(res.status).toBe(403);
    });

    it("should return 404 for non-existent network", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/NON_EXISTENT")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });
}); 