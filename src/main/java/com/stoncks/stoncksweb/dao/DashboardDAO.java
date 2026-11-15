package com.stoncks.stoncksweb.dao;

import com.stoncks.stoncksweb.config.ConexionDB;

import java.sql.CallableStatement;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * DAO para el tablero HOME: lee los 4 ResultSets retornados por sp_dashboardHome.
 */
public class DashboardDAO {

    public Map<String, Object> obtenerMetricasHome(int idEmpresa, Integer idCategoriaFiltro, String periodo)
            throws SQLException {

        Map<String, Object> resultado = new LinkedHashMap<>();
        List<Map<String, Object>> graficaPastel = new ArrayList<>();
        List<Map<String, Object>> tendencia = new ArrayList<>();
        List<Map<String, Object>> empleados = new ArrayList<>();
        Map<String, Integer> resumenStock = new LinkedHashMap<>();

        try (Connection cn = ConexionDB.getConexion();
             CallableStatement cs = cn.prepareCall("{call dbo.sp_dashboardHome(?, ?, ?)}")) {

            cs.setInt(1, idEmpresa);
            if (idCategoriaFiltro != null && idCategoriaFiltro > 0) {
                cs.setInt(2, idCategoriaFiltro);
            } else {
                cs.setNull(2, Types.INTEGER);
            }
            cs.setString(3, (periodo == null || periodo.isBlank()) ? "mes" : periodo);

            boolean hasResults = cs.execute();

            // ResultSet 1: Gráfica pastel (Categorías y porcentaje de stock)
            if (hasResults) {
                try (ResultSet rs1 = cs.getResultSet()) {
                    while (rs1.next()) {
                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("idCategoria", rs1.getInt("IdCategoria"));
                        item.put("categoria", rs1.getString("Categoria"));
                        item.put("stockCategoria", rs1.getInt("StockCategoria"));
                        item.put("porcentaje", rs1.getDouble("PorcentajeStock"));
                        graficaPastel.add(item);
                    }
                }
            }

            // ResultSet 2: Tendencia (Entradas y salidas)
            if (cs.getMoreResults()) {
                try (ResultSet rs2 = cs.getResultSet()) {
                    while (rs2.next()) {
                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("fecha", rs2.getString("Fecha"));
                        item.put("entradas", rs2.getInt("TotalEntradas"));
                        item.put("salidas", rs2.getInt("TotalSalidas"));
                        tendencia.add(item);
                    }
                }
            }

            // ResultSet 3: Lista de Empleados
            if (cs.getMoreResults()) {
                try (ResultSet rs3 = cs.getResultSet()) {
                    while (rs3.next()) {
                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("idUsuario", rs3.getInt("IdUsuario"));
                        item.put("nombre", rs3.getString("Nombre"));
                        item.put("rol", rs3.getString("Rol"));
                        item.put("actividad", rs3.getString("Actividad"));
                        empleados.add(item);
                    }
                }
            }

            // ResultSet 4: Stock total, alertas de stock bajo, agotados
            if (cs.getMoreResults()) {
                try (ResultSet rs4 = cs.getResultSet()) {
                    if (rs4.next()) {
                        resumenStock.put("stockTotal", rs4.getInt("StockTotalDisponible"));
                        resumenStock.put("stockBajo", rs4.getInt("AlertasStockBajo"));
                        resumenStock.put("agotados", rs4.getInt("ProductosAgotados"));
                    }
                }
            }
        }

        resultado.put("graficaPastel", graficaPastel);
        resultado.put("tendencia", tendencia);
        resultado.put("empleados", empleados);
        resultado.put("resumenStock", resumenStock);
        return resultado;
    }
}
