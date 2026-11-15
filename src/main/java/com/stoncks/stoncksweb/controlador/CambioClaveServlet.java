package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.dao.AutenticacionDAO;
import com.stoncks.stoncksweb.model.Usuario;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.sql.SQLException;

@WebServlet("/cambiarClave")
public class CambioClaveServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setHeader("Cache-Control", "no-store");

        HttpSession sesion = request.getSession(false);
        if (sesion == null || !(sesion.getAttribute("usuario") instanceof Usuario)) {
            response.sendRedirect(request.getContextPath() + "/login");
            return;
        }

        request.getRequestDispatcher("/WEB-INF/vistas/cambiarClave.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        HttpSession sesion = request.getSession(false);
        if (sesion == null || !(sesion.getAttribute("usuario") instanceof Usuario usuario)) {
            response.sendRedirect(request.getContextPath() + "/login");
            return;
        }

        String nuevaClave = request.getParameter("nuevaClave");
        String confirmarClave = request.getParameter("confirmarClave");

        if (nuevaClave == null || nuevaClave.length() < 6) {
            request.setAttribute("error", "La nueva contraseña debe tener al menos 6 caracteres.");
            request.getRequestDispatcher("/WEB-INF/vistas/cambiarClave.jsp").forward(request, response);
            return;
        }

        if (!nuevaClave.equals(confirmarClave)) {
            request.setAttribute("error", "Las contraseñas no coinciden.");
            request.getRequestDispatcher("/WEB-INF/vistas/cambiarClave.jsp").forward(request, response);
            return;
        }

        try {
            AutenticacionDAO dao = new AutenticacionDAO();
            dao.cambiarClaveTemporal(usuario.getId(), nuevaClave);
            usuario.setResetearClave(false);
            sesion.setAttribute("usuario", usuario);

            response.sendRedirect(request.getContextPath() + "/inicio");
        } catch (SQLException e) {
            getServletContext().log("Error al cambiar clave temporal", e);
            request.setAttribute("error", "No se pudo actualizar la contraseña. Inténtalo de nuevo.");
            request.getRequestDispatcher("/WEB-INF/vistas/cambiarClave.jsp").forward(request, response);
        }
    }
}
