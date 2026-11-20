package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;
import com.stoncks.stoncksweb.model.Categoria;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

public class CategoriaDAO implements CrudDAO<Categoria> {

    @Override
    public List<Categoria> listar(String buscar) {
        List<Categoria> lista = new ArrayList<>();
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudCategoria(?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "LISTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setNull(3, Types.VARCHAR);
            cs.setNull(4, Types.VARCHAR);
            cs.setNull(5, Types.INTEGER);
            if (buscar == null || buscar.isBlank()) {
                cs.setNull(6, Types.VARCHAR);
            } else {
                cs.setString(6, buscar.trim());
            }

            try (ResultSet rs = cs.executeQuery()) {
                while (rs.next()) {
                    Categoria c = new Categoria(
                            rs.getInt("IdCategoria"),
                            rs.getString("Nombre"),
                            rs.getString("Descripcion"),
                            rs.getInt("IdUnidadMedida"),
                            rs.getBoolean("Activo")
                    );
                    c.setNombreUnidad(rs.getString("NombreUnidad"));
                    c.setSimboloUnidad(rs.getString("SimboloUnidad"));
                    lista.add(c);
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al listar categorías", e);
        }
        return lista;
    }

    @Override
    public Categoria obtenerPorId(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudCategoria(?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "OBTENER");
            cs.setInt(2, id);
            cs.setNull(3, Types.VARCHAR);
            cs.setNull(4, Types.VARCHAR);
            cs.setNull(5, Types.INTEGER);
            cs.setNull(6, Types.VARCHAR);

            try (ResultSet rs = cs.executeQuery()) {
                if (rs.next()) {
                    return new Categoria(
                            rs.getInt("IdCategoria"),
                            rs.getString("Nombre"),
                            rs.getString("Descripcion"),
                            rs.getInt("IdUnidadMedida"),
                            rs.getBoolean("Activo")
                    );
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al obtener categoría", e);
        }
        return null;
    }

    @Override
    public boolean guardar(Categoria obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudCategoria(?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "INSERTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setString(3, obj.getNombre());
            cs.setString(4, obj.getDescripcion());
            cs.setInt(5, obj.getIdUnidadMedida());
            cs.setNull(6, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al guardar categoría: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean actualizar(Categoria obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudCategoria(?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "ACTUALIZAR");
            cs.setInt(2, obj.getId());
            cs.setString(3, obj.getNombre());
            cs.setString(4, obj.getDescripcion());
            cs.setInt(5, obj.getIdUnidadMedida());
            cs.setNull(6, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al actualizar categoría: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean eliminar(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudCategoria(?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "ELIMINAR");
            cs.setInt(2, id);
            cs.setNull(3, Types.VARCHAR);
            cs.setNull(4, Types.VARCHAR);
            cs.setNull(5, Types.INTEGER);
            cs.setNull(6, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al eliminar categoría", e);
        }
    }
}
