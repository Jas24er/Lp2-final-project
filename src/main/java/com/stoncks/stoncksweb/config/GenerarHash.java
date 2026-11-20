package com.stoncks.stoncksweb.config;

import org.mindrot.jbcrypt.BCrypt;

/**
 * Utilidad de consola para generar hashes BCrypt (costo 12)
 * para las cuentas de prueba iniciales en SQL Server.
 */
public class GenerarHash {

    public static void main(String[] args) {
        String claveAdmin = "Admin123*";
        String claveEmpleado = "Empleado123*";

        String hashAdmin = BCrypt.hashpw(claveAdmin, BCrypt.gensalt(12));
        String hashEmpleado = BCrypt.hashpw(claveEmpleado, BCrypt.gensalt(12));

        System.out.println("=== Hashes BCrypt generados (copiar a SSMS) ===");
        System.out.println("admin (" + claveAdmin + "):");
        System.out.println(hashAdmin);
        System.out.println();
        System.out.println("empleado (" + claveEmpleado + "):");
        System.out.println(hashEmpleado);
        System.out.println();
        System.out.println("Script SQL listo para ejecutar en StoncksDB:");
        System.out.println("UPDATE dbo.Usuario SET Clave = '" + hashAdmin + "' WHERE Alias = 'admin';");
        System.out.println("UPDATE dbo.Usuario SET Clave = '" + hashEmpleado + "' WHERE Alias = 'empleado';");
    }
}
