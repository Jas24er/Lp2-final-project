package com.stoncks.stoncksweb.controlador;

import com.google.gson.Gson;
import com.stoncks.stoncksweb.config.AliasUtil;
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
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@WebServlet("/registro")
public class RegistroServlet extends HttpServlet {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Gson GSON = new Gson();
    private static final String VISTA_REGISTRO = "/WEB-INF/vistas/registro.jsp";

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        String verificarAlias = request.getParameter("verificarAlias");
        if (verificarAlias != null) {
            responderDisponibilidadAlias(verificarAlias, response);
            return;
        }

        request.getRequestDispatcher(VISTA_REGISTRO).forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");

        String nombre = request.getParameter("nombre");
        String nombreEmpresa = request.getParameter("nombreEmpresa");
        String alias = request.getParameter("alias");
        String aliasPrefijo = request.getParameter("aliasPrefijo");
        String empresaSlug = request.getParameter("empresaSlug");
        String correo = request.getParameter("correo");
        String clave = request.getParameter("clave");
        String confirmarClave = request.getParameter("confirmarClave");

        String sufijoEmpresa = !esVacio(empresaSlug)
                ? AliasUtil.sanitizarSegmento(empresaSlug, AliasUtil.MAX_SUFIJO_EMPRESA)
                : AliasUtil.slugificarEmpresa(nombreEmpresa);
        String prefijo = !esVacio(aliasPrefijo)
                ? AliasUtil.extraerPrefijo(aliasPrefijo)
                : AliasUtil.extraerPrefijo(alias);
        String aliasFinal = AliasUtil.componerAlias(prefijo, sufijoEmpresa);

        if (esVacio(nombre) || esVacio(nombreEmpresa) || prefijo.isEmpty()) {
            request.setAttribute("error", "Completa tu nombre, empresa y alias para continuar.");
            preservarFormulario(request, nombre, nombreEmpresa, prefijo, sufijoEmpresa, correo, 1);
            request.getRequestDispatcher(VISTA_REGISTRO).forward(request, response);
            return;
        }

        if (!AliasUtil.esAliasCompletoValido(aliasFinal)) {
            request.setAttribute("error",
                    "El usuario debe tener el formato alias.empresa (solo letras y números, mínimo 2 caracteres por parte).");
            preservarFormulario(request, nombre, nombreEmpresa, prefijo, sufijoEmpresa, correo, 1);
            request.getRequestDispatcher(VISTA_REGISTRO).forward(request, response);
            return;
        }

        if (esVacio(correo) || esVacio(clave) || esVacio(confirmarClave)) {
            request.setAttribute("error", "Completa tu correo electrónico y contraseña.");
            preservarFormulario(request, nombre, nombreEmpresa, prefijo, sufijoEmpresa, correo, 2);
            request.getRequestDispatcher(VISTA_REGISTRO).forward(request, response);
            return;
        }

        if (!clave.equals(confirmarClave)) {
            request.setAttribute("error", "Las contraseñas no coinciden.");
            preservarFormulario(request, nombre, nombreEmpresa, prefijo, sufijoEmpresa, correo, 2);
            request.getRequestDispatcher(VISTA_REGISTRO).forward(request, response);
            return;
        }

        if (clave.length() < 6) {
            request.setAttribute("error", "La contraseña debe tener al menos 6 caracteres.");
            preservarFormulario(request, nombre, nombreEmpresa, prefijo, sufijoEmpresa, correo, 2);
            request.getRequestDispatcher(VISTA_REGISTRO).forward(request, response);
            return;
        }

        String codigo = String.format("%06d", RANDOM.nextInt(1_000_000));

        try {
            AutenticacionDAO dao = new AutenticacionDAO();
            dao.registrarEmpresaYUsuario(nombre, aliasFinal, nombreEmpresa, correo, clave, codigo);

            HttpSession sesion = request.getSession(true);
            sesion.setAttribute("aliasPendiente", aliasFinal);
            sesion.setAttribute("correoPendiente", correo.trim());
            sesion.setAttribute("nombrePendiente", nombre.trim());
            sesion.setAttribute("ultimoEnvioMs", System.currentTimeMillis());

            if (ServicioCorreo.estaConfigurado()) {
                sesion.removeAttribute("codigoDemo");
                try {
                    ServicioCorreo.enviarCodigoVerificacion(correo.trim(), nombre.trim(), codigo);
                } catch (MessagingException e) {
                    getServletContext().log("Error al enviar código de verificación por SMTP", e);
                    sesion.setAttribute("errorEnvio",
                            "Tu cuenta fue creada, pero no pudimos enviar el correo de verificación. Intenta reenviar el código.");
                }
            } else {
                sesion.setAttribute("codigoDemo", codigo); // Útil para pruebas locales sin servidor SMTP
            }

            response.sendRedirect(request.getContextPath() + "/verificar");
        } catch (SQLException e) {
            String msg = e.getErrorCode() == 50001
                    ? e.getMessage()
                    : "No se pudo completar el registro. Verifica los datos.";
            int paso = (e.getErrorCode() == 50001
                    && msg != null
                    && msg.toLowerCase(Locale.ROOT).contains("alias"))
                    ? 1
                    : 2;
            request.setAttribute("error", msg);
            preservarFormulario(request, nombre, nombreEmpresa, prefijo, sufijoEmpresa, correo, paso);
            request.getRequestDispatcher(VISTA_REGISTRO).forward(request, response);
        }
    }

    private void responderDisponibilidadAlias(String verificarAlias, HttpServletResponse response)
            throws IOException {
        response.setContentType("application/json; charset=UTF-8");
        response.setHeader("Cache-Control", "no-store");

        String candidato = verificarAlias.trim().toLowerCase(Locale.ROOT);
        Map<String, Object> payload = new LinkedHashMap<>();

        if (!AliasUtil.esAliasCompletoValido(candidato)) {
            payload.put("valido", false);
            payload.put("disponible", false);
            payload.put("alias", "");
            response.getWriter().write(GSON.toJson(payload));
            return;
        }

        try {
            AutenticacionDAO dao = new AutenticacionDAO();
            boolean existe = dao.existeAlias(candidato);
            payload.put("valido", true);
            payload.put("disponible", !existe);
            payload.put("alias", candidato);
            response.getWriter().write(GSON.toJson(payload));
        } catch (SQLException e) {
            getServletContext().log("Error SQL Server al verificar disponibilidad de alias", e);
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            payload.put("valido", false);
            payload.put("disponible", false);
            payload.put("error", "No se pudo verificar disponibilidad.");
            response.getWriter().write(GSON.toJson(payload));
        }
    }

    private void preservarFormulario(HttpServletRequest request, String nombre, String nombreEmpresa,
                                     String prefijo, String sufijoEmpresa, String correo, int paso) {
        request.setAttribute("regNombre", nombre == null ? "" : nombre.trim());
        request.setAttribute("regEmpresa", nombreEmpresa == null ? "" : nombreEmpresa.trim());
        request.setAttribute("regAliasPrefijo", prefijo == null ? "" : prefijo);
        request.setAttribute("regEmpresaSlug", sufijoEmpresa == null ? "" : sufijoEmpresa);
        request.setAttribute("regCorreo", correo == null ? "" : correo.trim());
        request.setAttribute("regPaso", paso);
    }

    private boolean esVacio(String s) {
        return s == null || s.isBlank();
    }
}
