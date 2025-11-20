import * as userController from "@controllers/userController";
import { UserDAO } from "@dao/UserDAO";
import { UserType } from "@models/UserType";
import { UserRepository } from "@repositories/UserRepository";
import { User as UserDTO } from "@dto/User";
import { mapUserDAOToDTO, createErrorDTO } from "@services/mapperService";
import { AppError } from "@models/errors/AppError";

jest.mock("@repositories/UserRepository");

describe("UserController integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("get User: mapperService integration", async () => {
    const fakeUserDAO: UserDAO = {
      username: "testuser",
      password: "secret",
      type: UserType.Operator
    };

    const expectedDTO = {
      username: fakeUserDAO.username,
      type: fakeUserDAO.type
    };

    (UserRepository as jest.Mock).mockImplementation(() => ({
      getUserByUsername: jest.fn().mockResolvedValue(fakeUserDAO)
    }));

    const result = await userController.getUser("testuser");

    expect(result).toEqual({
      username: expectedDTO.username,
      type: expectedDTO.type
    });
    expect(result).not.toHaveProperty("password");
  });

  it("get all users: mapperService integration", async () => {
    const fakeUsersDAO: UserDAO[] = [
      {
        username: "admin",
        password: "adminpass",
        type: UserType.Admin
      },
      {
        username: "operator",
        password: "operatorpass",
        type: UserType.Operator
      }
    ];

    const expectedDTOs: UserDTO[] = fakeUsersDAO.map(user => ({
      username: user.username,
      type: user.type
    }));

    (UserRepository as jest.Mock).mockImplementation(() => ({
      getAllUsers: jest.fn().mockResolvedValue(fakeUsersDAO)
    }));

    const result = await userController.getAllUsers();

    expect(result).toEqual(expectedDTOs);
    result.forEach(user => {
      expect(user).not.toHaveProperty("password");
    });
  });

  it("create user: mapperService integration", async () => {
    const userDTO: UserDTO = {
      username: "newuser",
      password: "newpass",
      type: UserType.Viewer
    };

    const mockUserRepo = {
      createUser: jest.fn().mockResolvedValue(undefined)
    };

    (UserRepository as jest.Mock).mockImplementation(() => mockUserRepo);

    await userController.createUser(userDTO);

    expect(mockUserRepo.createUser).toHaveBeenCalledWith(
      userDTO.username,
      userDTO.password,
      userDTO.type
    );
  });

  describe("mapperService integration", () => {
    it("should map DAO to DTO with all fields", () => {
      const dao = {
        id: 1,
        username: "testuser",
        password: "hashedpass",
        type: UserType.Admin,
        createdAt: new Date(),
        updatedAt: new Date()
      };
      const dto = mapUserDAOToDTO(dao);
      expect(dto).toEqual({
        username: "testuser",
        type: UserType.Admin
      });
    });

    it("should create error DTO from AppError", () => {
      const error = new AppError("Test error", 400);
      const dto = createErrorDTO(400, "Test error", "AppError");
      expect(dto).toEqual({
        code: 400,
        name: "AppError",
        message: "Test error"
      });
    });

    it("should create error DTO from generic error", () => {
      const error = new Error("Generic error");
      const dto = createErrorDTO(500, "Generic error", "InternalServerError");
      expect(dto).toEqual({
        code: 500,
        name: "InternalServerError",
        message: "Generic error"
      });
    });
  });
});
