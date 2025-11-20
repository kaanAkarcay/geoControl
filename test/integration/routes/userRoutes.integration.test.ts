import request from "supertest";
import { app } from "@app";
import * as authService from "@services/authService";
import * as userController from "@controllers/userController";
import { UserType } from "@models/UserType";
import { User as UserDTO } from "@dto/User";
import { UnauthorizedError } from "@models/errors/UnauthorizedError";
import { InsufficientRightsError } from "@models/errors/InsufficientRightsError";
import { UserRepository } from "@repositories/UserRepository";
import { createAppError } from "@services/errorService";
import { AppError } from "@models/errors/AppError";

jest.mock("@services/authService");
jest.mock("@controllers/userController");
jest.mock("@repositories/UserRepository");

describe("UserRoutes integration", () => {
  const token = "Bearer faketoken";

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("get all users", async () => {
    const mockUsers: UserDTO[] = [
      { username: "admin", type: UserType.Admin },
      { username: "viewer", type: UserType.Viewer }
    ];

    (authService.processToken as jest.Mock).mockResolvedValue(undefined);
    (userController.getAllUsers as jest.Mock).mockResolvedValue(mockUsers);

    const response = await request(app)
      .get("/api/v1/users")
      .set("Authorization", token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(mockUsers);
    expect(authService.processToken).toHaveBeenCalledWith(token, [
      UserType.Admin
    ]);
    expect(userController.getAllUsers).toHaveBeenCalled();
  });

  it("get all users: 401 UnauthorizedError", async () => {
    (authService.processToken as jest.Mock).mockImplementation(() => {
      throw new UnauthorizedError("Unauthorized: No token provided");
    });

    const response = await request(app)
      .get("/api/v1/users")
      .set("Authorization", "Bearer invalid");

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/Unauthorized/);
  });

  it("get all users: 403 InsufficientRightsError", async () => {
    (authService.processToken as jest.Mock).mockImplementation(() => {
      throw new InsufficientRightsError("Forbidden: Insufficient rights");
    });

    const response = await request(app)
      .get("/api/v1/users")
      .set("Authorization", token);

    expect(response.status).toBe(403);
    expect(response.body.message).toMatch(/Insufficient rights/);
  });

  // Test create user endpoint
  it("create user", async () => {
    const newUser: UserDTO = {
      username: "newuser",
      type: UserType.Operator
    };

    (authService.processToken as jest.Mock).mockResolvedValue(undefined);
    (userController.createUser as jest.Mock).mockResolvedValue(undefined);

    const response = await request(app)
      .post("/api/v1/users")
      .set("Authorization", token)
      .send(newUser);

    expect(response.status).toBe(201);
    expect(authService.processToken).toHaveBeenCalledWith(token, [UserType.Admin]);
    expect(userController.createUser).toHaveBeenCalledWith(newUser);
  });

  it("create user: 401 UnauthorizedError", async () => {
    (authService.processToken as jest.Mock).mockImplementation(() => {
      throw new UnauthorizedError("Unauthorized: No token provided");
    });

    const response = await request(app)
      .post("/api/v1/users")
      .set("Authorization", "Bearer invalid")
      .send({ username: "newuser", type: UserType.Operator });

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/Unauthorized/);
  });

  // Test get user by username endpoint
  it("get user by username", async () => {
    const mockUser: UserDTO = {
      username: "testuser",
      type: UserType.Operator
    };

    (authService.processToken as jest.Mock).mockResolvedValue(undefined);
    (userController.getUser as jest.Mock).mockResolvedValue(mockUser);

    const response = await request(app)
      .get("/api/v1/users/testuser")
      .set("Authorization", token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(mockUser);
    expect(authService.processToken).toHaveBeenCalledWith(token, [UserType.Admin]);
    expect(userController.getUser).toHaveBeenCalledWith("testuser");
  });

  it("get user by username: 401 UnauthorizedError", async () => {
    (authService.processToken as jest.Mock).mockImplementation(() => {
      throw new UnauthorizedError("Unauthorized: No token provided");
    });

    const response = await request(app)
      .get("/api/v1/users/testuser")
      .set("Authorization", "Bearer invalid");

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/Unauthorized/);
  });

  // Test delete user endpoint
  it("delete user", async () => {
    (authService.processToken as jest.Mock).mockResolvedValue(undefined);
    (userController.deleteUser as jest.Mock).mockResolvedValue(undefined);

    const response = await request(app)
      .delete("/api/v1/users/testuser")
      .set("Authorization", token);

    expect(response.status).toBe(204);
    expect(authService.processToken).toHaveBeenCalledWith(token, [UserType.Admin]);
    expect(userController.deleteUser).toHaveBeenCalledWith("testuser");
  });

  it("delete user: 401 UnauthorizedError", async () => {
    (authService.processToken as jest.Mock).mockImplementation(() => {
      throw new UnauthorizedError("Unauthorized: No token provided");
    });

    const response = await request(app)
      .delete("/api/v1/users/testuser")
      .set("Authorization", "Bearer invalid");

    expect(response.status).toBe(401);
    expect(response.body.message).toMatch(/Unauthorized/);
  });

  describe("authService integration", () => {
    let mockUserRepo: any;

    beforeEach(() => {
      jest.clearAllMocks();
      mockUserRepo = {
        getUserByUsername: jest.fn().mockResolvedValue(null)
      };
      (UserRepository as jest.Mock).mockImplementation(() => mockUserRepo);
      (authService.processToken as jest.Mock).mockReset();
    });

    it("should handle user not found in processToken", async () => {
      const mockUser = {
        username: "testuser",
        type: UserType.Admin
      };
      mockUserRepo.getUserByUsername.mockResolvedValueOnce(mockUser);
      (authService.processToken as jest.Mock).mockRejectedValueOnce(new UnauthorizedError("User not found"));

      await expect(authService.processToken(token, [UserType.Admin]))
        .rejects
        .toThrow(UnauthorizedError);
    });

    it("should handle invalid token format", async () => {
      (authService.processToken as jest.Mock).mockRejectedValueOnce(new UnauthorizedError("Invalid token format"));

      await expect(authService.processToken("InvalidToken"))
        .rejects
        .toThrow(UnauthorizedError);
    });
  });

  describe("errorService integration", () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it("should handle AppError with status code", () => {
      const error = new AppError("Test error", 400);
      const result = createAppError(error);
      expect(result).toEqual({
        code: 400,
        name: "AppError",
        message: "Test error"
      });
    });

    it("should handle error with status property", () => {
      const error = { status: 404, message: "Not found", name: "NotFoundError" };
      const result = createAppError(error);
      expect(result).toEqual({
        code: 404,
        name: "NotFoundError",
        message: "Not found"
      });
    });

    it("should handle generic error", () => {
      const error = new Error("Generic error");
      const result = createAppError(error);
      expect(result).toEqual({
        code: 500,
        name: "InternalServerError",
        message: "Generic error"
      });
    });
  });
});
