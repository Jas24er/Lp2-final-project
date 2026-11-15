package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.dao.AutenticacionDAO;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.security.SecureRandom;
import java.sql.SQLException;

@WebServlet("/registro")
public class RegistroServlet extends HttpServlet {

    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.getRequestDispatcher("/WEB-INF/vistas/registro.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");

        String nombre = request.getParameter("nombre");
        String alias = request.getParameter("alias");
        String nombreEmpresa = request.getParameter("nombreEmpresa");
        String correo = request.getParameter("correo");
        String clave = request.getParameter("clave");
        String confirmarClave = request.getParameter("confirmarClave");

        if (esVacio(nombre) || esVacio(alias) || esVacio(nombreEmpresa)
                || esVacio(correo) || esVacio(clave) || esVacio(confirmarClave)) {
            request.setAttribute("error", "Todos los campos son obligatorios.");
            request.getRequestDispatcher("/WEB-INF/vistas/registro.jsp").forward(request, response);
            return;
        }

        if (!clave.equals(confirmarClave)) {
            request.setAttribute("error", "Las contraseñas no coinciden.");
            request.getRequestDispatcher("/WEB-INF/vistas/registro.jsp").forward(request, response);
            return;
        }

        if (clave.length() < 6) {
            request.setAttribute("error", "La contraseña debe tener al menos 6 caracteres.");
            request.getRequestDispatcher("/WEB-INF/vistas/registro.jsp").forward(request, response);
            return;
        }

        String codigo = String.format("%06d", RANDOM.nextInt(1_000_000));

        try {
            AutenticacionDAO dao = new AutenticacionDAO();
            dao.registrarEmpresaYUsuario(nombre, alias, nombreEmpresa, correo, clave, codigo);

            HttpSession sesion = request.getSession(true);
            sesion.setAttribute("aliasPendiente", alias.trim());
            sesion.setAttribute("codigoDemo", codigo); // Útil para pruebas locales sin servidor SMTP
            sesion.setAttribute("ultimoEnvioMs", System.currentTimeMillis());

            response.sendRedirect(request.getContextPath() + "/verificar");
        } catch (SQLException e) {
            String msg = e.getErrorCode() == 50001
                    ? e.getMessage()
                    : "No se pudo completar el registro. Verifica los datos.";
            request.setAttribute("error", msg);
            request.getRequestDispatcher("/WEB-INF/vistas/registro.jsp").forward(request, response);
        }
    }

    private boolean esVacio(String s) {
        return s == null || s.isBlank();
    }
}
