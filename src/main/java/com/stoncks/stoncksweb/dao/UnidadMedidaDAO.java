package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;
import com.stoncks.stoncksweb.model.UnidadMedida;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

public class UnidadMedidaDAO implements CrudDAO<UnidadMedida> {

    @Override
    public List<UnidadMedida> listar(String buscar) {
        List<UnidadMedida> lista = new ArrayList<>();
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudUnidadMedida(?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "LISTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setNull(3, Types.VARCHAR);
            cs.setNull(4, Types.VARCHAR);
            cs.setNull(5, Types.VARCHAR);
            cs.setNull(6, Types.DECIMAL);
            if (buscar == null || buscar.isBlank()) {
                cs.setNull(7, Types.VARCHAR);
            } else {
                cs.setString(7, buscar.trim());
            }

            try (ResultSet rs = cs.executeQuery()) {
                while (rs.next()) {
                    lista.add(new UnidadMedida(
                            rs.getInt("IdUnidadMedida"),
                            rs.getString("Nombre"),
                            rs.getString("Simbolo"),
                            rs.getString("UnidadBase"),
                            rs.getBigDecimal("ValorEquivalente"),
                            rs.getBoolean("Activo")
                    ));
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al listar unidades de medida", e);
        }
        return lista;
    }

    @Override
    public UnidadMedida obtenerPorId(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudUnidadMedida(?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "OBTENER");
            cs.setInt(2, id);
            cs.setNull(3, Types.VARCHAR);
            cs.setNull(4, Types.VARCHAR);
            cs.setNull(5, Types.VARCHAR);
            cs.setNull(6, Types.DECIMAL);
            cs.setNull(7, Types.VARCHAR);

            try (ResultSet rs = cs.executeQuery()) {
                if (rs.next()) {
                    return new UnidadMedida(
                            rs.getInt("IdUnidadMedida"),
                            rs.getString("Nombre"),
                            rs.getString("Simbolo"),
                            rs.getString("UnidadBase"),
                            rs.getBigDecimal("ValorEquivalente"),
                            rs.getBoolean("Activo")
                    );
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al obtener unidad de medida", e);
        }
        return null;
    }

    @Override
    public boolean guardar(UnidadMedida obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudUnidadMedida(?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "INSERTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setString(3, obj.getNombre());
            cs.setString(4, obj.getSimbolo());
            cs.setString(5, obj.getUnidadBase());
            cs.setBigDecimal(6, obj.getValorEquivalente());
            cs.setNull(7, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al guardar unidad de medida: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean actualizar(UnidadMedida obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudUnidadMedida(?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "ACTUALIZAR");
            cs.setInt(2, obj.getId());
            cs.setString(3, obj.getNombre());
            cs.setString(4, obj.getSimbolo());
            cs.setString(5, obj.getUnidadBase());
            cs.setBigDecimal(6, obj.getValorEquivalente());
            cs.setNull(7, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al actualizar unidad de medida: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean eliminar(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudUnidadMedida(?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "ELIMINAR");
            cs.setInt(2, id);
            cs.setNull(3, Types.VARCHAR);
            cs.setNull(4, Types.VARCHAR);
            cs.setNull(5, Types.VARCHAR);
            cs.setNull(6, Types.DECIMAL);
            cs.setNull(7, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al eliminar unidad de medida", e);
        }
    }
}
