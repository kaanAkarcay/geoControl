import request from "supertest";
import { app } from "@app";
import { generateToken } from "@services/authService";
import { beforeAllE2e, afterAllE2e, TEST_USERS } from "@test/e2e/lifecycle";
import { NetworkRepository } from "@repositories/networkRepository";

describe("Network API (e2e)", () => {
  let adminToken: string;
  let operatorToken: string;
  let viewerToken: string;
  let networkRepo: NetworkRepository;

  beforeAll(async () => {
    await beforeAllE2e();
    adminToken = generateToken(TEST_USERS.admin);
    operatorToken = generateToken(TEST_USERS.operator);
    viewerToken = generateToken(TEST_USERS.viewer);
    networkRepo = new NetworkRepository();
  });

  afterAll(async () => {
    await afterAllE2e();
  });

  describe("GET /networks", () => {
    beforeAll(async () => {
      await networkRepo.create({
        code: "E2E_NETWORK",
        name: "E2E Network",
        description: "E2E Test Network",
        gateways: []
      });
    });

    it("should get all networks (admin)", async () => {
      const res = await request(app)
        .get("/api/v1/networks")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.some((n: any) => n.code === "E2E_NETWORK")).toBe(true);
    });

    it("should get all networks (operator)", async () => {
      const res = await request(app)
        .get("/api/v1/networks")
        .set("Authorization", `Bearer ${operatorToken}`);
      expect(res.status).toBe(200);
    });

    it("should get all networks (viewer)", async () => {
      const res = await request(app)
        .get("/api/v1/networks")
        .set("Authorization", `Bearer ${viewerToken}`);
      expect(res.status).toBe(200);
    });

    it("should return 401 if not authenticated", async () => {
      const res = await request(app).get("/api/v1/networks");
      expect(res.status).toBe(401);
    });
  });

  describe("POST /networks", () => {
    const newNetwork = {
      code: "E2E_NEW_NETWORK",
      name: "E2E New Network",
      description: "Created by E2E"
    };

    it("should create network (admin)", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(newNetwork);
      expect(res.status).toBe(201);
      expect(res.body).toEqual({});
      // Verify creation
      const getRes = await request(app)
        .get(`/api/v1/networks/${newNetwork.code}`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body).toMatchObject(newNetwork);
    });

    it("should create network (operator)", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${operatorToken}`)
        .send({ ...newNetwork, code: "E2E_OPERATOR_NETWORK" });
      expect(res.status).toBe(201);
    });

    it("should return 403 for viewer", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${viewerToken}`)
        .send({ ...newNetwork, code: "E2E_VIEWER_NETWORK" });
      expect(res.status).toBe(403);
    });

    it("should return 409 for duplicate code", async () => {
      const res = await request(app)
        .post("/api/v1/networks")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(newNetwork);
      expect(res.status).toBe(409);
    });
  });

  describe("GET /networks/:networkCode", () => {
    it("should get network by code (admin)", async () => {
      const res = await request(app)
        .get("/api/v1/networks/E2E_NETWORK")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.code).toBe("E2E_NETWORK");
    });

    it("should return 404 for non-existent network", async () => {
      const res = await request(app)
        .get("/api/v1/networks/DOES_NOT_EXIST")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /networks/:networkCode", () => {
    it("should update network (admin)", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/E2E_NETWORK")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "E2E Network Updated", description: "Updated desc" });
      expect(res.status).toBe(204);
      // Verify update
      const getRes = await request(app)
        .get("/api/v1/networks/E2E_NETWORK")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(getRes.body.name).toBe("E2E Network Updated");
      expect(getRes.body.description).toBe("Updated desc");
    });

    it("should update network (operator)", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/E2E_OPERATOR_NETWORK")
        .set("Authorization", `Bearer ${operatorToken}`)
        .send({ name: "Operator Updated" });
      expect(res.status).toBe(204);
    });

    it("should return 403 for viewer", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/E2E_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`)
        .send({ name: "Should Fail" });
      expect(res.status).toBe(403);
    });

    it("should return 404 for non-existent network", async () => {
      const res = await request(app)
        .patch("/api/v1/networks/DOES_NOT_EXIST")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Should Fail" });
      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /networks/:networkCode", () => {
    it("should delete network (admin)", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/E2E_NEW_NETWORK")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(204);
      // Verify deletion
      const getRes = await request(app)
        .get("/api/v1/networks/E2E_NEW_NETWORK")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(getRes.status).toBe(404);
    });

    it("should delete network (operator)", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/E2E_OPERATOR_NETWORK")
        .set("Authorization", `Bearer ${operatorToken}`);
      expect(res.status).toBe(204);
    });

    it("should return 403 for viewer", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/E2E_NETWORK")
        .set("Authorization", `Bearer ${viewerToken}`);
      expect(res.status).toBe(403);
    });

    it("should return 404 for non-existent network", async () => {
      const res = await request(app)
        .delete("/api/v1/networks/DOES_NOT_EXIST")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(404);
    });
  });
}); 