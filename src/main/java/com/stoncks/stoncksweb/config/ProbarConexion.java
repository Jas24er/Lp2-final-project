package com.stoncks.stoncksweb.config;

import java.sql.Connection;
import java.sql.SQLException;

/**
 * Clase independiente para verificar la conexión JDBC con SQL Server
 * sin necesidad de iniciar Apache Tomcat.
 */
public class ProbarConexion {

    public static void main(String[] args) {
        System.out.println("Probando conexión con SQL Server...");

        try (Connection cn = ConexionDB.getConexion()) {
            if (cn != null && !cn.isClosed()) {
                System.out.println("¡Conexión Exitosa...!");
                System.out.println("Base de Datos: " + cn.getCatalog());
                System.out.println("Servidor: " + cn.getMetaData().getDatabaseProductName());
            }
        } catch (SQLException e) {
            System.err.println("¡Error al conectarse con SQL Server!");
            System.err.println("Mensaje: " + e.getMessage());
            System.err.println("Estado SQL: " + e.getSQLState() + "; código: " + e.getErrorCode());
            System.exit(1);
        }
    }
}
