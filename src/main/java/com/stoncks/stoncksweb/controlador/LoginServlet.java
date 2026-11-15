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

@WebServlet("/login")
public class LoginServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setHeader("Cache-Control", "no-store");

        HttpSession sesion = request.getSession(false);
        if (sesion != null && sesion.getAttribute("usuario") instanceof Usuario usuario) {
            String destino = usuario.isResetearClave() ? "/cambiarClave" : "/inicio";
            response.sendRedirect(request.getContextPath() + destino);
            return;
        }

        request.getRequestDispatcher("/WEB-INF/vistas/login.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        String user = request.getParameter("nombreUsuario");
        String clave = request.getParameter("clave");

        if (user == null || user.isBlank() || clave == null || clave.isBlank()) {
            request.setAttribute("error", "Debes ingresar tu usuario (o correo) y contraseña.");
            request.getRequestDispatcher("/WEB-INF/vistas/login.jsp").forward(request, response);
            return;
        }

        try {
            AutenticacionDAO dao = new AutenticacionDAO();
            Usuario usuarioAutenticado = dao.autenticar(user.trim(), clave);

            if (usuarioAutenticado == null) {
                request.setAttribute("error", "Credenciales incorrectas o cuenta pendiente de verificación.");
                request.getRequestDispatcher("/WEB-INF/vistas/login.jsp").forward(request, response);
                return;
            }

            HttpSession sesionAnterior = request.getSession(false);
            if (sesionAnterior != null) {
                sesionAnterior.invalidate();
            }

            HttpSession sesion = request.getSession(true);
            sesion.setAttribute("usuario", usuarioAutenticado);

            if (usuarioAutenticado.isResetearClave()) {
                response.sendRedirect(request.getContextPath() + "/cambiarClave");
            } else {
                response.sendRedirect(request.getContextPath() + "/inicio");
            }
        } catch (SQLException e) {
            getServletContext().log("Error SQL Server en LoginServlet", e);
            request.setAttribute("error", "No se pudo verificar el acceso. Inténtalo más tarde.");
            request.getRequestDispatcher("/WEB-INF/vistas/login.jsp").forward(request, response);
        }
    }
}
