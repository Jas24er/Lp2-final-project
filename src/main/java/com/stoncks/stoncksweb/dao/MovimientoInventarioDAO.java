package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;
import com.stoncks.stoncksweb.model.MovimientoInventario;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDate;
import java.util.LinkedList;
import java.util.List;

/**
 * DAO para Movimientos de Inventario.
 * Utiliza LinkedList<MovimientoInventario> para historial y procesamiento en cola FIFO.
 */
public class MovimientoInventarioDAO implements CrudDAO<MovimientoInventario> {

    private int idEmpresaDefault = 1;

    public MovimientoInventarioDAO() {}

    public MovimientoInventarioDAO(int idEmpresaDefault) {
        this.idEmpresaDefault = idEmpresaDefault;
    }

    @Override
    public List<MovimientoInventario> listar(String buscar) {
        return listar(this.idEmpresaDefault, buscar, null, null, null, null);
    }

    /**
     * Sobrecarga con filtros completos y retorno explícito en LinkedList.
     */
    public LinkedList<MovimientoInventario> listar(int idEmpresa, String buscar, String tipo,
                                                   String bodega, LocalDate fechaInicio, LocalDate fechaFin) {
        LinkedList<MovimientoInventario> lista = new LinkedList<>();
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_listarMovimientos(?, ?, ?, ?, ?, ?)}")) {

            cs.setInt(1, idEmpresa);
            setNullableString(cs, 2, buscar);
            setNullableString(cs, 3, tipo);
            setNullableString(cs, 4, bodega);
            if (fechaInicio != null) cs.setDate(5, Date.valueOf(fechaInicio));
            else cs.setNull(5, Types.DATE);
            if (fechaFin != null) cs.setDate(6, Date.valueOf(fechaFin));
            else cs.setNull(6, Types.DATE);

            try (ResultSet rs = cs.executeQuery()) {
                while (rs.next()) {
                    MovimientoInventario m = new MovimientoInventario();
                    m.setId(rs.getInt("IdMovimiento"));
                    m.setIdEmpresa(rs.getInt("IdEmpresa"));
                    m.setReferencia(rs.getString("Referencia"));
                    Timestamp ts = rs.getTimestamp("FechaHora");
                    if (ts != null) m.setFechaHora(ts.toLocalDateTime());
                    m.setTipoMovimiento(rs.getString("TipoMovimiento"));
                    m.setIdProducto(rs.getInt("IdProducto"));
                    m.setCodigoSKU(rs.getString("CodigoSKU"));
                    m.setNombreProducto(rs.getString("NombreProducto"));
                    m.setBodegaOrigen(rs.getString("BodegaOrigen"));
                    m.setBodegaDestino(rs.getString("BodegaDestino"));
                    m.setCantidad(rs.getInt("Cantidad"));
                    m.setSaldoAnterior(rs.getInt("SaldoAnterior"));
                    m.setSaldoResultante(rs.getInt("SaldoResultante"));
                    m.setLoteVencimiento(rs.getString("LoteVencimiento"));
                    m.setMotivo(rs.getString("Motivo"));
                    m.setRutaEvidencia(rs.getString("RutaEvidencia"));
                    m.setIdUsuarioAutor(rs.getInt("IdUsuarioAutor"));
                    m.setNombreUsuarioAutor(rs.getString("NombreUsuarioAutor"));
                    m.setEstado(rs.getString("Estado"));
                    lista.add(m);
                }
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error al listar movimientos: " + e.getMessage(), e);
        }
        return lista;
    }

    @Override
    public MovimientoInventario obtenerPorId(int id) {
        LinkedList<MovimientoInventario> todos = listar(this.idEmpresaDefault, null, null, null, null, null);
        for (int i = 0; i < todos.size(); i++) {
            MovimientoInventario item = todos.get(i);
            if (item.getId() == id) {
                return item;
            }
        }
        return null;
    }

    @Override
    public boolean guardar(MovimientoInventario obj) {
        if (obj == null || !obj.validar()) return false;
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_registrarMovimiento(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)}")) {

            cs.setInt(1, obj.getIdEmpresa());
            cs.setString(2, obj.getReferencia());
            cs.setString(3, obj.getTipoMovimiento());
            cs.setInt(4, obj.getIdProducto());
            setNullableString(cs, 5, obj.getBodegaOrigen());
            setNullableString(cs, 6, obj.getBodegaDestino());
            cs.setInt(7, obj.getCantidad());
            setNullableString(cs, 8, obj.getLoteVencimiento());
            setNullableString(cs, 9, obj.getMotivo());
            setNullableString(cs, 10, obj.getRutaEvidencia());
            cs.setInt(11, obj.getIdUsuarioAutor());
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException(e.getMessage(), e);
        }
    }

    /**
     * Procesa una cola FIFO de carga masiva usando LinkedList (add, get, remove y recorrido).
     */
    public int procesarCargaMasiva(LinkedList<MovimientoInventario> cola) {
        int procesados = 0;
        while (!cola.isEmpty()) {
            MovimientoInventario siguiente = cola.get(0);
            if (guardar(siguiente)) {
                procesados++;
            }
            cola.remove(0);
        }
        return procesados;
    }

    public boolean anularContraAsiento(int idMovimiento, int idUsuarioAutor) {
        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_anularMovimientoContraAsiento(?, ?)}")) {
            cs.setInt(1, idMovimiento);
            cs.setInt(2, idUsuarioAutor);
            cs.execute();
            return true;
        } catch (SQLException e) {
            throw new RuntimeException(e.getMessage(), e);
        }
    }

    @Override
    public boolean actualizar(MovimientoInventario obj) {
        return false; // Los movimientos contables no se editan; se anulan por contra-asiento.
    }

    @Override
    public boolean eliminar(int id) {
        return false;
    }

    private void setNullableString(CallableStatement cs, int idx, String val) throws SQLException {
        if (val == null || val.isBlank()) {
            cs.setNull(idx, Types.VARCHAR);
        } else {
            cs.setString(idx, val.trim());
        }
    }
}
