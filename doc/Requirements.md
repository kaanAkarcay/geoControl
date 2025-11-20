# Requirements Document - GeoControl

Date: 2025-04-19

Version: V1 - description of Geocontrol as described in the swagger

| Version number | Change |
| :------------: | :----: |
|        1.0        |    First definition    |

# Contents

- [Requirements Document - GeoControl](#requirements-document---geocontrol)
- [Contents](#contents)
- [Informal description](#informal-description)
- [Business model](#business-model)
- [Stakeholders](#stakeholders)
- [Context Diagram and interfaces](#context-diagram-and-interfaces)
  - [Context Diagram](#context-diagram)
  - [Interfaces](#interfaces)
- [Stories and personas](#stories-and-personas)
- [Functional and non functional requirements](#functional-and-non-functional-requirements)
  - [Functional Requirements](#functional-requirements)
  - [Non Functional Requirements](#non-functional-requirements)
- [Use case diagram and use cases](#use-case-diagram-and-use-cases)
  - [Use case diagram](#use-case-diagram)
    - [Use case 1, UC1](#use-case-1-uc1)
      - [Scenario 1.1](#scenario-11)
      - [Scenario 1.2](#scenario-12)
      - [Scenario 1.x](#scenario-1x)
    - [Use case 2, UC2](#use-case-2-uc2)
    - [Use case x, UCx](#use-case-x-ucx)
- [Glossary](#glossary)
- [System Design](#system-design)
- [Deployment Diagram](#deployment-diagram)

# Informal description

GeoControl is a highly adaptable and robust software system developed to monitor and manage various environmental and physical parameters across diverse real-world applications. Originally conceived to support local authorities in the Piedmont region of Italy, its primary purpose was to assist in observing and mitigating hydrogeological risks in mountainous areas, particularly by tracking changes in terrain stability and soil moisture. Over time, its utility and reliability have led to a significant expansion in its application across different sectors and geographical regions.

Thanks to its modular and scalable architecture, GeoControl has evolved into a versatile solution capable of addressing a wide array of monitoring needs. It is now commonly employed in areas such as the measurement of moisture levels in landslide-prone zones, where early detection of critical thresholds can prevent disasters. It is also used to monitor the structural integrity of historic and culturally significant buildings, providing essential data for conservation efforts. Moreover, its capabilities extend into modern smart living environments, where it helps regulate indoor conditions by managing lighting, temperature, and other environmental factors in homes and workplaces.

The system operates through a sophisticated network of physical sensors deployed in the field, which continuously collect real-time data on parameters relevant to the specific use case. These sensors are connected to gateways that transmit the gathered data securely to a central server. Once received, the data undergoes comprehensive analysis and is stored for long-term reference and decision-making. This centralized approach not only enhances situational awareness but also supports predictive analytics and automated response mechanisms, making GeoControl a critical tool in both preventative measures and emergency management.

# Business Model
![Business Diagram](business_model.png)

# Stakeholders

| Stakeholder name | Description |
| :--------------: | :---------: |
| Admin (System Administrator)  | Responsible for overseeing and managing the entire system, including user management, networks, gateways, sensors, and configurations. Full access to the system, including the ability to create, modify, and delete user accounts and manage all resources. |
| Operator | Has operational control over the system, including managing networks, gateways, sensors, and measurement data. Cannot access user-related functionalities but can interact with and configure physical devices and view measurement data. |
| Devolpment / Support Team | Involved in the software development, maintenance, and troubleshooting of the GeoControl system. Ensures the software functions optimally and responds to any system issues or requests from users. |
| Viewer | A user who can only view the data without making changes. Restricted to read-only access to networks, gateways, sensors, and measurements. Cannot access or modify user or system-level configurations. |



# Context Diagram and interfaces

## Context Diagram


![Context Diagram](G6_contextDiagram.png)

## Interfaces




|   Actor   | Logical Interface | Physical Interface |
| :-------: | :---------------: | :----------------: |
| Administrator |  PC, Screen, Keyboard  | Full Access Graphical User Interface (Admin Dashboard) |
| Operator |  PC, Screen, Keyboard  | Configuration Dashboard (Operator GUI) |
| Viewer |  PC, Screen, Keyboard  |        Read-Only Web Dashboard            |
| Map Service |  Internet Connection  |  API description(ex. https://developers.google.com/maps/documentation?hl=tr  for Google Maps)  |

# Stories and personas



#### Persona 1: GeoControl Admin, Male, 40
- Role: Admin
- Story: works for the Union of Mountain Communities. He has an IT background and is responsible for managing the infrastructure of the monitoring systems.
- Interaction with the system:
  - Logs into GeoControl with his admin credentials.
  - Adds new users (Operators and Viewers) for a new project monitoring a historical building.
  - Creates a new Network named MNT-KOREA-VALLEY-01.
  - Registers 5 new Gateways (each with a unique MAC address).
  - Assigns 3 Sensors to each Gateway, entering their MAC addresses.

#### Persona 2: Environmental Engineer, Male, 30
- Role: Operator
- Story: is in charge of environmental analysis for landslide-prone areas. He visits sites, installs devices, and monitors data remotely.
- Interaction with the system:
  - Logs in and is issued a token.
  - Checks the topology to ensure all Gateways and Sensors are active.
  - Installs a new gateway on site and connects 3 sensors (measuring soil moisture and inclination).
  - Inserts calibration measurements for newly installed sensors.
  - Periodically verifies incoming measurements and flags any faulty sensors (e.g., showing flatlined values).

#### Persona 3: Heritage Building Supervisor, Female, 27
- Role: Viewer
- Story: works with a cultural preservation team monitoring humidity and structural integrity in historical buildings.
- Interaction with the system:
  - Logs in to view measurements from existing sensors in her building's network.
  - Uses the interface to monitor temperature and vibration levels inside the building.
  - Downloads a report showing outliers (e.g., unusually high humidity).
  - Uses the UTC timestamps returned by the system and converts them to local time using her interface.

#### Persona 4: Small Business Building Manager, Female, 35
- Role: Viewer
- Story: manages a small office building. She uses GeoControl to monitor indoor temperature and lighting to ensure a comfortable working environment for employees.
- Interaction with the system:
  - logs into the GeoControl system and selects the network assigned to her building (e.g., ISTANBUL-OFFICE).
  - She views real-time temperature and light level data from various sensors installed in office rooms.
  - She notices that the lighting level in a meeting room is too low, and manually adjusts the lights.
  - At the end of the day, she downloads a report summarizing the day's measurements and checks for any outliers to report to upper management.

#### Persona 5: Field Technician, Female, 40
- Role: Operator
- Story: is responsible for setting up and maintaining monitoring equipment in landslide-prone areas of the Alps. She often travels to remote sites to deploy or replace devices.
- Interaction with the system:
receives a work order to install a new set of sensors in a high-risk zone.
  - After arriving on-site, she connects new sensors (measuring soil moisture and ground inclination) to an existing gateway.
  - Using a tablet, she logs into GeoControl and registers the new sensors under the appropriate network.
  - She verifies that the sensors are transmitting data by checking for real-time measurements on the system.
  - After leaving the site, she continues to monitor the data remotely to ensure correct installation and calibration.

#### Persona 6: University Researcher, Male, 33
- Role: Viewer
- Story: is part of a university team studying the structural integrity of ancient ruins. He uses data collected by GeoControl to support his research.
- Interaction with the system:
  - accesses the GeoControl system to gather vibration and humidity data from sensors installed in a historical site.
  - He filters data from the past six months and exports it for offline statistical analysis.
  - He spots several outliers in the vibration data and suspects potential ground instability.
  - He contacts the site management to recommend a more detailed geophysical survey based on the sensor readings.

#### Persona 7: IT System Integrator, Male, 50
- Role: Admin
- Story: is an IT specialist contracted by a municipality to deploy and configure the GeoControl system across multiple public buildings.
- Interaction with the system:
creates new networks for each municipal building (e.g., LIBRARY, SCHOOL).
  - He registers all gateways by entering their MAC addresses and assigns connected sensors to each.
  - He creates user accounts for building managers with appropriate roles (Viewers).
  - He sets up the data synchronization schedule and ensures secure token-based authentication is functioning properly.
  - After setup, he periodically logs in to monitor system performance and troubleshoot any communication issues between gateways and the server.


# Functional and non functional requirements

## Functional Requirements



|  ID   | Description |
| :---: | :---------: |
|  FR1   | Authentication and User Management |
|  FR1.1   | Sign In - Creation User and Password |
|  FR1.2   | Log In |
|  FR1.3   | Log Out |
|  FR1.4   | Change Password |
|  FR1.5   | Delete account |
|  FR1.6   | Define Roles and Permissions |
|  FR2   | Topology Management |
|  FR2.1   | CRUD Network |
|  FR2.2   | CRUD Gateway |
|  FR2.3   | Add Sensor |
|  FR2.4   | Remove Sensor |
|  FR2.5   | Replace Sensor |
|  FR3   | Measurement Collection and Storage |
|  FR3.1   | Retrieve measurements |
|  FR3.2   | Calculate timestamp in ISO 8601 UTC |
|  FR3.3   | Store measurements with timestamps  |
|  FR4   | Calculation and Statistical Analysis |
|  FR4.1   | Compute mean |
|  FR4.2   | Compute variance |
|  FR4.3   | Compute upper and lower thresholds |
|  FR4.4   | Detect anomalies through thresholds |
|  FR5   | Data Retrieval and Reporting |
|  FR5.1  | Retrieve gateways |
|  FR5.2   | Retrieve Networks |
|  FR5.3   | Retrieve gateways by network |
|  FR5.4   | Retrieve measurements by date |
|  FR5.6   | Retrieve users |
|  FR5.7   | Retrieve Gateways |
|  FR5.8   | Retrieve sensors by network |
|  FR5.9   | Retrieve measurement by sensor |
|  FR5.10  | Retrieve sensor by lat lon |
|  FR6   | Security and Access Control |
|  FR6.1   | Manage access control by role |
|  FR6.2   | Log User Actions |
|  FR6.3   | Log errors |



## Non Functional Requirements



|   ID    | Type (efficiency, reliability, ..) | Description | Refers to |
| :-----: | :--------------------------------: | :---------: | :-------: |
|  NFR1   | Portability |  The web application must render correctly and be fully functional on the latest stable versions of Google Chrome v.135+, Mozilla Firefox v.128+, Apple Safari v.18+, and Microsoft Edge v.135+. The companion mobile app must function on iOS 17.0+ and Android 13.0+  | Mobile APP, WebAPP |
|  NFR2   | Performance | Key API endpoints (e.g., data retrieval, updates) MUST respond in under 800 ms average server-side processing time, with 95% of requests completing under 1.5 s, under a simulated load of 100 concurrent active users. Critical page load times (e.g., dashboard) MUST have a Largest Contentful Paint (LCP) below 3 s for 90% of users under the same load.  | Core features, API |
|  NFR3   | Reliability | < 6 measurements per sensor per year are lost due to processing errors or system failures (excluding sensor hardware failures) | Data Ingestion, Processing |
|  NFR4    | Scalability | The system must automatically scale resources (e.g., compute instances, database connections) to handle peak loads of up to 500 concurrent active users while maintaining performance metrics (NFR2) with no more than a 30% degradation in average response times. Resource scale-up/down operations must complete within 10 minutes of sustained load change detection. | System Architecture, Backend |
| NFR5     | Availability | The core application services must achieve 99.9% uptime  measured monthly. This excludes scheduled maintenance windows, which must not exceed 4 hours per month and require 48 hours advance notice. |Core Services, Infrastructure|

# Use case diagram and use cases

## Use case diagram
![Use Case Diagram](use-case-diagram.png)
### Use case 1, UC1: Authenticate User

| Feature          | Description                                                                   |
| :--------------- | :---------------------------------------------------------------------------- |
| Actors Involved  | Viewer, Operator, Admin (User)                                                |
| Precondition   | User is not authenticated. System authentication service is available.        |
| Post condition | User is authenticated and possesses a valid session token.                     |
| Nominal Scenario | User provides valid credentials (username/password), system verifies them, issues a session token, and grants access based on user role. |
| Variants       | User logs out, invalidating the session token.                                  |
| Exceptions     | User provides invalid credentials. User attempts to use an expired token. System logs authentication attempts. Authentication service unavailable. |

##### Scenario S1.1: Successful Login

| Feature        | Description                                                                       |
| :------------- | :-------------------------------------------------------------------------------- |
| Precondition | User is at the login interface. User possesses valid credentials.                 |
| Post condition | User is logged into the system. A valid bearer token is issued to the user. User sees the appropriate dashboard for their role. Authentication attempt is logged. |
| Step\#        | Description                                                                       |
| 1            | User navigates to the login interface.                                            |
| 2            | System displays the login form.                                                   |
| 3            | User enters their username and password.                                          |
| 4            | System verifies the provided credentials against stored user data.                |
| 5            | System issues a bearer token.                                                     |
| 6            | System determines the user's role.                                                |
| 7            | System displays the appropriate dashboard based on the user role.                 |

##### Scenario S1.2: Failed Login

| Feature        | Description                                                              |
| :------------- | :----------------------------------------------------------------------- |
| Precondition | User is at the login interface.                                          |
| Post condition | User remains unauthenticated. An error message is displayed. Authentication attempt (failure) is logged. |
| Step\#        | Description                                                              |
| 1            | User enters wrong username or password.                                  |
| 2            | System verifies credentials and fails validation.                        |
| 3            | System shows error message ("Invalid credentials").                      |
| 4            | System does not issue token.                                             |

##### Scenario S1.3: Expired Token

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | User was previously authenticated, but their token has expired. User attempts an action requiring authentication. |
| Post condition | Access is denied. User is prompted to re-authenticate.                             |
| Step\#        | Description                                                                         |
| 1            | User sends an API request with an expired bearer token in the header.               |
| 2            | System validates the token and detects it is expired.                               |
| 3            | System responds with an unauthorized error (e.g., 401 status).                      |
| 4            | Application prompts User to re-authenticate (leading back to UC1 Nominal Scenario). |

##### Scenario S1.4: Login Attempt Logged

| Feature        | Description                                                         |
| :------------- | :------------------------------------------------------------------ |
| Precondition | A login attempt (successful or failed) has just occurred (S1.1/S1.2). |
| Post condition | The login attempt details are recorded in the system logs.            |
| Step\#        | Description                                                         |
| 1            | System identifies the outcome of the login attempt.                   |
| 2            | System logs the event (incl. success/failure, username, time).      |

##### Scenario S1.5: User Logs Out

| Feature        | Description                                                           |
| :------------- | :-------------------------------------------------------------------- |
| Precondition | User is currently authenticated with a valid session token.           |
| Post condition | User's session token is invalidated. User is no longer authenticated. Logout event is logged. |
| Step\#        | Description                                                           |
| 1            | User requests logout via the UI.                                      |
| 2            | System invalidates the user's current session/bearer token.           |
| 3            | System redirects the user to the login page or confirms logout.       |
| 4            | System logs the logout event (incl. username, time).                  |

### Use case 2, UC2: Manage Users

| Feature          | Description                                                                  |
| :--------------- | :--------------------------------------------------------------------------- |
| Actors Involved  | Admin                                                                        |
| Precondition   | Admin is authenticated and has appropriate permissions.                      |
| Post condition | User account is created, updated, retrieved, or deleted as requested.        |
| Nominal Scenario | Admin accesses the user management interface, performs a CRUD operation (Create, Retrieve, Update, or Delete) on a user account successfully. The action is logged. |
| Variants       | Admin retrieves a list of all users. Admin retrieves details of one specific user. Admin updates an existing user's role or password. |
| Exceptions     | Admin provides invalid data during creation/update. Admin attempts to delete a non-existent user. Admin attempts to create a user with a duplicate username. Action fails due to system error. |

##### Scenario S2.1: Create New User

| Feature        | Description                                                                     |
| :------------- | :------------------------------------------------------------------------------ |
| Precondition | Admin is authenticated and is on the user management page.                      |
| Post condition | A new user account (Admin/Operator/Viewer) is created in the system. Action is logged. |
| Step\#        | Description                                                                     |
| 1            | Admin navigates to the 'Create User' section/page.                              |
| 2            | System displays the form for user details (username, password, role).           |
| 3            | Admin enters the new user's details.                                            |
| 4            | System validates the input data (format, required fields).                      |
| 5            | System checks for username uniqueness.                                          |
| 6            | System saves the new user data (with assigned role) in the database.            |
| 7            | System confirms successful user creation to the Admin.                          |

##### Scenario S2.2: Delete User

| Feature        | Description                                                                   |
| :------------- | :---------------------------------------------------------------------------- |
| Precondition | Admin is authenticated. The user account to be deleted exists.                |
| Post condition | The selected user account is removed from the system. Any active sessions for the user are invalidated. Action is logged. |
| Step\#        | Description                                                                   |
| 1            | Admin navigates to the user list or specific user view.                       |
| 2            | Admin selects a user to delete.                                               |
| 3            | Admin confirms the deletion action (e.g., through a prompt).                  |
| 4            | System removes the user's record from the database.                           |
| 5            | System confirms successful deletion to the Admin.                             |
| 6            | System invalidates any active sessions/tokens for the deleted user.           |

##### Scenario S2.3: Retrieve All Users

| Feature        | Description                                                                    |
| :------------- | :----------------------------------------------------------------------------- |
| Precondition | Admin is authenticated.                                                        |
| Post condition | A list of all user accounts in the system is displayed to the Admin.           |
| Step\#        | Description                                                                    |
| 1            | Admin navigates to the user management/list section.                           |
| 2            | System queries the database for all user records.                              |
| 3            | System displays the list of users (e.g., username, role, status) to the Admin. |

##### Scenario S2.4: Retrieve Specific User

| Feature        | Description                                                                     |
| :------------- | :------------------------------------------------------------------------------ |
| Precondition | Admin is authenticated. The specific user account exists.                       |
| Post condition | Details of the specified user account are displayed to the Admin.               |
| Step\#        | Description                                                                     |
| 1            | Admin navigates to the user list or uses a search function.                     |
| 2            | Admin selects or searches for a specific username.                              |
| 3            | System queries the database for the specific user's details.                    |
| 4            | System displays the details of the selected user to the Admin.                  |

##### Scenario S2.5: Invalid User Creation Attempt

| Feature        | Description                                                                  |
| :------------- | :--------------------------------------------------------------------------- |
| Precondition | Admin is authenticated and is attempting to create a user.                   |
| Post condition | User account is not created. An error message is displayed to the Admin. Action (failure attempt) is logged. |
| Step\#        | Description                                                                  |
| 1            | Admin navigates to the 'Create User' form.                                   |
| 2            | Admin enters invalid data (e.g., missing password, duplicate username).      |
| 3            | System validates input data and detects error(s).                            |
| 4            | System does not save user data.                                              |
| 5            | System displays specific error message(s) to the Admin.                      |

##### Scenario S2.6: Role-Based Access Control Enforcement (Example: UI Display)

| Feature        | Description                                                                      |
| :------------- | :------------------------------------------------------------------------------- |
| Precondition | An Admin or Operator user logs in successfully.                                  |
| Post condition | The user interface presented to the user contains only elements appropriate for their role. |
| Step\#        | Description                                                                      |
| 1            | User (Admin/Operator) logs in successfully (as per S1.1).                        |
| 2            | System identifies the user role (Admin or Operator).                             |
| 3            | System displays UI elements appropriate for the role (e.g., Admin sees 'Users' menu, Operator does not). |

##### Scenario S2.7: User Management Action Logged

| Feature        | Description                                                         |
| :------------- | :------------------------------------------------------------------ |
| Precondition | A user management action (Create, Delete, Update) has just occurred. |
| Post condition | The user management action details are recorded in the system logs. |
| Step\#        | Description                                                         |
| 1            | System identifies the outcome of the user management action.          |
| 2            | System logs the action (e.g., 'User created', 'User delete failed').  |

##### Scenario S2.8: Update Existing User

| Feature        | Description                                                                 |
| :------------- | :-------------------------------------------------------------------------- |
| Precondition | Admin is authenticated. The user account to be updated exists.              |
| Post condition | The selected user account's details are updated in the system. Action is logged. |
| Step\#        | Description                                                                 |
| 1            | Admin navigates to the specific user's details/edit page.                   |
| 2            | Admin modifies user data (e.g., changes role, enters new password).         |
| 3            | System validates the updated data.                                          |
| 4            | System saves the changes to the user's record in the database.              |
| 5            | System confirms the successful update to the Admin.                         |

#### UC3: Manage Topology (Network, Gateway, Sensor)

| Feature          | Description                                                                       |
| :--------------- | :-------------------------------------------------------------------------------- |
| Actors Involved  | Operator, Admin                                                                   |
| Precondition   | Actor (Operator or Admin) is authenticated.                                         |
| Post condition | Network, Gateway, or Sensor configuration is created, updated, or deleted as requested. |
| Nominal Scenario | Actor accesses topology management interface, selects Network/Gateway/Sensor, performs a valid CRUD operation. Changes are saved and reflected. Action is logged. |
| Variants       | Creating a Network. Updating a Network. Deleting a Network. Creating a Gateway. Updating a Gateway. Deleting a Gateway. Creating a Sensor. Updating a Sensor. Deleting a Sensor. |
| Exceptions     | Actor attempts to create an item with a duplicate code/MAC address. Actor provides invalid data. Actor attempts operation on non-existent item. System error during save/delete. Action fails and is logged. |

##### Scenario S3.1: Create New Network

| Feature        | Description                                                                               |
| :------------- | :---------------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) is authenticated.                                                  |
| Post condition | A new network with a unique code is created in the system. Action is logged.            |
| Step\#        | Description                                                                               |
| 1            | Actor navigates to the Network management section.                                        |
| 2            | System displays the option/form to create a new network.                                  |
| 3            | Actor enters network details (unique alphanumeric code, name).                            |
| 4            | System validates input (checks code uniqueness, required fields).                         |
| 5            | System saves the new network record in the database.                                      |
| 6            | System confirms successful creation to the Actor.                                         |

##### Scenario S3.2: Update Existing Network

| Feature        | Description                                                                           |
| :------------- | :------------------------------------------------------------------------------------ |
| Precondition | Actor (Operator/Admin) is authenticated. The Network to be updated exists.            |
| Post condition | The specified Network's details are updated in the system. Action is logged.        |
| Step\#        | Description                                                                           |
| 1            | Actor navigates to the Network list or specific network details page.                 |
| 2            | Actor selects the network and chooses 'Edit'.                                         |
| 3            | Actor modifies network details (e.g., name, description).                             |
| 4            | System validates the updated data.                                                    |
| 5            | System saves the changes to the network record.                                       |
| 6            | System confirms the successful update to the Actor.                                   |

##### Scenario S3.3: Delete Existing Network

| Feature        | Description                                                                                      |
| :------------- | :----------------------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) is authenticated. The Network to be deleted exists.                       |
| Post condition | The specified Network (and potentially links to its Gateways/Sensors) is removed. Action is logged. |
| Step\#        | Description                                                                                      |
| 1            | Actor navigates to the Network list or specific network details page.                            |
| 2            | Actor selects the network and chooses 'Delete'.                                                  |
| 3            | Actor confirms deletion (acknowledging potential consequences like deleting contained devices).    |
| 4            | System removes the network record (and potentially associated links).                            |
| 5            | System confirms successful deletion to the Actor.                                                |

##### Scenario S3.4: Add New Gateway

| Feature        | Description                                                                               |
| :------------- | :---------------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) is authenticated. The target Network exists.                       |
| Post condition | A new Gateway with a unique MAC is created and associated with the Network. Action is logged. |
| Step\#        | Description                                                                               |
| 1            | Actor navigates to the relevant Network's Gateway management section.                     |
| 2            | System displays the option/form to add a new gateway.                                     |
| 3            | Actor enters gateway details (unique MAC address, name).                                  |
| 4            | System validates input (checks MAC format, MAC uniqueness, required fields).              |
| 5            | System saves the new gateway record, linked to the network.                               |
| 6            | System confirms successful creation to the Actor.                                         |

##### Scenario S3.5: Update Existing Gateway

| Feature        | Description                                                                           |
| :------------- | :------------------------------------------------------------------------------------ |
| Precondition | Actor (Operator/Admin) is authenticated. The Gateway to be updated exists.            |
| Post condition | The specified Gateway's details are updated in the system. Action is logged.        |
| Step\#        | Description                                                                           |
| 1            | Actor navigates to the Gateway list or specific gateway details page.                 |
| 2            | Actor selects the gateway and chooses 'Edit'.                                         |
| 3            | Actor modifies gateway details (e.g., name, location).                                |
| 4            | System validates the updated data.                                                    |
| 5            | System saves the changes to the gateway record.                                       |
| 6            | System confirms the successful update to the Actor.                                   |

##### Scenario S3.6: Delete Existing Gateway

| Feature        | Description                                                                                        |
| :------------- | :------------------------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) is authenticated. The Gateway to be deleted exists.                         |
| Post condition | The specified Gateway (and potentially links to its Sensors) is removed from the system. Action is logged. |
| Step\#        | Description                                                                                        |
| 1            | Actor navigates to the Gateway list or specific gateway details page.                              |
| 2            | Actor selects the gateway and chooses 'Delete'.                                                    |
| 3            | Actor confirms deletion (acknowledging potential consequences like deleting contained sensors).    |
| 4            | System removes the gateway record (and potentially associated links).                              |
| 5            | System confirms successful deletion to the Actor.                                                  |

##### Scenario S3.7: Add New Sensor

| Feature        | Description                                                                             |
| :------------- | :-------------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) is authenticated. The target Gateway exists.                     |
| Post condition | A new Sensor with a unique MAC is created and associated with the Gateway. Action is logged. |
| Step\#        | Description                                                                             |
| 1            | Actor navigates to the relevant Gateway's Sensor management section.                    |
| 2            | System displays the option/form to add a new sensor.                                    |
| 3            | Actor enters sensor details (unique MAC address, type, name, unit).                     |
| 4            | System validates input (checks MAC format, MAC uniqueness, required fields).            |
| 5            | System saves the new sensor record, linked to the gateway.                              |
| 6            | System confirms successful creation to the Actor.                                       |

##### Scenario S3.8: Update Existing Sensor

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) is authenticated. The Sensor to be updated exists.           |
| Post condition | The specified Sensor's details are updated in the system. Action is logged.       |
| Step\#        | Description                                                                         |
| 1            | Actor navigates to the Sensor list or specific sensor details page.                 |
| 2            | Actor selects the sensor and chooses 'Edit'.                                        |
| 3            | Actor modifies sensor details (e.g., name, calibration info).                       |
| 4            | System validates the updated data.                                                  |
| 5            | System saves the changes to the sensor record.                                      |
| 6            | System confirms the successful update to the Actor.                                 |

##### Scenario S3.9: Delete Existing Sensor

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) is authenticated. The Sensor to be deleted exists.           |
| Post condition | The specified Sensor is removed from the system. Action is logged.                |
| Step\#        | Description                                                                         |
| 1            | Actor navigates to the Sensor list or specific sensor details page.                 |
| 2            | Actor selects the sensor and chooses 'Delete'.                                      |
| 3            | Actor confirms deletion.                                                            |
| 4            | System removes the sensor record from the database.                                 |
| 5            | System confirms successful deletion to the Actor.                                   |

##### Scenario S3.10: Topology Management Action Fails Logged

| Feature        | Description                                                                   |
| :------------- | :---------------------------------------------------------------------------- |
| Precondition | An error occurs during a topology management action (S3.1-S3.9).              |
| Post condition | The failed action is logged. An error message is displayed to the Actor. The system state remains unchanged or consistent. |
| Step\#        | Description                                                                   |
| 1            | System detects a validation or save error during a topology operation.        |
| 2            | System logs the failed topology management action, including error details.   |
| 3            | System displays an appropriate error message to the Operator/Admin.           |

##### Scenario S3.11: Prevent Creation with Duplicate Network Code/MAC Address

| Feature        | Description                                                                               |
| :------------- | :---------------------------------------------------------------------------------------- |
| Precondition | Actor (Operator/Admin) attempts to create a Network/Gateway/Sensor.                       |
| Post condition | Creation is prevented. An error message about the duplicate ID is shown. Action is logged (as failure attempt). |
| Step\#        | Description                                                                               |
| 1            | Actor attempts to create Network/Gateway/Sensor with Code/MAC already in use.             |
| 2            | System validates input data and detects Code/MAC conflict with an existing record.        |
| 3            | System does not save the new record.                                                      |
| 4            | System displays an error message indicating the Code/MAC is already used.                 |

#### UC4: Submit Measurements

| Feature          | Description                                                                   |
| :--------------- | :---------------------------------------------------------------------------- |
| Actors Involved  | Gateway                                                                       |
| Precondition   | Gateway is operational, connected to the network, and registered in the system. Sensor (linked to Gateway) has performed a measurement. |
| Post condition | Valid measurement data (value, UTC timestamp) is stored and associated with the correct Sensor in the system. |
| Nominal Scenario | Gateway transmits sensor data (Sensor MAC, value, local timestamp) to the system. System receives, validates, converts timestamp to UTC, identifies sensor, and stores the measurement. |
| Variants       | Data arrives out of sequence but is processed correctly based on timestamp.   |
| Exceptions     | Received data has unknown Sensor MAC. Received data is malformed (missing value/timestamp, bad format). Timestamp conversion fails. System error during storage. Error is logged, invalid data is rejected/quarantined. |

##### Scenario S4.1: Gateway Sends Sensor Data

| Feature        | Description                                                                    |
| :------------- | :----------------------------------------------------------------------------- |
| Precondition | Gateway has received data (value, local timestamp) from an attached Sensor.    |
| Post condition | Measurement data packet is received by the GeoControl system server.         |
| Step\#        | Description                                                                    |
| 1            | Gateway transmits data packet containing Sensor MAC, value, local timestamp.   |
| 2            | System receives the data packet via its network interface.                     |

##### Scenario S4.2: System Converts Incoming Local Timestamp to UTC

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | System has received a data packet (S4.1) containing a valid local timestamp in ISO 8601 format. |
| Post condition | The timestamp is available in UTC ISO 8601 format for storage.                      |
| Step\#        | Description                                                                         |
| 1            | System parses the local timestamp from the data packet.                             |
| 2            | System converts the parsed local timestamp into UTC timestamp (ISO 8601 format).    |

##### Scenario S4.3: System Stores Measurement

| Feature        | Description                                                                             |
| :------------- | :-------------------------------------------------------------------------------------- |
| Precondition | System has processed incoming data: Sensor identified, value validated, timestamp converted to UTC (S4.2). |
| Post condition | The measurement record is successfully stored in the database.                        |
| Step\#        | Description                                                                             |
| 1            | System prepares the measurement record (Sensor ID, value, calculated UTC time).         |
| 2            | System stores the measurement record in the database.                                   |

##### Scenario S4.4: Stored Measurement is Correctly Linked

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | System is processing/storing a measurement (S4.3). Sensor MAC is valid and known.   |
| Post condition | The stored measurement record is correctly associated with the originating Sensor. |
| Step\#        | Description                                                                         |
| 1            | System identifies the correct internal Sensor ID based on the incoming Sensor MAC.  |
| 2            | System associates the stored measurement record with the identified Sensor ID.      |

##### Scenario S4.5: Handle Out-of-Order Data Arrival

| Feature        | Description                                                                       |
| :------------- | :-------------------------------------------------------------------------------- |
| Precondition | System receives measurement packets, potentially out of sequence.                 |
| Post condition | Data is processed or stored reflecting the correct time sequence based on timestamp. |
| Step\#        | Description                                                                       |
| 1            | System receives measurement data packets (potentially out of sequence).           |
| 2            | System uses the measurement timestamp (after UTC conversion) to process/store data in the correct order or flag for review. |

##### Scenario S4.6: Reject Measurement with Invalid Sensor MAC Address

| Feature        | Description                                                                   |
| :------------- | :---------------------------------------------------------------------------- |
| Precondition | System receives measurement data with an unknown/unregistered Sensor MAC.   |
| Post condition | Measurement is not stored. An error is logged.                              |
| Step\#        | Description                                                                   |
| 1            | Gateway sends measurement data with an unknown/unregistered Sensor MAC address. |
| 2            | System attempts to identify Sensor ID based on MAC address and fails.         |
| 3            | System rejects the measurement record (does not store it).                    |
| 4            | System logs an error indicating rejection due to unknown sensor MAC.          |

##### Scenario S4.7: Handle Measurement with Missing/Invalid Value or Timestamp

| Feature        | Description                                                                               |
| :------------- | :---------------------------------------------------------------------------------------- |
| Precondition | System receives measurement data with invalid/missing value or timestamp.               |
| Post condition | Measurement is not stored (or is quarantined). An error is logged.                      |
| Step\#        | Description                                                                               |
| 1            | Gateway sends measurement data with missing value or malformed/missing timestamp.       |
| 2            | System validates incoming data and detects missing/invalid field.                         |
| 3            | System rejects or quarantines the measurement record.                                     |
| 4            | System logs an error indicating rejection due to invalid data.                            |

### Use case 5, UC5: Data Analysis and Threshold Detection

| Feature          | Description                                                                                                |
| :--------------- | :--------------------------------------------------------------------------------------------------------- |
| Actors Involved  | System (primarily), Viewer, Operator, Admin (initiating requests or viewing results)                       |
| Precondition   | Measurement data exists in the system for the relevant scope (sensor/network) and time period. User (if initiating) is authenticated. |
| Post condition | Statistics (mean, variance) are calculated. Measurements exceeding thresholds ($\mu \pm 2\sigma$) are flagged as outliers. Results are available for retrieval/display. Outlier events are logged. |
| Nominal Scenario | System automatically calculates statistics and thresholds based on incoming or existing data. As new data arrives, it's compared to thresholds and flagged if necessary. Users can also request on-demand calculation for specific periods. |
| Variants       | Calculating stats for different time spans. Calculating stats across multiple sensors/a whole network. Batch processing of historical data. |
| Exceptions     | Insufficient data exists to calculate variance (requires >= 2 points). Error during data retrieval for calculation. Error during statistic calculation. |

##### Scenario S5.1: Compute Mean and Variance

| Feature        | Description                                                                                 |
| :------------- | :------------------------------------------------------------------------------------------ |
| Precondition | User (Viewer/Operator/Admin) is authenticated. Sufficient data exists for the request scope/time. |
| Post condition | Mean ($\mu$) and variance ($\sigma^2$) are calculated and returned/displayed to the user.      |
| Step#        | Description                                                                                 |
| 1            | User requests statistical analysis for a specific sensor/network and time span.             |
| 2            | User specifies the time span for the analysis.                                              |
| 3            | System retrieves relevant measurements for the specified scope and time span from database. |
| 4            | System computes mean (μ) and variance (σ²) based on the retrieved measurements.             |
| 5            | System displays or returns the calculated mean and variance to the user.                    |

##### Scenario S5.2: Flag Measurement Above Upper Threshold

| Feature        | Description                                                                                  |
| :------------- | :------------------------------------------------------------------------------------------- |
| Precondition | Mean ($\mu$) and variance ($\sigma^2$) are known/calculated for a sensor. A new measurement is processed. |
| Post condition | If the measurement value exceeds $\mu + 2\sigma$, it is flagged as an 'upper outlier'.        |
| Step#        | Description                                                                                  |
| 1            | System uses the current mean (μ) and variance (σ²) for the relevant sensor.                |
| 2            | System calculates the upper threshold = μ + 2σ.                                              |
| 3            | System processes a new measurement value for the sensor.                                     |
| 4            | System compares the measurement value against the calculated upper threshold.                |
| 5            | If the value exceeds the upper threshold, System flags the measurement as an 'upper outlier'. |

##### Scenario S5.3: Flag Measurement Below Lower Threshold

| Feature        | Description                                                                                  |
| :------------- | :------------------------------------------------------------------------------------------- |
| Precondition | Mean ($\mu$) and variance ($\sigma^2$) are known/calculated for a sensor. A new measurement is processed. |
| Post condition | If the measurement value is below $\mu - 2\sigma$, it is flagged as a 'lower outlier'.         |
| Step#        | Description                                                                                  |
| 1            | System uses the current mean (μ) and variance (σ²) for the relevant sensor.                |
| 2            | System calculates the lower threshold = μ - 2σ.                                              |
| 3            | System processes a new measurement value for the sensor.                                     |
| 4            | System compares the measurement value against the calculated lower threshold.                |
| 5            | If the value is below the lower threshold, System flags the measurement as a 'lower outlier'.  |

##### Scenario S5.4: Batch Processing for Analysis

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | A set of historical measurements needs statistical analysis (e.g., recalculation).  |
| Post condition | Statistics (mean, variance) and outlier flags are updated for the processed batch. |
| Step#        | Description                                                                         |
| 1            | System collects or identifies a batch of measurement readings for processing.       |
| 2            | System processes these readings together to calculate/update statistics and flag outliers efficiently. |

##### Scenario S5.5: Outlier Detection Event Logged

| Feature        | Description                                                              |
| :------------- | :----------------------------------------------------------------------- |
| Precondition | A measurement has just been flagged as an outlier (S5.2 or S5.3).        |
| Post condition | The outlier detection event details are recorded in the system logs.   |
| Step#        | Description                                                              |
| 1            | System identifies that a measurement was flagged as an outlier.          |
| 2            | System logs the outlier event (including sensor ID, value, timestamp).   |

##### Scenario S5.6: Handle Statistics Request with Insufficient Data

| Feature        | Description                                                                            |
| :------------- | :------------------------------------------------------------------------------------- |
| Precondition | User requests statistics for a scope/time where fewer than 2 data points exist.        |
| Post condition | User is informed that variance cannot be calculated. Mean might be provided if >= 1 point. |
| Step#        | Description                                                                            |
| 1            | User requests statistical analysis for a sensor/time span with insufficient data.      |
| 2            | System attempts calculation and determines there's not enough data for variance (needs >= 2). |
| 3            | System returns a notice indicating insufficient data for variance calculation.         |

##### Scenario S5.7: Retrieve Only Statistics

| Feature        | Description                                                                               |
| :------------- | :---------------------------------------------------------------------------------------- |
| Precondition | User is authenticated and uses a specific request (API/UI) for statistics only. Sufficient data exists. |
| Post condition | Only the calculated mean and variance are returned to the user.                           |
| Step#        | Description                                                                               |
| 1            | User uses a specific API endpoint or UI option to request *only* statistics for a scope/time. |
| 2            | System retrieves measurements and computes mean (μ) and variance (σ²).                      |
| 3            | System returns *only* the calculated mean and variance values to the user.                  |

### Use case 6, UC6: Data Retrieval and Reporting

| Feature          | Description                                                                                                    |
| :--------------- | :------------------------------------------------------------------------------------------------------------- |
| Actors Involved  | Viewer, Operator, Admin                                                                                        |
| Precondition   | User is authenticated. Topology and potentially measurement data exist in the system.                              |
| Post condition | Requested data (live, historical, statistics, outliers) is retrieved and presented to the user, or exported to a file. Timestamps are in UTC. |
| Nominal Scenario | User accesses data viewing/reporting interface, applies filters (sensor, network, time), and retrieves the desired data. Data is displayed in tables/graphs or exported. |
| Variants       | Viewing live data. Viewing historical data. Viewing statistics. Viewing outliers. Exporting data (CSV/JSON). Viewing data on graphs. |
| Exceptions     | No data found matching criteria. User lacks permission (unlikely for viewing roles). System error during retrieval/export. Export file generation fails. |

##### Scenario S6.1: View Live Sensor Data

| Feature        | Description                                                                          |
| :------------- | :----------------------------------------------------------------------------------- |
| Precondition | User (Viewer/Operator/Admin) is authenticated and viewing a relevant dashboard/page. |
| Post condition | The most recent measurement data for the selected sensor(s) is displayed.            |
| Step#        | Description                                                                          |
| 1            | User navigates to a dashboard or sensor view showing current data.                   |
| 2            | System queries database for the most recent measurement(s) for relevant sensor(s).   |
| 3            | System displays the latest measurement value(s) and timestamp(s) (UTC, formatted).   |

##### Scenario S6.2: Retrieve Historical Measurement Data

| Feature        | Description                                                                                 |
| :------------- | :------------------------------------------------------------------------------------------ |
| Precondition | User (Viewer/Operator/Admin) is authenticated.                                              |
| Post condition | Historical measurement data matching the filter criteria is returned/displayed (UTC times). |
| Step#        | Description                                                                                 |
| 1            | User navigates to the data retrieval/reporting section.                                     |
| 2            | User selects sensor(s)/network and specifies date/time range filter.                        |
| 3            | System queries the database for measurement records matching the filter criteria.           |
| 4            | System returns/displays the list/set of historical measurement records (value, timestamp).  |

##### Scenario S6.3: Export Data Report

| Feature        | Description                                                                       |
| :------------- | :-------------------------------------------------------------------------------- |
| Precondition | User (Viewer/Operator/Admin) has identified data to export (e.g., via filters).   |
| Post condition | A data file (CSV/JSON) containing the selected data is downloaded by the user.    |
| Step#        | Description                                                                       |
| 1            | User selects the 'Export' option for the desired data set.                        |
| 2            | User chooses the export format (CSV or JSON).                                     |
| 3            | System retrieves the relevant data based on current filters/selection.            |
| 4            | System formats the retrieved data into the selected format (CSV/JSON).            |
| 5            | System generates the export file and provides it for download to the user.        |

##### Scenario S6.4: View Graph with Stats/Outliers

| Feature        | Description                                                                              |
| :------------- | :--------------------------------------------------------------------------------------- |
| Precondition | User (Viewer/Operator/Admin) is authenticated. Data exists for the selected scope/time.  |
| Post condition | A graph showing measurements, statistical thresholds (optional), and outliers (optional) is displayed. |
| Step#        | Description                                                                              |
| 1            | User navigates to a view/dashboard designed to show trends and analysis.                 |
| 2            | System retrieves measurements, relevant stats (μ, σ²), and outlier flags.                |
| 3            | System renders a graph displaying measurements, potentially with μ ± 2σ lines and highlighted outliers. |

##### Scenario S6.5: Handle Retrieval Request with No Matching Data

| Feature        | Description                                                                          |
| :------------- | :----------------------------------------------------------------------------------- |
| Precondition | User (Viewer/Operator/Admin) submits a data retrieval request that matches no records. |
| Post condition | User is informed that no data matches the criteria.                                  |
| Step#        | Description                                                                          |
| 1            | User submits a data retrieval request with criteria that match no records.           |
| 2            | System queries the database and finds no matching measurement records.               |
| 3            | System returns an empty data set and/or a message indicating "No data found".        |

##### Scenario S6.6: Retrieve Only Outlier Measurements

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | User (Viewer/Operator/Admin) uses a specific request (API/UI) for outliers only.    |
| Post condition | Only measurements flagged as outliers matching the criteria are returned.           |
| Step#        | Description                                                                         |
| 1            | User uses specific API endpoint or UI option to request *only* outliers for a scope/time. |
| 2            | System queries database specifically for measurement records flagged as outliers matching criteria. |
| 3            | System returns the list/set of outlier measurement records (value, timestamp, flag).|

##### Scenario S6.7: Confirm Retrieved Timestamps are UTC

| Feature        | Description                                                                           |
| :------------- | :------------------------------------------------------------------------------------ |
| Precondition | User (Viewer/Operator/Admin) has retrieved measurement data.                          |
| Post condition | Timestamps associated with the data are confirmed to be in UTC ISO 8601 format.       |
| Step#        | Description                                                                           |
| 1            | User retrieves measurement data (via S6.1, S6.2, S6.6, S6.3 etc.).                    |
| 2            | System provides timestamps in the retrieved/exported data.                            |
| 3            | User/Test verifies timestamps are formatted according to ISO 8601 UTC (e.g., with 'Z'). |

### Use case 7, UC7: Device Communication and Synchronization

| Feature          | Description                                                                                                  |
| :--------------- | :----------------------------------------------------------------------------------------------------------- |
| Actors Involved  | System (primarily), Gateway (implicitly), Sensor (implicitly), Operator/Admin (viewing status/logs/alerts)     |
| Precondition   | Gateways and Sensors are configured and expected to communicate. Network connectivity exists.                  |
| Post condition | System maintains awareness of device connectivity status. Communication issues are detected, logged, and potentially handled (e.g., retry). Data synchronization is maintained where possible. |
| Nominal Scenario | Gateways and sensors communicate reliably with the system. System periodically checks status or receives heartbeats. Data arrives in order or is handled correctly if out of order. Device status shows 'Online'. |
| Variants       | Device reconnects after disconnection. System handles out-of-order data packets correctly based on timestamps. |
| Exceptions     | Sensor stops sending data (timeout). Gateway communication lost (network error, timeout). Time synchronization drift detected between components. Errors are logged, status updated, alerts potentially triggered. |

##### Scenario S7.1: Detect and Log Sensor Disconnection

| Feature        | Description                                                                                  |
| :------------- | :------------------------------------------------------------------------------------------- |
| Precondition | A sensor is configured and expected to send data via its Gateway. System is monitoring.      |
| Post condition | Sensor status is potentially updated to 'Offline' or 'Unresponsive'. Disconnection event is logged. Alert may be triggered. |
| Step#        | Description                                                                                  |
| 1            | System monitors incoming data stream or checks status via gateway for expected sensor data.  |
| 2            | System detects lack of data/response from a specific sensor beyond a configured timeout.     |
| 3            | System logs a 'Sensor disconnected/unresponsive' event (including sensor ID, time).          |
| 4            | (Optional) System updates sensor status displayed in monitoring interfaces.                |
| 5            | (Optional) System triggers an alert/notification.                                            |

##### Scenario S7.2: Handle Gateway Communication Loss

| Feature        | Description                                                                                   |
| :------------- | :-------------------------------------------------------------------------------------------- |
| Precondition | System attempts communication with a registered Gateway. Network or Gateway issues prevent connection. |
| Post condition | Gateway status potentially updated to 'Offline'. Failure/retry events are logged. Alert may be triggered. |
| Step#        | Description                                                                                   |
| 1            | System attempts to communicate with a registered Gateway.                                   |
| 2            | Communication fails (e.g., timeout, network error).                                         |
| 3            | System logs the communication failure event (including gateway ID, time, error type).         |
| 4            | System initiates a retry mechanism according to its configuration.                            |
| 5            | (Optional) System updates gateway status displayed in monitoring interfaces.                |
| 6            | (Optional) System triggers an alert/notification if retries fail consistently.              |

##### Scenario S7.3: Detect and Log Time Synchronization Failure

| Feature        | Description                                                                               |
| :------------- | :---------------------------------------------------------------------------------------- |
| Precondition | System compares time sources (internal, gateway, sensor). Significant difference found. |
| Post condition | Time sync issue is logged. Corrective action or notification may occur.                   |
| Step#        | Description                                                                               |
| 1            | System periodically compares internal system time with gateway/sensor reported time.      |
| 2            | System detects significant time drift beyond an acceptable threshold.                     |
| 3            | System logs a 'Time synchronization issue detected' event (incl. device ID, time difference). |
| 4            | (Optional) System attempts automatic time correction or flags device for manual review.   |

##### Scenario S7.4: Confirm Reconnection and Synchronization

| Feature        | Description                                                                               |
| :------------- | :---------------------------------------------------------------------------------------- |
| Precondition | A device (Sensor/Gateway) was previously disconnected. Network/Device issue is resolved.  |
| Post condition | Device status updated to 'Online'. Reconnection logged. Normal data flow resumes.         |
| Step#        | Description                                                                               |
| 1            | System successfully re-establishes communication with the previously offline Sensor/Gateway. |
| 2            | System logs the 'Device reconnected' event.                                               |
| 3            | System resumes normal data collection/processing from the device.                         |
| 4            | (Optional) System updates device status displayed in monitoring interfaces.               |
| 5            | (Optional) System processes any data buffered by the device during disconnection.         |

### Use case 8, UC8: Access Control and Security

| Feature          | Description                                                                                                 |
| :--------------- | :---------------------------------------------------------------------------------------------------------- |
| Actors Involved  | Viewer, Operator, Admin, System                                                                             |
| Precondition   | User is authenticated (or attempting access) and tries to perform an action or access a resource. Communication occurs. |
| Post condition | Access is granted only if user role permits the action. Unauthorized attempts are blocked and potentially logged. Communication is secured via HTTPS. |
| Nominal Scenario | Authenticated user performs an action allowed by their role. System verifies permission and executes the action. HTTPS is used for communication. |
| Variants       | Admin successfully performs admin-only action. Operator successfully performs operator-allowed action. Viewer successfully performs view action. |
| Exceptions     | User attempts action not permitted by their role (access denied). Communication attempted over non-HTTPS (rejected or redirected). Permission check fails due to system error. |

##### Scenario S8.1: Viewer Attempt to Modify Data Denied

| Feature        | Description                                                                      |
| :------------- | :------------------------------------------------------------------------------- |
| Precondition | Authenticated user with 'Viewer' role attempts a restricted action (e.g., Edit). |
| Post condition | Access is denied. Attempt may be logged.                                         |
| Step#        | Description                                                                      |
| 1            | Viewer attempts to access an action restricted to Operator/Admin.                |
| 2            | System checks the user's role (Viewer) against required permission.              |
| 3            | System denies access to the action/page.                                         |
| 4            | System displays an 'Access Denied' or similar message.                            |
| 5            | (Optional) System logs the unauthorized access attempt (per S9.2).               |

##### Scenario S8.2: Operator Attempt to Access User Management Denied

| Feature        | Description                                                                        |
| :------------- | :--------------------------------------------------------------------------------- |
| Precondition | Authenticated user with 'Operator' role attempts to access user management.        |
| Post condition | Access is denied. Attempt may be logged.                                           |
| Step#        | Description                                                                        |
| 1            | Operator attempts to navigate to the 'User Management' section/URL.                |
| 2            | System checks the user's role (Operator) against required permission (Admin only). |
| 3            | System denies access to the section/page.                                          |
| 4            | System displays an 'Access Denied' or similar message.                             |
| 5            | (Optional) System logs the unauthorized access attempt (per S9.2).                 |

##### Scenario S8.3: HTTPS Enforced

| Feature        | Description                                                                        |
| :------------- | :--------------------------------------------------------------------------------- |
| Precondition | Any communication between user client/Gateway and the System backend occurs.       |
| Post condition | Communication channel is secured using HTTPS.                                      |
| Step#        | Description                                                                        |
| 1            | Client (User browser, Gateway, API client) initiates communication with the System. |
| 2            | System ensures connection uses HTTPS protocol.                                     |
| 3            | Client verifies secure connection (e.g., browser padlock).                         |

##### Scenario S8.5: Operator Successfully Modifies Topology (Permission Test)

| Feature        | Description                                                                       |
| :------------- | :-------------------------------------------------------------------------------- |
| Precondition | Authenticated user with 'Operator' role initiates a valid topology modification.  |
| Post condition | The topology modification is successfully completed (as per relevant UC3 scenario). |
| Step#        | Description                                                                       |
| 1            | Operator initiates an action to modify topology (e.g., Edit Sensor).              |
| 2            | System checks the user's role (Operator) against required permission (Operator/Admin). |
| 3            | Permission check passes; System proceeds with the topology modification action.   |

##### Scenario S8.6: Admin Successfully Creates a User (Permission Test)

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | Authenticated user with 'Admin' role initiates valid user creation.                 |
| Post condition | The user creation is successfully completed (as per scenario S2.1).                 |
| Step#        | Description                                                                         |
| 1            | Admin initiates action to create a new user.                                        |
| 2            | System checks the user's role (Admin) against required permission (Admin only).     |
| 3            | Permission check passes; System proceeds with the user creation action.             |

### Use case 9, UC9: General Logging and Error Handling Types

| Feature          | Description                                                                                                |
| :--------------- | :--------------------------------------------------------------------------------------------------------- |
| Actors Involved  | System (primarily), All other Actors (triggering events/errors or seeing messages)                           |
| Precondition   | A system event occurs (user action, data processing, communication attempt, error).                           |
| Post condition | Relevant event/error details are recorded in system logs. If an error impacted a user action, appropriate feedback is provided. System remains stable. |
| Nominal Scenario | System executes operations. As defined events occur (logins, CRUD actions, disconnections, outliers, errors), details are written to persistent logs according to logging policy. |
| Variants       | Logging different levels of detail (Info, Warning, Error). Handling different types of errors (validation, internal, external service). |
| Exceptions     | Logging system fails (e.g., disk full, configuration error).                                                   |

##### Scenario S9.1: Log Measurement Anomaly (Format Example)

| Feature        | Description                                                                         |
| :------------- | :---------------------------------------------------------------------------------- |
| Precondition | System receives measurement data in an unexpected/invalid format from a Gateway.    |
| Post condition | Measurement is rejected/quarantined. Specific error regarding format is logged.   |
| Step#        | Description                                                                         |
| 1            | Gateway sends measurement data with an unexpected format (e.g., non-numeric value). |
| 2            | System attempts parsing/validation and detects the format mismatch.                 |
| 3            | System rejects/quarantines the measurement.                                         |
| 4            | System logs a specific error: "Invalid measurement format received" (incl. details). |

##### Scenario S9.2: Log Unauthorized Access Attempt

| Feature        | Description                                                                      |
| :------------- | :------------------------------------------------------------------------------- |
| Precondition | An access attempt is denied due to role permissions (e.g., S8.1, S8.2).          |
| Post condition | Details of the denied access attempt are logged for security auditing.           |
| Step#        | Description                                                                      |
| 1            | System denies an action based on role permissions check.                         |
| 2            | System logs the specific unauthorized access attempt (incl. user, attempted action, time). |

##### Scenario S9.3: Handle Unexpected Internal Error

| Feature        | Description                                                                                 |
| :------------- | :------------------------------------------------------------------------------------------ |
| Precondition | An unexpected error (e.g., database connection loss, unhandled code exception) occurs.      |
| Post condition | Detailed technical error information logged internally. Generic error message shown to user. System attempts to remain stable. |
| Step#        | Description                                                                                 |
| 1            | User or System performs an action triggering an internal operation.                         |
| 2            | An unexpected internal error (e.g., database unavailable) occurs during processing.         |
| 3            | System's error handling mechanism catches the exception/error.                              |
| 4            | System logs detailed error information internally (e.g., stack trace, context, timestamp).  |
| 5            | System displays a generic, user-friendly error message (e.g., "An internal error occurred..."). |
```
```

# Glossary

![System Desing](G6_glossary.png)

# System Design



![System Desing](G6_systemDesign.png)

# Deployment Diagram



![Deployment Diagram](G6_deploymentDiagram.png)
