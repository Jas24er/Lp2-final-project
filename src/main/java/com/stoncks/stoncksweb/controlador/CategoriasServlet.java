package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.dao.CategoriaDAO;
import com.stoncks.stoncksweb.dao.CrudDAO;
import com.stoncks.stoncksweb.model.Categoria;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;

@WebServlet("/categorias")
public class CategoriasServlet extends HttpServlet {

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        HttpSession sesion = request.getSession(false);
        String accion = request.getParameter("accion");
        CrudDAO<Categoria> dao = new CategoriaDAO();

        try {
            if ("eliminar".equals(accion)) {
                int id = Integer.parseInt(request.getParameter("idCategoria"));
                dao.eliminar(id);
                sesion.setAttribute("flashSuccess", "Categoría eliminada.");
            } else {
                String nombre = request.getParameter("nombre");
                String descripcion = request.getParameter("descripcion");
                int idUnidadMedida = Integer.parseInt(request.getParameter("idUnidadMedida"));

                if ("crear".equals(accion)) {
                    dao.guardar(new Categoria(0, nombre, descripcion, idUnidadMedida, true));
                    sesion.setAttribute("flashSuccess", "Categoría creada correctamente.");
                } else if ("actualizar".equals(accion)) {
                    int id = Integer.parseInt(request.getParameter("idCategoria"));
                    dao.actualizar(new Categoria(id, nombre, descripcion, idUnidadMedida, true));
                    sesion.setAttribute("flashSuccess", "Categoría actualizada correctamente.");
                }
            }
        } catch (Exception e) {
            sesion.setAttribute("flashError", "Error en categorías: " + e.getMessage());
        }

        response.sendRedirect(request.getContextPath() + "/productos?modal=categorias");
    }
}
