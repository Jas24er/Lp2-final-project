package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.dao.CrudDAO;
import com.stoncks.stoncksweb.dao.UnidadMedidaDAO;
import com.stoncks.stoncksweb.model.UnidadMedida;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.math.BigDecimal;

@WebServlet("/unidades")
public class UnidadesServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        HttpSession sesion = request.getSession(false);
        String accion = request.getParameter("accion");
        CrudDAO<UnidadMedida> dao = new UnidadMedidaDAO();

        try {
            if ("eliminar".equals(accion)) {
                int id = Integer.parseInt(request.getParameter("idUnidadMedida"));
                dao.eliminar(id);
                sesion.setAttribute("flashSuccess", "Unidad de medida eliminada.");
            } else {
                String nombre = request.getParameter("nombre");
                String simbolo = request.getParameter("simbolo");
                String unidadBase = request.getParameter("unidadBase");
                BigDecimal valor = new BigDecimal(request.getParameter("valorEquivalente"));

                if ("crear".equals(accion)) {
                    dao.guardar(new UnidadMedida(0, nombre, simbolo, unidadBase, valor, true));
                    sesion.setAttribute("flashSuccess", "Unidad de medida creada correctamente.");
                } else if ("actualizar".equals(accion)) {
                    int id = Integer.parseInt(request.getParameter("idUnidadMedida"));
                    dao.actualizar(new UnidadMedida(id, nombre, simbolo, unidadBase, valor, true));
                    sesion.setAttribute("flashSuccess", "Unidad de medida actualizada correctamente.");
                }
            }
        } catch (Exception e) {
            sesion.setAttribute("flashError", "Error en unidades de medida: " + e.getMessage());
        }

        response.sendRedirect(request.getContextPath() + "/productos?modal=unidades");
    }
}
