package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;
import com.stoncks.stoncksweb.model.Usuario;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * DAO responsable de autenticación, registro de empresa/usuario,
 * verificación de código de 6 dígitos y cambio de clave temporal.
 */
public class AutenticacionDAO {

    public Usuario autenticar(String user, String clave) throws SQLException {
        if (user == null || user.isBlank() || clave == null || clave.isBlank()) {
            return null;
        }

        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_loginUsuario(?)}")) {

            cs.setString(1, user.trim());

            try (ResultSet rs = cs.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }

                String hashClave = rs.getString("HashClave");
                boolean activo = rs.getBoolean("Activo");

                if (!activo || hashClave == null) {
                    return null;
                }

                boolean claveCorrecta;
                try {
                    claveCorrecta = BCrypt.checkpw(clave, hashClave);
                } catch (IllegalArgumentException e) {
                    return null;
                }

                if (!claveCorrecta) {
                    return null;
                }

                return new Usuario(
                        rs.getInt("IdUsuario"),
                        rs.getInt("IdEmpresa"),
                        rs.getString("NombreEmpresa"),
                        rs.getInt("IdRol"),
                        rs.getString("NombreRol"),
                        rs.getString("NombreCompleto"),
                        rs.getString("NombreUsuario"),
                        rs.getString("Correo"),
                        rs.getString("Actividad"),
                        rs.getBoolean("ResetearClave"),
                        activo
                );
            }
        }
    }

    public void registrarEmpresaYUsuario(String nombre, String alias, String nombreEmpresa,
                                         String correo, String clavePlana, String codigoVerificacion)
            throws SQLException {
        String claveHash = BCrypt.hashpw(clavePlana, BCrypt.gensalt(12));

        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_registrarEmpresaYUsuario(?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, nombre.trim());
            cs.setString(2, alias.trim());
            cs.setString(3, nombreEmpresa.trim());
            cs.setString(4, correo.trim());
            cs.setString(5, claveHash);
            cs.setString(6, codigoVerificacion);
            cs.execute();
        }
    }

    public void confirmarCodigo(String aliasOCorreo, String codigo) throws SQLException {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_confirmarCodigo(?, ?)}")) {

            cs.setString(1, aliasOCorreo.trim());
            cs.setString(2, codigo.trim());
            cs.execute();
        }
    }

    public void reenviarCodigo(String aliasOCorreo, String nuevoCodigo) throws SQLException {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_reenviarCodigo5Min(?, ?)}")) {

            cs.setString(1, aliasOCorreo.trim());
            cs.setString(2, nuevoCodigo);
            cs.execute();
        }
    }

    public void cambiarClaveTemporal(int idUsuario, String nuevaClavePlana) throws SQLException {
        String nuevaClaveHash = BCrypt.hashpw(nuevaClavePlana, BCrypt.gensalt(12));

        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_cambiarClaveTemporal(?, ?)}")) {

            cs.setInt(1, idUsuario);
            cs.setString(2, nuevaClaveHash);
            cs.execute();
        }
    }
}
