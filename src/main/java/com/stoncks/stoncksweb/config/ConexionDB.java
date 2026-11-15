package com.stoncks.stoncksweb.config;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Clase de conexión centralizada (Singleton utilitario) hacia Microsoft SQL Server
 * mediante variables de entorno (DB_URL, DB_USER, DB_PASSWORD).
 */
public final class ConexionDB {

    private static final String URL = System.getenv("DB_URL");
    private static final String USER = System.getenv("DB_USER");
    private static final String PASSWORD = System.getenv("DB_PASSWORD");

    private ConexionDB() {
        // Constructor privado para evitar instanciación.
    }

    /**
     * Obtiene una conexión JDBC activa hacia SQL Server.
     *
     * @return objeto {@link Connection} listo para usar en try-with-resources.
     * @throws SQLException si faltan variables de entorno o falla la conexión.
     */
    public static Connection getConexion() throws SQLException {
        if (URL == null || URL.isBlank()
                || USER == null || USER.isBlank()
                || PASSWORD == null || PASSWORD.isBlank()) {
            throw new SQLException(
                    "Variables de entorno DB_URL, DB_USER o DB_PASSWORD no configuradas."
            );
        }

        try {
            Class.forName("com.microsoft.sqlserver.jdbc.SQLServerDriver");
        } catch (ClassNotFoundException e) {
            throw new SQLException(
                    "No se encontró el controlador JDBC de SQL Server (mssql-jdbc).", e
            );
        }

        DriverManager.setLoginTimeout(10);
        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}
