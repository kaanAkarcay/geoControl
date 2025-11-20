# Test Report

This document explains how the GeoControl application was tested, detailing the test cases, their coverage, and the testing approach. The testing strategy combines unit testing, integration testing, and end-to-end testing to ensure comprehensive coverage of all functional requirements.

# Contents

- [Test Report](#test-report)
- [Contents](#contents)
- [Dependency graph](#dependency-graph)
- [Integration approach](#integration-approach)
- [Tests](#tests)
- [Coverage](#coverage)
  - [Coverage of FR](#coverage-of-fr)
  - [Coverage white box](#coverage-white-box)

# Dependency graph

The dependency graph shows the relationships between different components of the system:
- Users authenticate and manage the system
- Networks contain multiple Gateways
- Gateways manage multiple Sensors
- Sensors collect Measurements
- All components are protected by role-based access control

![DependencyGraph](DependencyGraph.png)

# Integration approach

We adopted a mixed integration approach, combining both bottom-up and top-down testing strategies. The integration sequence is as follows:

1. Unit Testing (Bottom-up):
   - Step 1: Repository Layer Testing
     - Test UserRepository
     - Test GatewayRepository
     - Test SensorRepository
     - Test NetworkRepository
     - Test MeasurementRepository

   - Step 2: Service Layer Testing
     - Test authService (Authentication and user management)
     - Test userService (User operations)
     Note: Some components (Sensors, Networks, Gateways, Measurements) implement business logic directly in controllers for simplicity and reduced complexity.

   - Step 3: Controller Layer Testing
     - Test userController
     - Test gatewayController (includes gateway business logic)
     - Test sensorController (includes sensor business logic)
     - Test networkController (includes network business logic)
     - Test measurementController (includes measurement business logic)

2. Integration Testing (Mixed):
   - Step 4: Repository-Controller Integration
     - Test UserRepository with userController
     - Test GatewayRepository with gatewayController
     - Test SensorRepository with sensorController
     - Test NetworkRepository with networkController
     - Test MeasurementRepository with measurementController
     - Test UserRepository with authService

   - Step 5: Cross-Component Integration
     - Test sensor-gateway associations
     - Test gateway-network associations
     - Test measurement-sensor associations
     - Test user authentication with protected routes

3. API Testing (Top-down):
   - Step 6: Route Testing
     - Test authenticationRoutes
     - Test userRoutes
     - Test gatewayRoutes
     - Test sensorRoutes
     - Test networkRoutes
     - Test measurementRoutes

   - Step 7: End-to-End Testing
     - Test complete user authentication flow
     - Test gateway management flow
     - Test sensor management flow
     - Test network management flow
     - Test measurement data flow

This approach allows us to:
- Verify individual components in isolation
- Test component interactions
- Validate the complete system functionality
- Identify issues at different levels of integration

Note: The architecture uses a simplified approach for some components where business logic is implemented directly in controllers rather than in separate service layers. This design choice reduces complexity while maintaining clear separation of concerns between data access (repositories) and business logic (controllers).

# Tests

## User Test Cases

| Test ID | Object Tested | Test Level | Test Technique | Description |
|---------|--------------|------------|----------------|-------------|
| U1 | User Creation | API | BB/Equivalence Partitioning | Test creating user with valid data (username, type) |
| U2 | User Creation | API | BB/Boundary | Test creating user with invalid data (missing fields) |
| U3 | User Update | API | BB/Equivalence Partitioning | Test updating user type and permissions |
| U4 | User Deletion | API | BB/Equivalence Partitioning | Test deleting existing user |
| U5 | User Retrieval | API | BB/Equivalence Partitioning | Test retrieving user by username |
| U6 | User List | API | BB/Equivalence Partitioning | Test listing all users |
| U7 | User Authentication | Integration | BB/Equivalence Partitioning | Test user login and token generation |
| U8 | User Authorization | Integration | BB/Equivalence Partitioning | Test user access to different resources |
| U9 | User Role Management | API | BB/Equivalence Partitioning | Test user role changes and permissions |
| U10 | User Error Handling | Unit | WB/Statement Coverage | Test error handling for invalid user operations |

## Gateway Test Cases

| Test ID | Object Tested | Test Level | Test Technique | Description |
|---------|--------------|------------|----------------|-------------|
| G1 | Gateway Creation | API | BB/Equivalence Partitioning | Test creating gateway with valid MAC address format (e.g., "00:11:22:33:44:55") |
| G2 | Gateway Creation | API | BB/Boundary | Test creating gateway with invalid MAC address format (e.g., "00:11:22:33:44:5") |
| G3 | Gateway Update | API | BB/Equivalence Partitioning | Test updating gateway name and description with valid data |
| G4 | Gateway Deletion | API | BB/Equivalence Partitioning | Test deleting existing gateway and verify cascade deletion of associated sensors |
| G5 | Gateway Retrieval | API | BB/Equivalence Partitioning | Test retrieving gateway by MAC address |
| G6 | Gateway List | API | BB/Equivalence Partitioning | Test listing all gateways in a network |
| G7 | Gateway-Sensor Association | Integration | BB/Equivalence Partitioning | Test adding sensors to gateway and verifying association |
| G8 | Gateway Network Association | Integration | BB/Equivalence Partitioning | Test associating gateway with network |
| G9 | Gateway Authentication | API | BB/Equivalence Partitioning | Test gateway operations with different user roles (Admin/Operator/Viewer) |
| G10 | Gateway Error Handling | Unit | WB/Statement Coverage | Test error handling for invalid gateway operations |

## Network Test Cases

| Test ID | Object Tested | Test Level | Test Technique | Description |
|---------|--------------|------------|----------------|-------------|
| N1 | Network Creation | API | BB/Equivalence Partitioning | Test creating network with valid code format |
| N2 | Network Creation | API | BB/Boundary | Test creating network with invalid code format |
| N3 | Network Update | API | BB/Equivalence Partitioning | Test updating network name and description |
| N4 | Network Deletion | API | BB/Equivalence Partitioning | Test deleting network and verify cascade deletion of associated gateways |
| N5 | Network Retrieval | API | BB/Equivalence Partitioning | Test retrieving network by code |
| N6 | Network List | API | BB/Equivalence Partitioning | Test listing all networks |
| N7 | Network-Gateway Association | Integration | BB/Equivalence Partitioning | Test adding gateways to network and verifying association |
| N8 | Network Measurements | Integration | BB/Equivalence Partitioning | Test retrieving measurements from all sensors in network |
| N9 | Network Authentication | API | BB/Equivalence Partitioning | Test network operations with different user roles (Admin/Operator/Viewer) |
| N10 | Network Error Handling | Unit | WB/Statement Coverage | Test error handling for invalid network operations |

## Sensor Test Cases

| Test ID | Object Tested              | Test Level  | Test Technique              | Description                                                              |
| ------- | -------------------------- | ----------- | --------------------------- | ------------------------------------------------------------------------ |
| S1      | Sensor Creation            | API         | BB/Equivalence Partitioning | Test creating sensor with valid data (e.g., name, type, unit)            |
| S2      | Sensor Creation            | API         | BB/Boundary                 | Test creating sensor with missing mandatory fields (e.g., missing type)  |
| S3      | Sensor Update              | API         | BB/Equivalence Partitioning | Test updating sensor name and unit with valid data                       |
| S4      | Sensor Deletion            | API         | BB/Equivalence Partitioning | Test deleting existing sensor and verifying disassociation from gateway  |
| S5      | Sensor Retrieval           | API         | BB/Equivalence Partitioning | Test retrieving sensor by ID                                             |
| S6      | Sensor List                | API         | BB/Equivalence Partitioning | Test listing all sensors under a specific gateway                        |
| S7      | Sensor-Gateway Association | Integration | BB/Equivalence Partitioning | Test associating sensor with a gateway and verifying the link            |
| S8      | Sensor Measurement Upload  | Integration | BB/Equivalence Partitioning | Test uploading measurement data to a sensor                              |
| S9      | Sensor Authentication      | API         | BB/Equivalence Partitioning | Test sensor operations with different user roles (Admin/Operator/Viewer) |
| S10     | Sensor Error Handling      | Unit        | WB/Statement Coverage       | Test error handling for invalid sensor operations                        |

## Measurement Test Cases

| Test ID | Object Tested | Test Level | Test Technique | Description |
|---------|--------------|------------|----------------|-------------|
| M1 | Measurement Creation | API | BB/Equivalence Partitioning | Test creating measurement with valid data (value, timestamp) |
| M2 | Measurement Creation | API | BB/Boundary | Test creating measurement with invalid data (missing value or timestamp) |
| M3 | Measurement Validation | API | BB/Equivalence Partitioning | Test validation of measurement value and timestamp format |
| M4 | Measurement Retrieval | API | BB/Equivalence Partitioning | Test retrieving measurements by sensor |
| M5 | Measurement List | API | BB/Equivalence Partitioning | Test listing all measurements for a sensor |
| M6 | Network Measurements | Integration | BB/Equivalence Partitioning | Test retrieving measurements from all sensors in a network |
| M7 | Date Range Filtering | API | BB/Equivalence Partitioning | Test filtering measurements by date range |
| M8 | Measurement Statistics | Integration | BB/Equivalence Partitioning | Test calculating statistics (mean, variance) for measurements |
| M9 | Outlier Detection | Integration | BB/Equivalence Partitioning | Test detecting outliers in measurement data |
| M10 | Measurement Error Handling | Unit | WB/Statement Coverage | Test error handling for invalid measurement operations |

Legend:
- BB: Black Box Testing
- WB: White Box Testing
- API: Tests the API endpoints
- Integration: Tests interaction between components
- Unit: Tests individual components

# Coverage

## Coverage of FR

| Functional Requirement or scenario | Test(s) |
| :--------------------------------: | :-----: |
| FR1.1 - Sign In - Creation User and Password | U1, U2, U9 |
| FR1.2 - Log In | U7, U8 |
| FR1.3 - Log Out | U7, U8 |
| FR1.4 - Change Password | U3, U8 |
| FR1.5 - Delete account | U4, U8 |
| FR1.6 - Define Roles and Permissions | U9, G9, N9, S9, M1, M2, M4, M5, M6 |
| FR2.1 - CRUD Network | N1-N6, N7 |
| FR2.2 - CRUD Gateway | G1-G6, G7, G8 |
| FR2.3 - Add Sensor | S1, S7, G7 |
| FR2.4 - Remove Sensor | S4, G7 |
| FR2.5 - Replace Sensor | S3, S4, S7 |
| FR3.1 - Retrieve measurements | M4, M5, M6, M7 |
| FR3.2 - Calculate timestamp in ISO 8601 UTC | M1, M2, M3, M7 |
| FR3.3 - Store measurements with timestamps | M1, M2, M3, S8 |
| FR4.1 - Compute mean | M8, M9 |
| FR4.2 - Compute variance | M8, M9 |
| FR4.3 - Compute upper and lower thresholds | M8, M9 |
| FR4.4 - Detect anomalies through thresholds | M8, M9 |
| FR5.1 - Retrieve gateways | G5, G6, N7 |
| FR5.2 - Retrieve Networks | N5, N6, G8 |
| FR5.3 - Retrieve gateways by network | G6, N7 |
| FR5.4 - Retrieve measurements by date | M7, M8, M9 |
| FR5.6 - Retrieve users | U5, U6, U9 |
| FR5.7 - Retrieve Gateways | G5, G6, N7 |
| FR5.8 - Retrieve sensors by network | S6, N7, G7 |
| FR5.9 - Retrieve measurement by sensor | M4, M5, M6, S8 |
| FR5.10 - Retrieve sensor by lat lon | S5, G7 |
| FR6.1 - Manage access control by role | G9, N9, S9, M1, M2, M4, M5, M6, U9 |
| FR6.2 - Log User Actions | U7, U8, G9, N9, S9, M1, M2, M4, M5, M6 |
| FR6.3 - Log errors | G10, N10, S10, M10, U10 |

## Coverage white box

The white box coverage shows the percentage of code covered by our test suite, including:
- Statement coverage: Percentage of code statements executed during testing
- Branch coverage: Percentage of code branches (if/else, switch cases) tested
- Function coverage: Percentage of functions called during testing
- Line coverage: Percentage of code lines executed during testing

![TestScenariosCoverage](TestScenraiosCoverage.png)

