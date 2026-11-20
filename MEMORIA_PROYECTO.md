# Memoria del Proyecto — stoNcksWeb

**Asignatura:** Lenguajes de Programación II (1SF121) — UTP FISC  
**Facilitador:** Mgter. Pablo Fuller  
**Fecha de sustentación:** 07/12/2026 (07:50 AM – 09:50 AM, Aula 3-317)  
**Stack:** Java 17 (Jakarta EE 10 / Servlets 6.0 / JSP + JSTL), Apache Tomcat 10.1.61, Maven (`packaging: war`), Microsoft SQL Server (`StoncksDB`), BCrypt (`jbcrypt`), Gson, Chart.js.

---

## 1. Arquitectura y Reglas Aplicadas (Opción A)
* **Navegación Global:** 4 módulos principales (`HOME`, `Productos`, `Movimientos`, `Personal`).
* **Sub-modales integrados:** `Categorías` y `Unidades de Medida` dentro de `Productos`.
* **Base de Datos (`StoncksDB`):**
  * 5 tablas base obligatorias: `Rol`, `Usuario`, `UnidadMedida`, `Categoria`, `Producto`.
  * 2 tablas adicionales (máximo permitido): `Empresa`, `MovimientosInventario`.
* **Variables de entorno requeridas (en IntelliJ / Tomcat / Azure):**
  * `DB_URL`
  * `DB_USER`
  * `DB_PASSWORD`

---

## 2. Estado Actual de Archivos Implementados

### Base de datos (`database/`)
* `database/01_esquema_tablas.sql` — 7 tablas con PK, FK, UQ, CK e índices.
* `database/02_procedimientos_almacenados.sql` — `sp_loginUsuario`, `sp_registrarEmpresaYUsuario`, `sp_reenviarCodigo5Min`, `sp_confirmarCodigo`, `sp_cambiarClaveTemporal`, `sp_dashboardHome` (4 ResultSets), `sp_crudUnidadMedida`, `sp_crudCategoria`, `sp_crudProducto`, `sp_crudPersonal`, `sp_registrarMovimiento`, `sp_anularMovimientoContraAsiento`, `sp_listarMovimientos`.
* `database/03_datos_prueba.sql` — Empresa demo, roles (`Administrador`, `Empleado`), usuarios `admin` y `empleado`, unidades, categorías, productos (con stock bajo y agotado) y movimiento inicial.

### Backend Java (`src/main/java/com/stoncks/stoncksweb/`)
* `config/`: `ConexionDB.java`, `ProbarConexion.java`, `GenerarHash.java`.
* `model/`: `EntidadBase.java` (`abstract`, `static final APP_NAME`, `protected normalizarTexto`, `final obtenerAuditoriaBase`, `abstract validar`), `Rol.java`, `Empresa.java`, `Usuario.java`, `UnidadMedida.java`, `Categoria.java`, `Producto.java`, `MovimientoInventario.java`.
* `dao/`: `CrudDAO.java` (interfaz genérica), `AutenticacionDAO.java`, `DashboardDAO.java`, `UnidadMedidaDAO.java`, `CategoriaDAO.java`, `ProductoDAO.java`, `MovimientoInventarioDAO.java` (usa `LinkedList` FIFO), `PersonalDAO.java`.
* `controlador/`: `AuthFilter.java` (protege rutas y fuerza `ResetearClave = 1`), `LoginServlet.java`, `RegistroServlet.java`, `VerificarCodigoServlet.java`, `CambioClaveServlet.java`, `LogoutServlet.java`, `InicioServlet.java`, `ProductosServlet.java`, `CategoriasServlet.java`, `UnidadesServlet.java`, `MovimientosServlet.java`, `PersonalServlet.java`.

### Frontend (`src/main/webapp/`)
* `index.jsp` → redirige a `/login`.
* `css/auth.css` y `css/app.css`.
* `WEB-INF/vistas/`: `login.jsp`, `registro.jsp`, `verificar.jsp`, `cambiarClave.jsp`, `home.jsp`, `productos.jsp`, `movimientos.jsp`, `personal.jsp`.

### Empaquetado
* Compilado y empaquetado con `mvnw.cmd clean package` (`JAVA_HOME=C:\Users\Edgar\.jdks\openjdk-27`):
  * Artefacto generado: `target/stoNcksWeb-1.0-SNAPSHOT.war` (`BUILD SUCCESS`).

---

## 3. Qué Ya Está Probado vs. Qué Falta

### Probado y funcionando
- [x] Esquema SQL y procedimientos ejecutados en SQL Server local (`StoncksDB`).
- [x] Conexión JDBC desde `ProbarConexion` y desde Tomcat.
- [x] Hashes BCrypt generados y actualizados en `admin` y `empleado`.
- [x] Login, redirección obligatoria `ResetearClave = 1` (`empleado`) y acceso a `HOME` / `Productos`.
- [x] Generación del `.war` con Maven.

### Pendiente para la próxima sesión
- [ ] **Pruebas en vivo en navegador** de `Movimientos` (Entrada, Salida, Transferencia, Ajuste, Carga masiva `LinkedList`, Anular contra-asiento, evidencia) y `Personal` (alta con clave temporal y control de rol `Administrador`).
- [ ] **Despliegue en Azure:**
  1. Crear `StoncksDB` en Azure SQL Database y ejecutar los 3 scripts SQL (más los hashes BCrypt).
  2. Crear App Service (Java 17 + Tomcat 10.1), configurar `DB_URL`, `DB_USER`, `DB_PASSWORD` y subir `target/stoNcksWeb-1.0-SNAPSHOT.war`.
  3. Probar la URL HTTPS de Azure desde PC y celular.
- [ ] **Documento Escrito Final (9 capítulos):** Portada, índice, introducción/objetivos, arquitectura, diagrama ER + scripts, diagrama de clases UML, descripción de módulos, capturas de evidencia, conclusiones/bibliografía.
- [ ] **Preparación de Sustentación Individual (10%):** Repasar ubicación exacta de los conceptos POO (`EntidadBase`, `CrudDAO<T>`, `super`, `@Override`, sobrecarga, `static`/`final`, `ArrayList` vs `LinkedList`).
