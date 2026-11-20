package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.config.ServicioCorreo;
import com.stoncks.stoncksweb.dao.AutenticacionDAO;
import jakarta.mail.MessagingException;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.security.SecureRandom;
import java.sql.SQLException;

@WebServlet("/verificar")
public class VerificarCodigoServlet extends HttpServlet {

    private static final SecureRandom RANDOM = new SecureRandom();

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        HttpSession sesion = request.getSession(false);
        if (sesion != null) {
            Object errorEnvio = sesion.getAttribute("errorEnvio");
            if (errorEnvio != null) {
                request.setAttribute("error", errorEnvio.toString());
                sesion.removeAttribute("errorEnvio");
            }
        }
        request.getRequestDispatcher("/WEB-INF/vistas/verificar.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");

        HttpSession sesion = request.getSession(false);
        String alias = request.getParameter("alias");
        if ((alias == null || alias.isBlank()) && sesion != null) {
            alias = (String) sesion.getAttribute("aliasPendiente");
        }

        if (alias == null || alias.isBlank()) {
            request.setAttribute("error", "No se encontró un usuario pendiente de verificación.");
            request.getRequestDispatcher("/WEB-INF/vistas/verificar.jsp").forward(request, response);
            return;
        }

        String accion = request.getParameter("accion");
        AutenticacionDAO dao = new AutenticacionDAO();

        if ("reenviar".equals(accion)) {
            String nuevoCodigo = String.format("%06d", RANDOM.nextInt(1_000_000));
            try {
                dao.reenviarCodigo(alias, nuevoCodigo);
                if (sesion != null) {
                    sesion.setAttribute("ultimoEnvioMs", System.currentTimeMillis());
                }

                if (ServicioCorreo.estaConfigurado()) {
                    if (sesion != null) {
                        sesion.removeAttribute("codigoDemo");
                    }
                    String correoDestino = sesion != null ? (String) sesion.getAttribute("correoPendiente") : null;
                    if (correoDestino == null || correoDestino.isBlank()) {
                        correoDestino = dao.obtenerCorreoPorAliasOCorreo(alias);
                    }
                    String nombreDestino = sesion != null ? (String) sesion.getAttribute("nombrePendiente") : null;

                    if (correoDestino != null && !correoDestino.isBlank()) {
                        try {
                            ServicioCorreo.enviarCodigoVerificacion(correoDestino, nombreDestino, nuevoCodigo);
                            request.setAttribute("exito", "Se ha enviado un nuevo código de verificación a tu correo.");
                        } catch (MessagingException e) {
                            getServletContext().log("Error al reenviar código de verificación por SMTP", e);
                            if (sesion != null) {
                                sesion.setAttribute("ultimoEnvioMs", 0L);
                            }
                            request.setAttribute("error", "Se generó el código, pero no se pudo enviar el correo.");
                        }
                    } else {
                        request.setAttribute("error", "No se encontró el correo asociado al usuario.");
                    }
                } else {
                    if (sesion != null) {
                        sesion.setAttribute("codigoDemo", nuevoCodigo);
                    }
                    request.setAttribute("exito", "Se ha generado un nuevo código de verificación.");
                }
            } catch (SQLException e) {
                request.setAttribute("error", e.getErrorCode() == 50002
                        ? e.getMessage()
                        : "No se pudo reenviar el código.");
            }
            request.getRequestDispatcher("/WEB-INF/vistas/verificar.jsp").forward(request, response);
            return;
        }

        String codigo = request.getParameter("codigo");
        if (codigo == null || codigo.isBlank()) {
            request.setAttribute("error", "Ingresa el código de verificación.");
            request.getRequestDispatcher("/WEB-INF/vistas/verificar.jsp").forward(request, response);
            return;
        }

        try {
            dao.confirmarCodigo(alias, codigo);
            if (sesion != null) {
                sesion.removeAttribute("aliasPendiente");
                sesion.removeAttribute("correoPendiente");
                sesion.removeAttribute("nombrePendiente");
                sesion.removeAttribute("codigoDemo");
                sesion.removeAttribute("ultimoEnvioMs");
            }
            response.sendRedirect(request.getContextPath() + "/login?verificado=1");
        } catch (SQLException e) {
            request.setAttribute("error", e.getErrorCode() == 50003
                    ? e.getMessage()
                    : "Error al verificar el código.");
            request.getRequestDispatcher("/WEB-INF/vistas/verificar.jsp").forward(request, response);
        }
    }
}
