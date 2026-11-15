package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;
import com.stoncks.stoncksweb.model.Rol;
import com.stoncks.stoncksweb.model.Usuario;
import org.mindrot.jbcrypt.BCrypt;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

public class PersonalDAO implements CrudDAO<Usuario> {

    private int idEmpresaDefault = 1;

    public PersonalDAO() {}

    public PersonalDAO(int idEmpresaDefault) {
        this.idEmpresaDefault = idEmpresaDefault;
    }

    @Override
    public List<Usuario> listar(String buscar) {
        return listar(this.idEmpresaDefault, buscar);
    }

    public List<Usuario> listar(int idEmpresa, String buscar) {
        List<Usuario> lista = new ArrayList<>();
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudPersonal(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "LISTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setInt(3, idEmpresa);
            for (int i = 4; i <= 10; i++) cs.setNull(i, Types.VARCHAR);
            if (buscar == null || buscar.isBlank()) {
                cs.setNull(11, Types.VARCHAR);
            } else {
                cs.setString(11, buscar.trim());
            }

            try (ResultSet rs = cs.executeQuery()) {
                while (rs.next()) {
                    lista.add(new Usuario(
                            rs.getInt("IdUsuario"),
                            rs.getInt("IdEmpresa"),
                            "",
                            rs.getInt("IdRol"),
                            rs.getString("NombreRol"),
                            rs.getString("Nombre"),
                            rs.getString("Alias"),
                            rs.getString("Correo"),
                            rs.getString("Actividad"),
                            rs.getBoolean("ResetearClave"),
                            rs.getBoolean("Activo")
                    ));
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al listar personal: " + e.getMessage(), e);
        }
        return lista;
    }

    public List<Rol> listarRoles() {
        List<Rol> roles = new ArrayList<>();
        String sql = "SELECT IdRol, Nombre, Descripcion, Activo FROM dbo.Rol WHERE Activo = 1 ORDER BY Nombre ASC";
        try (Connection cn = ConexionDB.getConexion();
             PreparedStatement ps = cn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                roles.add(new Rol(
                        rs.getInt("IdRol"),
                        rs.getString("Nombre"),
                        rs.getString("Descripcion"),
                        rs.getBoolean("Activo")
                ));
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al listar roles", e);
        }
        return roles;
    }

    @Override
    public Usuario obtenerPorId(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudPersonal(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "OBTENER");
            cs.setInt(2, id);
            for (int i = 3; i <= 11; i++) cs.setNull(i, Types.VARCHAR);

            try (ResultSet rs = cs.executeQuery()) {
                if (rs.next()) {
                    return new Usuario(
                            rs.getInt("IdUsuario"),
                            rs.getInt("IdEmpresa"),
                            "",
                            rs.getInt("IdRol"),
                            rs.getString("NombreRol"),
                            rs.getString("Nombre"),
                            rs.getString("Alias"),
                            rs.getString("Correo"),
                            rs.getString("Actividad"),
                            rs.getBoolean("ResetearClave"),
                            rs.getBoolean("Activo")
                    );
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al obtener usuario", e);
        }
        return null;
    }

    public boolean guardarConClaveTemporal(Usuario obj, String claveTemporal) {
        if (obj == null || !obj.validar()) return false;
        String hash = BCrypt.hashpw(claveTemporal, BCrypt.gensalt(12));
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudPersonal(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "INSERTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setInt(3, obj.getIdEmpresa());
            cs.setInt(4, obj.getIdRol());
            cs.setString(5, obj.getNombreCompleto());
            cs.setString(6, obj.getAlias());
            cs.setString(7, obj.getCorreo());
            cs.setString(8, hash);
            cs.setString(9, obj.getActividad());
            cs.setBoolean(10, true); // ResetearClave = 1 obligatorio
            cs.setNull(11, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al registrar personal: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean guardar(Usuario obj) {
        return guardarConClaveTemporal(obj, "Temporal123*");
    }

    @Override
    public boolean actualizar(Usuario obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudPersonal(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "ACTUALIZAR");
            cs.setInt(2, obj.getId());
            cs.setInt(3, obj.getIdEmpresa());
            cs.setInt(4, obj.getIdRol());
            cs.setString(5, obj.getNombreCompleto());
            cs.setString(6, obj.getAlias());
            cs.setString(7, obj.getCorreo());
            cs.setNull(8, Types.VARCHAR);
            cs.setString(9, obj.getActividad());
            cs.setNull(10, Types.BIT);
            cs.setNull(11, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al actualizar personal: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean eliminar(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudPersonal(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "ELIMINAR");
            cs.setInt(2, id);
            for (int i = 3; i <= 11; i++) cs.setNull(i, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al eliminar personal", e);
        }
    }
}
