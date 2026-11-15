# stoNcksWeb

## Preparación para integrantes 2 y 3

1. Clonar el repositorio y cambiar a la rama de trabajo:

   ```sh
   git clone https://github.com/Jas24er/Lp2-final-project.git
   cd Lp2-final-project
   git checkout develop
   ```

2. Abrir la carpeta en IntelliJ IDEA y pulsar **Reload All Maven Projects**. Usar JDK 17 o posterior.
3. Crear `src/main/webapp/uploads` en cada equipo; esta carpeta está excluida de Git.
4. En **Run > Edit Configurations**, crear una configuración **Tomcat Server > Local** para Tomcat 10.1 y desplegar el artefacto `stoNcksWeb:war exploded` con el contexto `/stoNcksWeb`.
5. En **Startup/Connection > Pass environment variables** de Tomcat, definir `DB_URL`, `DB_USER` y `DB_PASSWORD` con los datos locales de SQL Server. Configurar las mismas variables en **Environment variables** de la configuración de ejecución de `com.stoncks.stoncksweb.config.ProbarConexion`.
6. Ejecutar `ProbarConexion` para comprobar la conexión antes de iniciar Tomcat.

Mantener las contraseñas en la configuración local de cada integrante y fuera del repositorio.
