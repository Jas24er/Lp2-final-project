package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;
import com.stoncks.stoncksweb.model.Usuario;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * DAO responsable de autenticación, registro de empresa/usuario,
 * verificación de código de 6 dígitos, recuperación de contraseña y cambio de clave temporal.
 */
public class AutenticacionDAO {

    public static final String PREFIJO_RECUPERACION = "R:";
    public static final int COOLDOWN_RECUPERACION_SEG = 60;
    public static final int EXPIRACION_RECUPERACION_SEG = 900;

    public record CuentaRecuperacion(
            int idUsuario,
            String nombre,
            String alias,
            String correo,
            boolean activo,
            boolean tieneCodigoRecuperacion,
            Integer segundosDesdeCodigo
    ) {
    }

    public enum EstadoRestablecimiento {
        EXITO,
        NO_ENCONTRADO,
        SIN_CODIGO,
        CODIGO_EXPIRADO,
        CODIGO_INCORRECTO
    }

    public record ResultadoRestablecimiento(
            EstadoRestablecimiento estado,
            int idUsuario,
            String nombre,
            String correo
    ) {
    }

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

    public boolean existeAlias(String alias) throws SQLException {
        if (alias == null || alias.isBlank()) {
            return false;
        }

        String sql = "SELECT 1 FROM dbo.Usuario WHERE Alias = ?";
        try (Connection cn = ConexionDB.getConexion();
             PreparedStatement ps = cn.prepareStatement(sql)) {

            ps.setString(1, alias.trim());
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public String obtenerCorreoPorAliasOCorreo(String aliasOCorreo) throws SQLException {
        if (aliasOCorreo == null || aliasOCorreo.isBlank()) {
            return null;
        }

        String sql = "SELECT Correo FROM dbo.Usuario WHERE Alias = ? OR Correo = ?";
        try (Connection cn = ConexionDB.getConexion();
             PreparedStatement ps = cn.prepareStatement(sql)) {

            String valor = aliasOCorreo.trim();
            ps.setString(1, valor);
            ps.setString(2, valor);

            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString("Correo") : null;
            }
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

    public CuentaRecuperacion buscarCuentaParaRecuperacion(String aliasOCorreo) throws SQLException {
        if (aliasOCorreo == null || aliasOCorreo.isBlank()) {
            return null;
        }

        String sql = """
                SELECT u.IdUsuario, u.Nombre, u.Alias, u.Correo, u.Activo,
                       u.CodigoVerificacion,
                       CASE
                           WHEN u.FechaUltimoCodigo IS NULL THEN NULL
                           ELSE DATEDIFF(SECOND, u.FechaUltimoCodigo, GETDATE())
                       END AS SegundosDesdeCodigo
                FROM dbo.Usuario u
                INNER JOIN dbo.Empresa e ON u.IdEmpresa = e.IdEmpresa
                WHERE (u.Alias = ? OR u.Correo = ?)
                  AND e.Activo = 1
                """;

        try (Connection cn = ConexionDB.getConexion();
             PreparedStatement ps = cn.prepareStatement(sql)) {

            String valor = aliasOCorreo.trim();
            ps.setString(1, valor);
            ps.setString(2, valor);

            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }

                String codigoActual = rs.getString("CodigoVerificacion");
                Object segObj = rs.getObject("SegundosDesdeCodigo");
                Integer segundos = (segObj instanceof Number n) ? n.intValue() : null;
                boolean tieneCodigo = codigoActual != null && codigoActual.startsWith(PREFIJO_RECUPERACION);

                return new CuentaRecuperacion(
                        rs.getInt("IdUsuario"),
                        rs.getString("Nombre"),
                        rs.getString("Alias"),
                        rs.getString("Correo"),
                        rs.getBoolean("Activo"),
                        tieneCodigo,
                        segundos
                );
            }
        }
    }

    public void guardarCodigoRecuperacion(int idUsuario, String codigo6Digitos) throws SQLException {
        String sql = """
                UPDATE dbo.Usuario
                SET CodigoVerificacion = ?,
                    FechaUltimoCodigo  = GETDATE()
                WHERE IdUsuario = ?
                  AND Activo = 1
                """;

        try (Connection cn = ConexionDB.getConexion();
             PreparedStatement ps = cn.prepareStatement(sql)) {

            ps.setString(1, PREFIJO_RECUPERACION + codigo6Digitos.trim());
            ps.setInt(2, idUsuario);
            ps.executeUpdate();
        }
    }

    public void invalidarCodigoRecuperacion(int idUsuario) throws SQLException {
        String sql = """
                UPDATE dbo.Usuario
                SET CodigoVerificacion = NULL,
                    FechaUltimoCodigo  = NULL
                WHERE IdUsuario = ?
                  AND CodigoVerificacion LIKE 'R:%'
                """;

        try (Connection cn = ConexionDB.getConexion();
             PreparedStatement ps = cn.prepareStatement(sql)) {

            ps.setInt(1, idUsuario);
            ps.executeUpdate();
        }
    }

    public ResultadoRestablecimiento restablecerClaveConCodigo(String aliasOCorreo, String codigo6Digitos,
                                                              String nuevaClavePlana) throws SQLException {
        if (aliasOCorreo == null || aliasOCorreo.isBlank()) {
            return new ResultadoRestablecimiento(EstadoRestablecimiento.NO_ENCONTRADO, 0, null, null);
        }

        String sqlSelect = """
                SELECT u.IdUsuario, u.Nombre, u.Correo, u.CodigoVerificacion,
                       CASE
                           WHEN u.FechaUltimoCodigo IS NULL THEN NULL
                           ELSE DATEDIFF(SECOND, u.FechaUltimoCodigo, GETDATE())
                       END AS SegundosDesdeCodigo
                FROM dbo.Usuario u
                INNER JOIN dbo.Empresa e ON u.IdEmpresa = e.IdEmpresa
                WHERE (u.Alias = ? OR u.Correo = ?)
                  AND u.Activo = 1
                  AND e.Activo = 1
                """;

        try (Connection cn = ConexionDB.getConexion()) {
            int idUsuario;
            String nombre;
            String correo;
            String codigoGuardado;
            Integer segundos;

            try (PreparedStatement ps = cn.prepareStatement(sqlSelect)) {
                String valor = aliasOCorreo.trim();
                ps.setString(1, valor);
                ps.setString(2, valor);

                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        return new ResultadoRestablecimiento(EstadoRestablecimiento.NO_ENCONTRADO, 0, null, null);
                    }
                    idUsuario = rs.getInt("IdUsuario");
                    nombre = rs.getString("Nombre");
                    correo = rs.getString("Correo");
                    codigoGuardado = rs.getString("CodigoVerificacion");
                    Object segObj = rs.getObject("SegundosDesdeCodigo");
                    segundos = (segObj instanceof Number n) ? n.intValue() : null;
                }
            }

            if (codigoGuardado == null || !codigoGuardado.startsWith(PREFIJO_RECUPERACION) || segundos == null) {
                return new ResultadoRestablecimiento(EstadoRestablecimiento.SIN_CODIGO, idUsuario, nombre, correo);
            }

            if (segundos > EXPIRACION_RECUPERACION_SEG) {
                return new ResultadoRestablecimiento(EstadoRestablecimiento.CODIGO_EXPIRADO, idUsuario, nombre, correo);
            }

            String codigoEsperado = PREFIJO_RECUPERACION + (codigo6Digitos == null ? "" : codigo6Digitos.trim());
            if (!codigoGuardado.equals(codigoEsperado)) {
                return new ResultadoRestablecimiento(EstadoRestablecimiento.CODIGO_INCORRECTO, idUsuario, nombre, correo);
            }

            String nuevaClaveHash = BCrypt.hashpw(nuevaClavePlana, BCrypt.gensalt(12));
            String sqlUpdate = """
                    UPDATE dbo.Usuario
                    SET Clave              = ?,
                        CodigoVerificacion = NULL,
                        FechaUltimoCodigo  = NULL,
                        ResetearClave      = 0,
                        Actividad          = 'Contraseña restablecida'
                    WHERE IdUsuario = ?
                      AND Activo = 1
                      AND CodigoVerificacion = ?
                      AND FechaUltimoCodigo IS NOT NULL
                      AND DATEDIFF(SECOND, FechaUltimoCodigo, GETDATE()) <= ?
                    """;

            try (PreparedStatement psUpd = cn.prepareStatement(sqlUpdate)) {
                psUpd.setString(1, nuevaClaveHash);
                psUpd.setInt(2, idUsuario);
                psUpd.setString(3, codigoEsperado);
                psUpd.setInt(4, EXPIRACION_RECUPERACION_SEG);

                if (psUpd.executeUpdate() == 1) {
                    return new ResultadoRestablecimiento(EstadoRestablecimiento.EXITO, idUsuario, nombre, correo);
                }
                return new ResultadoRestablecimiento(EstadoRestablecimiento.CODIGO_EXPIRADO, idUsuario, nombre, correo);
            }
        }
    }
}
