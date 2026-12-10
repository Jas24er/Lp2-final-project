# stoNcksWeb — Web Inventory Management System

A full-stack web inventory management system built with **Java 17 (Jakarta EE 10 / Servlets 6.0 / JSP)**, **Apache Tomcat 10.1**, and **Microsoft SQL Server**, featuring stored-procedure-driven business logic, role-based access control, and real-time inventory analytics.

---

## Key Features

- **Authentication & Security**
  - BCrypt password hashing (`jbcrypt`), route protection via `AuthFilter`, verification code flow, and forced password reset for newly created temporary accounts.
  - Role-based access control (`Administrador`, `Empleado`).
- **Analytics Dashboard (`HOME`)**
  - Real-time KPIs, low-stock / out-of-stock alerts, and interactive visualizations powered by **Chart.js**.
- **Product & Catalog Management**
  - Full CRUD for **Products**, **Categories**, and **Units of Measure**, backed by SQL Server stored procedures.
- **Inventory Movements (`Movimientos`)**
  - Supports **In**, **Out**, **Transfer**, and **Adjustment** movements, batch queue processing (`LinkedList` FIFO), and movement reversal via counter-entries (*contra-asiento*).
- **Staff Management (`Personal`)**
  - User onboarding with temporary credentials and role assignment restricted to administrators.

---

## Tech Stack

- **Backend:** Java 17, Jakarta EE 10 (Servlets 6.0, JSP + JSTL), Maven (`war` packaging)
- **Server:** Apache Tomcat 10.1
- **Database:** Microsoft SQL Server (`StoncksDB`) with Stored Procedures & JDBC
- **Security & Serialization:** jBCrypt, Gson
- **Frontend:** JSP/CSS, Chart.js *(plus `frontend/` workspace with React 19, TypeScript, Vite, Tailwind CSS v4)*

---

## Project Structure

```text
├── database/
│   ├── 01_esquema_tablas.sql              # 7 normalized tables (PK, FK, constraints, indexes)
│   ├── 02_procedimientos_almacenados.sql  # Stored procedures for auth, dashboard, CRUD & movements
│   └── 03_datos_prueba.sql                # Seed data (demo company, roles, users, sample products)
├── src/main/java/com/stoncks/stoncksweb/
│   ├── config/                            # JDBC connection & DB health check (ProbarConexion)
│   ├── model/                             # OOP domain models extending EntidadBase
│   ├── dao/                               # Generic CrudDAO<T> interface & DAO implementations
│   └── controlador/                       # AuthFilter & Jakarta Servlets per module
├── src/main/webapp/
│   ├── css/                               # Auth & application stylesheets
│   └── WEB-INF/vistas/                    # JSP views (login, home, productos, movimientos, personal)
├── frontend/                              # React 19 + TypeScript + Vite + Tailwind v4 UI workspace
└── pom.xml                                # Maven configuration
```

---

## Local Setup

### Prerequisites
- **JDK 17+**
- **Apache Tomcat 10.1**
- **Microsoft SQL Server**
- **Maven** (or the included `./mvnw` / `mvnw.cmd` wrapper)

### 1. Clone the repository
```sh
git clone https://github.com/Jas24er/Lp2-final-project.git
cd Lp2-final-project
```

### 2. Set up the database
Execute the scripts inside `database/` in order on your SQL Server instance (`StoncksDB`):
1. `01_esquema_tablas.sql`
2. `02_procedimientos_almacenados.sql`
3. `03_datos_prueba.sql`

### 3. Configure environment variables
Set the following environment variables in your IDE / Tomcat **Run Configuration** (never commit credentials to the repository):
- `DB_URL` — JDBC connection string for `StoncksDB`
- `DB_USER` — SQL Server username
- `DB_PASSWORD` — SQL Server password

Also create the `src/main/webapp/uploads` directory locally if it does not exist.

### 4. Verify & Run
1. Run `com.stoncks.stoncksweb.config.ProbarConexion` to verify the database connection.
2. Build the WAR artifact or deploy `stoNcksWeb:war exploded` on **Tomcat 10.1** with context path `/stoNcksWeb`:
   ```sh
   ./mvnw clean package
   ```

---

## Contact

**Edgar Saldaña** — [edgarjaser1790@gmail.com](mailto:edgarjaser1790@gmail.com)
