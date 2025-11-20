# Project Estimation

Date: 19/04/2025

Version: 1.0

# Estimation approach

Consider the GeoControl project as described in the swagger, assume that you are going to develop the project INDEPENDENT of the deadlines of the course, and from scratch

# Estimate by size

###

|                                                                                                         | Estimate |
| ------------------------------------------------------------------------------------------------------- | -------- |
| NC = Estimated number of classes to be developed                                                        |     30     |
| A = Estimated average size per class, in LOC                                                            |    100      |
| S = Estimated size of project, in LOC (= NC \* A)                                                       |     3000     |
| E = Estimated effort, in person hours (here use productivity 10 LOC per person hour)                    |     300     |
| C = Estimated cost, in euro (here use 1 person hour cost = 30 euro)                                     |     9000    |
| Estimated calendar time, in calendar weeks (Assume team of 4 people, 8 hours per day, 5 days per week ) |     1,9    |

# Estimate by product decomposition

###

| component name       | Estimated effort (person hours) |
| -------------------- | ------------------------------- |
| requirement document |             30           |
| design document      |             40           |
| code                 |             180           |
| unit tests           |             30           |
| api tests            |             20           |
| management documents |             30           |

# Estimate by activity decomposition

###

| Activity name | Estimated effort (person hours) |
| ------------- | ------------------------------- |
|Analyse stakeholders' requirements|25|
|Analyse system architecture|15|
|Define/Create models and design|20|
|Document refined requirements|20|
|Write and review source code|180|
|Write and perform unit tests|40|
|Perform API tests|20|
|Manage releases and release documents|30|


###

Insert here Gantt chart with above activities

![Gantt](G6_gantt.png)


# Summary

Report here the results of the three estimation approaches. The estimates may differ. Discuss here the possible reasons for the difference

|                                    | Estimated effort | Estimated duration |
| ---------------------------------- | ---------------- | ------------------ |
| estimate by size                   |         300         |     6 weeks |
| estimate by product decomposition  |           330       |   7 weeks  |
| estimate by activity decomposition |         350         |   8 weeks |

Estimates differs because activities that are taken into account while decomponing the efforts and duration also differs (may vary).