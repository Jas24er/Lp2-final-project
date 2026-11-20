package com.stoncks.stoncksweb.controlador;

import com.google.gson.Gson;
import com.stoncks.stoncksweb.dao.CategoriaDAO;
import com.stoncks.stoncksweb.dao.CrudDAO;
import com.stoncks.stoncksweb.dao.DashboardDAO;
import com.stoncks.stoncksweb.model.Categoria;
import com.stoncks.stoncksweb.model.Usuario;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Collections;
import java.util.Map;

@WebServlet("/inicio")
public class InicioServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        HttpSession sesion = request.getSession(false);
        Usuario usuario = (Usuario) sesion.getAttribute("usuario");

        Integer idCategoriaFiltro = null;
        String catParam = request.getParameter("idCategoria");
        if (catParam != null && !catParam.isBlank()) {
            try {
                idCategoriaFiltro = Integer.parseInt(catParam);
            } catch (NumberFormatException ignored) {}
        }

        String periodo = request.getParameter("periodo");
        if (periodo == null || (!periodo.equals("dia") && !periodo.equals("semana") && !periodo.equals("mes"))) {
            periodo = "mes";
        }

        try {
            DashboardDAO dashboardDAO = new DashboardDAO();
            Map<String, Object> metricas = dashboardDAO.obtenerMetricasHome(
                    usuario.getIdEmpresa(), idCategoriaFiltro, periodo
            );

            // Uso polimórfico de CrudDAO<Categoria>
            CrudDAO<Categoria> categoriaDAO = new CategoriaDAO();
            Gson gson = new Gson();

            request.setAttribute("categorias", categoriaDAO.listar(null));
            request.setAttribute("idCategoriaFiltro", idCategoriaFiltro);
            request.setAttribute("periodo", periodo);
            boolean esAdmin = "Administrador".equalsIgnoreCase(usuario.getNombreRol());
            request.setAttribute("empleados", esAdmin ? metricas.get("empleados") : Collections.emptyList());
            request.setAttribute("resumenStock", metricas.get("resumenStock"));
            request.setAttribute("pastelJson", gson.toJson(metricas.get("graficaPastel")));
            request.setAttribute("tendenciaJson", gson.toJson(metricas.get("tendencia")));
        } catch (SQLException e) {
            getServletContext().log("Error al cargar Dashboard HOME", e);
            request.setAttribute("error", "No se pudieron cargar las métricas del tablero.");
        }

        request.getRequestDispatcher("/WEB-INF/vistas/home.jsp").forward(request, response);
    }
}
