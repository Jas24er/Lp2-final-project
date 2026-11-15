package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;
import com.stoncks.stoncksweb.model.Producto;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

public class ProductoDAO implements CrudDAO<Producto> {

    private int idEmpresaDefault = 1;

    public ProductoDAO() {}

    public ProductoDAO(int idEmpresaDefault) {
        this.idEmpresaDefault = idEmpresaDefault;
    }

    @Override
    public List<Producto> listar(String buscar) {
        return listar(this.idEmpresaDefault, buscar);
    }

    /**
     * Sobrecarga del método listar (polimorfismo en tiempo de compilación)
     * para filtrar por empresa específica.
     */
    public List<Producto> listar(int idEmpresa, String buscar) {
        List<Producto> lista = new ArrayList<>();
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudProducto(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "LISTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setInt(3, idEmpresa);
            cs.setNull(4, Types.VARCHAR);
            cs.setNull(5, Types.VARCHAR);
            cs.setNull(6, Types.VARCHAR);
            cs.setNull(7, Types.INTEGER);
            cs.setNull(8, Types.DECIMAL);
            cs.setNull(9, Types.INTEGER);
            cs.setNull(10, Types.INTEGER);
            cs.setNull(11, Types.VARCHAR);
            if (buscar == null || buscar.isBlank()) {
                cs.setNull(12, Types.VARCHAR);
            } else {
                cs.setString(12, buscar.trim());
            }

            try (ResultSet rs = cs.executeQuery()) {
                while (rs.next()) {
                    lista.add(mapearProducto(rs));
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al listar productos", e);
        }
        return lista;
    }

    @Override
    public Producto obtenerPorId(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudProducto(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "OBTENER");
            cs.setInt(2, id);
            for (int i = 3; i <= 12; i++) cs.setNull(i, Types.VARCHAR);

            try (ResultSet rs = cs.executeQuery()) {
                if (rs.next()) {
                    return mapearProducto(rs);
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al obtener producto", e);
        }
        return null;
    }

    @Override
    public boolean guardar(Producto obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudProducto(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "INSERTAR");
            cs.setNull(2, Types.INTEGER);
            cs.setInt(3, obj.getIdEmpresa());
            cs.setString(4, obj.getCodigoSKU());
            cs.setString(5, obj.getNombre());
            cs.setString(6, obj.getDescripcion());
            cs.setInt(7, obj.getIdCategoria());
            cs.setBigDecimal(8, obj.getPrecio());
            cs.setInt(9, obj.getStockInicial());
            cs.setInt(10, obj.getStockMinimo());
            if (obj.getRutaImagen() == null || obj.getRutaImagen().isBlank()) {
                cs.setNull(11, Types.VARCHAR);
            } else {
                cs.setString(11, obj.getRutaImagen());
            }
            cs.setNull(12, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al guardar producto: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean actualizar(Producto obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudProducto(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setString(1, "ACTUALIZAR");
            cs.setInt(2, obj.getId());
            cs.setInt(3, obj.getIdEmpresa());
            cs.setString(4, obj.getCodigoSKU());
            cs.setString(5, obj.getNombre());
            cs.setString(6, obj.getDescripcion());
            cs.setInt(7, obj.getIdCategoria());
            cs.setBigDecimal(8, obj.getPrecio());
            cs.setNull(9, Types.INTEGER);
            cs.setInt(10, obj.getStockMinimo());
            if (obj.getRutaImagen() == null || obj.getRutaImagen().isBlank()) {
                cs.setNull(11, Types.VARCHAR);
            } else {
                cs.setString(11, obj.getRutaImagen());
            }
            cs.setNull(12, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al actualizar producto: " + e.getMessage(), e);
        }
    }

    @Override
    public boolean eliminar(int id) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_crudProducto(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {
            cs.setString(1, "ELIMINAR");
            cs.setInt(2, id);
            for (int i = 3; i <= 12; i++) cs.setNull(i, Types.VARCHAR);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException("Error al eliminar producto", e);
        }
    }

    private Producto mapearProducto(ResultSet rs) throws SQLException {
        Producto p = new Producto(
                rs.getInt("IdProducto"),
                rs.getInt("IdEmpresa"),
                rs.getString("CodigoSKU"),
                rs.getString("Nombre"),
                rs.getString("Descripcion"),
                rs.getInt("IdCategoria"),
                rs.getBigDecimal("Precio"),
                rs.getInt("StockInicial"),
                rs.getInt("StockDisponible"),
                rs.getInt("StockMinimo"),
                rs.getString("RutaImagen"),
                rs.getBoolean("Activo")
        );
        p.setNombreCategoria(rs.getString("NombreCategoria"));
        return p;
    }
}
