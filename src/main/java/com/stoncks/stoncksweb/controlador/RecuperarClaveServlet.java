package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.config.ServicioCorreo;
import com.stoncks.stoncksweb.dao.AutenticacionDAO;
import com.stoncks.stoncksweb.dao.AutenticacionDAO.CuentaRecuperacion;
import com.stoncks.stoncksweb.dao.AutenticacionDAO.ResultadoRestablecimiento;
import com.stoncks.stoncksweb.model.Usuario;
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
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

@WebServlet("/recuperarClave")
public class RecuperarClaveServlet extends HttpServlet {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int MAX_INTENTOS_FALLIDOS = 5;
    private static final ConcurrentHashMap<Integer, AtomicInteger> INTENTOS_FALLIDOS = new ConcurrentHashMap<>();

    private static final String ATTR_IDENTIFICADOR = "recuperarIdentificador";
    private static final String ATTR_CORREO_MASK = "recuperarCorreoEnmascarado";
    private static final String ATTR_ULTIMO_ENVIO = "recuperarUltimoEnvioMs";
    private static final String ATTR_CODIGO_DEMO = "codigoDemoRecuperacion";
    private static final String ATTR_FLASH_EXITO = "recuperarFlashExito";
    private static final String ATTR_FLASH_ERROR = "recuperarFlashError";
    private static final String VISTA_RECUPERAR = "/WEB-INF/vistas/recuperarClave.jsp";

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        response.setHeader("Cache-Control", "no-store");

        HttpSession sesion = request.getSession(false);
        if (redirigirSiAutenticado(sesion, request, response)) {
            return;
        }

        if ("1".equals(request.getParameter("nuevo"))) {
            if (sesion != null) {
                limpiarSesionRecuperacion(sesion);
            }
            response.sendRedirect(request.getContextPath() + "/recuperarClave");
            return;
        }

        if (sesion != null) {
            Object flashExito = sesion.getAttribute(ATTR_FLASH_EXITO);
            if (flashExito != null) {
                request.setAttribute("exito", flashExito.toString());
                sesion.removeAttribute(ATTR_FLASH_EXITO);
            }
            Object flashError = sesion.getAttribute(ATTR_FLASH_ERROR);
            if (flashError != null) {
                request.setAttribute("error", flashError.toString());
                sesion.removeAttribute(ATTR_FLASH_ERROR);
            }
        }

        prepararVista(request, sesion);
        if (!"restablecer".equals(request.getAttribute("pasoRecuperacion"))) {
            String usuarioParam = request.getParameter("usuario");
            if (usuarioParam != null && !usuarioParam.isBlank()) {
                request.setAttribute("identificadorRecuperacion", usuarioParam.trim());
            }
        }

        request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");

        HttpSession sesionActual = request.getSession(false);
        if (redirigirSiAutenticado(sesionActual, request, response)) {
            return;
        }

        String accion = request.getParameter("accion");
        if ("cancelar".equals(accion)) {
            if (sesionActual != null) {
                limpiarSesionRecuperacion(sesionActual);
            }
            response.sendRedirect(request.getContextPath() + "/recuperarClave");
            return;
        }

        AutenticacionDAO dao = new AutenticacionDAO();

        if ("solicitar".equals(accion)) {
            manejarSolicitud(request, response, dao);
            return;
        }

        if ("reenviar".equals(accion)) {
            manejarReenvio(request, response, sesionActual, dao);
            return;
        }

        if ("restablecer".equals(accion)) {
            manejarRestablecimiento(request, response, sesionActual, dao);
            return;
        }

        response.sendRedirect(request.getContextPath() + "/recuperarClave");
    }

    private void manejarSolicitud(HttpServletRequest request, HttpServletResponse response, AutenticacionDAO dao)
            throws ServletException, IOException {
        String identificador = request.getParameter("identificador");
        if (identificador == null || identificador.isBlank()) {
            request.setAttribute("error", "Ingresa tu usuario o correo electrónico.");
            prepararVistaSolicitar(request, "");
            request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
            return;
        }

        String valor = identificador.trim();
        try {
            CuentaRecuperacion cuenta = dao.buscarCuentaParaRecuperacion(valor);
            if (cuenta == null) {
                request.setAttribute("error", "No encontramos una cuenta activa asociada a ese usuario o correo.");
                prepararVistaSolicitar(request, valor);
                request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                return;
            }

            if (!cuenta.activo()) {
                request.setAttribute("error",
                        "Esta cuenta aún no está verificada o se encuentra desactivada. Verifica tu registro o contacta a tu administrador.");
                prepararVistaSolicitar(request, valor);
                request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                return;
            }

            if (cuenta.correo() == null || cuenta.correo().isBlank()) {
                request.setAttribute("error",
                        "Esta cuenta no tiene un correo electrónico registrado. Contacta a tu administrador.");
                prepararVistaSolicitar(request, valor);
                request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                return;
            }

            String mask = enmascararCorreo(cuenta.correo());

            if (cuenta.tieneCodigoRecuperacion()
                    && cuenta.segundosDesdeCodigo() != null
                    && cuenta.segundosDesdeCodigo() < AutenticacionDAO.COOLDOWN_RECUPERACION_SEG) {
                HttpSession sesion = request.getSession(true);
                sesion.setAttribute(ATTR_IDENTIFICADOR, cuenta.alias());
                sesion.setAttribute(ATTR_CORREO_MASK, mask);
                sesion.setAttribute(ATTR_ULTIMO_ENVIO,
                        System.currentTimeMillis() - (Math.max(0, cuenta.segundosDesdeCodigo()) * 1000L));
                sesion.setAttribute(ATTR_FLASH_EXITO,
                        "Ya enviamos un código reciente a " + mask + ". Ingrésalo abajo o espera al contador para solicitar uno nuevo.");
                response.sendRedirect(request.getContextPath() + "/recuperarClave");
                return;
            }

            String codigo = String.format("%06d", RANDOM.nextInt(1_000_000));
            dao.guardarCodigoRecuperacion(cuenta.idUsuario(), codigo);
            INTENTOS_FALLIDOS.remove(cuenta.idUsuario());

            if (ServicioCorreo.estaConfigurado()) {
                try {
                    ServicioCorreo.enviarCodigoRecuperacion(cuenta.correo(), cuenta.nombre(), codigo);
                } catch (MessagingException e) {
                    getServletContext().log("Error al enviar código de recuperación por SMTP", e);
                    try {
                        dao.invalidarCodigoRecuperacion(cuenta.idUsuario());
                    } catch (SQLException ignored) {
                        // Evita bloquear la pantalla si falla la limpieza del código recién guardado
                    }
                    request.setAttribute("error",
                            "No pudimos enviar el correo de recuperación en este momento. Inténtalo de nuevo.");
                    prepararVistaSolicitar(request, valor);
                    request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                    return;
                }

                HttpSession sesion = request.getSession(true);
                sesion.removeAttribute(ATTR_CODIGO_DEMO);
                sesion.setAttribute(ATTR_IDENTIFICADOR, cuenta.alias());
                sesion.setAttribute(ATTR_CORREO_MASK, mask);
                sesion.setAttribute(ATTR_ULTIMO_ENVIO, System.currentTimeMillis());
                sesion.setAttribute(ATTR_FLASH_EXITO,
                        "Enviamos un código de 6 dígitos a " + mask + ". Tiene validez de 15 minutos.");
            } else {
                HttpSession sesion = request.getSession(true);
                sesion.setAttribute(ATTR_CODIGO_DEMO, codigo);
                sesion.setAttribute(ATTR_IDENTIFICADOR, cuenta.alias());
                sesion.setAttribute(ATTR_CORREO_MASK, mask);
                sesion.setAttribute(ATTR_ULTIMO_ENVIO, System.currentTimeMillis());
                sesion.setAttribute(ATTR_FLASH_EXITO,
                        "Se generó tu código de recuperación (validez de 15 minutos).");
            }

            response.sendRedirect(request.getContextPath() + "/recuperarClave");
        } catch (SQLException e) {
            getServletContext().log("Error SQL Server al solicitar recuperación de contraseña", e);
            request.setAttribute("error", "No se pudo procesar la solicitud de recuperación. Inténtalo más tarde.");
            prepararVistaSolicitar(request, valor);
            request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
        }
    }

    private void manejarReenvio(HttpServletRequest request, HttpServletResponse response,
                                HttpSession sesionActual, AutenticacionDAO dao)
            throws IOException {
        String identificador = obtenerIdentificador(sesionActual, request);
        if (identificador == null || identificador.isBlank()) {
            response.sendRedirect(request.getContextPath() + "/recuperarClave");
            return;
        }

        try {
            CuentaRecuperacion cuenta = dao.buscarCuentaParaRecuperacion(identificador);
            if (cuenta == null || !cuenta.activo() || cuenta.correo() == null || cuenta.correo().isBlank()) {
                if (sesionActual != null) {
                    limpiarSesionRecuperacion(sesionActual);
                }
                HttpSession s = request.getSession(true);
                s.setAttribute(ATTR_FLASH_ERROR,
                        "No se encontró una cuenta activa con correo registrado para reenviar el código.");
                response.sendRedirect(request.getContextPath() + "/recuperarClave");
                return;
            }

            String mask = enmascararCorreo(cuenta.correo());
            HttpSession s = request.getSession(true);
            s.setAttribute(ATTR_IDENTIFICADOR, cuenta.alias());
            s.setAttribute(ATTR_CORREO_MASK, mask);

            if (cuenta.tieneCodigoRecuperacion()
                    && cuenta.segundosDesdeCodigo() != null
                    && cuenta.segundosDesdeCodigo() < AutenticacionDAO.COOLDOWN_RECUPERACION_SEG) {
                int restantes = AutenticacionDAO.COOLDOWN_RECUPERACION_SEG - cuenta.segundosDesdeCodigo();
                s.setAttribute(ATTR_ULTIMO_ENVIO,
                        System.currentTimeMillis() - (Math.max(0, cuenta.segundosDesdeCodigo()) * 1000L));
                s.setAttribute(ATTR_FLASH_ERROR,
                        "Debes esperar " + restantes + " segundos antes de reenviar el código.");
                response.sendRedirect(request.getContextPath() + "/recuperarClave");
                return;
            }

            String nuevoCodigo = String.format("%06d", RANDOM.nextInt(1_000_000));
            dao.guardarCodigoRecuperacion(cuenta.idUsuario(), nuevoCodigo);
            INTENTOS_FALLIDOS.remove(cuenta.idUsuario());

            if (ServicioCorreo.estaConfigurado()) {
                s.removeAttribute(ATTR_CODIGO_DEMO);
                try {
                    ServicioCorreo.enviarCodigoRecuperacion(cuenta.correo(), cuenta.nombre(), nuevoCodigo);
                    s.setAttribute(ATTR_ULTIMO_ENVIO, System.currentTimeMillis());
                    s.setAttribute(ATTR_FLASH_EXITO, "Se envió un nuevo código de recuperación a " + mask + ".");
                } catch (MessagingException e) {
                    getServletContext().log("Error al reenviar código de recuperación por SMTP", e);
                    try {
                        dao.invalidarCodigoRecuperacion(cuenta.idUsuario());
                    } catch (SQLException ignored) {
                        // Permite reintentar el envío si falló SMTP
                    }
                    s.setAttribute(ATTR_ULTIMO_ENVIO, 0L);
                    s.setAttribute(ATTR_FLASH_ERROR, "No se pudo reenviar el correo. Inténtalo de nuevo.");
                }
            } else {
                s.setAttribute(ATTR_CODIGO_DEMO, nuevoCodigo);
                s.setAttribute(ATTR_ULTIMO_ENVIO, System.currentTimeMillis());
                s.setAttribute(ATTR_FLASH_EXITO, "Se generó un nuevo código de recuperación.");
            }
        } catch (SQLException e) {
            getServletContext().log("Error SQL Server al reenviar código de recuperación", e);
            HttpSession s = request.getSession(true);
            s.setAttribute(ATTR_FLASH_ERROR, "No se pudo reenviar el código en este momento.");
        }

        response.sendRedirect(request.getContextPath() + "/recuperarClave");
    }

    private void manejarRestablecimiento(HttpServletRequest request, HttpServletResponse response,
                                           HttpSession sesionActual, AutenticacionDAO dao)
            throws ServletException, IOException {
        String identificador = obtenerIdentificador(sesionActual, request);
        if (identificador == null || identificador.isBlank()) {
            request.setAttribute("error", "Tu sesión de recuperación expiró. Solicita un nuevo código.");
            prepararVistaSolicitar(request, "");
            request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
            return;
        }

        String codigo = request.getParameter("codigo");
        String nuevaClave = request.getParameter("nuevaClave");
        String confirmarClave = request.getParameter("confirmarClave");
        String codigoLimpio = codigo == null ? "" : codigo.trim();

        if (!codigoLimpio.matches("\\d{6}")) {
            request.setAttribute("error", "Ingresa el código de 6 dígitos completo.");
            prepararVistaEtapa2(request, sesionActual, identificador);
            request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
            return;
        }

        if (nuevaClave == null || nuevaClave.length() < 6) {
            request.setAttribute("error", "La nueva contraseña debe tener al menos 6 caracteres.");
            prepararVistaEtapa2(request, sesionActual, identificador);
            request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
            return;
        }

        if (!nuevaClave.equals(confirmarClave)) {
            request.setAttribute("error", "Las contraseñas no coinciden.");
            prepararVistaEtapa2(request, sesionActual, identificador);
            request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
            return;
        }

        try {
            ResultadoRestablecimiento res = dao.restablecerClaveConCodigo(identificador, codigoLimpio, nuevaClave);

            switch (res.estado()) {
                case EXITO -> {
                    INTENTOS_FALLIDOS.remove(res.idUsuario());
                    if (sesionActual != null) {
                        limpiarSesionRecuperacion(sesionActual);
                    }
                    if (ServicioCorreo.estaConfigurado() && res.correo() != null && !res.correo().isBlank()) {
                        ServicioCorreo.enviarConfirmacionCambioClaveAsync(
                                getServletContext(),
                                res.correo(),
                                res.nombre(),
                                construirUrlLogin(request)
                        );
                    }
                    response.sendRedirect(request.getContextPath() + "/login?claveActualizada=1");
                }
                case CODIGO_INCORRECTO -> {
                    int intentos = INTENTOS_FALLIDOS
                            .computeIfAbsent(res.idUsuario(), k -> new AtomicInteger())
                            .incrementAndGet();
                    if (intentos >= MAX_INTENTOS_FALLIDOS) {
                        dao.invalidarCodigoRecuperacion(res.idUsuario());
                        INTENTOS_FALLIDOS.remove(res.idUsuario());
                        if (sesionActual != null) {
                            sesionActual.setAttribute(ATTR_ULTIMO_ENVIO, 0L);
                            sesionActual.removeAttribute(ATTR_CODIGO_DEMO);
                        }
                        request.setAttribute("error",
                                "Demasiados intentos incorrectos. El código fue invalidado; solicita uno nuevo.");
                    } else {
                        int restantes = MAX_INTENTOS_FALLIDOS - intentos;
                        request.setAttribute("error",
                                "El código de recuperación es incorrecto. Te quedan " + restantes
                                        + (restantes == 1 ? " intento." : " intentos."));
                    }
                    prepararVistaEtapa2(request, sesionActual, identificador);
                    request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                }
                case CODIGO_EXPIRADO -> {
                    dao.invalidarCodigoRecuperacion(res.idUsuario());
                    INTENTOS_FALLIDOS.remove(res.idUsuario());
                    if (sesionActual != null) {
                        sesionActual.setAttribute(ATTR_ULTIMO_ENVIO, 0L);
                        sesionActual.removeAttribute(ATTR_CODIGO_DEMO);
                    }
                    request.setAttribute("error",
                            "El código de recuperación expiró (validez de 15 minutos). Pulsa «Reenviar código» para obtener uno nuevo.");
                    prepararVistaEtapa2(request, sesionActual, identificador);
                    request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                }
                case SIN_CODIGO -> {
                    if (sesionActual != null) {
                        sesionActual.setAttribute(ATTR_ULTIMO_ENVIO, 0L);
                        sesionActual.removeAttribute(ATTR_CODIGO_DEMO);
                    }
                    request.setAttribute("error",
                            "No hay un código de recuperación activo. Pulsa «Reenviar código» para generar uno nuevo.");
                    prepararVistaEtapa2(request, sesionActual, identificador);
                    request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                }
                case NO_ENCONTRADO -> {
                    if (sesionActual != null) {
                        limpiarSesionRecuperacion(sesionActual);
                    }
                    request.setAttribute("error", "No se encontró una cuenta activa para restablecer la contraseña.");
                    prepararVistaSolicitar(request, "");
                    request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
                }
            }
        } catch (SQLException e) {
            getServletContext().log("Error SQL Server al restablecer contraseña", e);
            request.setAttribute("error", "No se pudo actualizar la contraseña. Inténtalo de nuevo.");
            prepararVistaEtapa2(request, sesionActual, identificador);
            request.getRequestDispatcher(VISTA_RECUPERAR).forward(request, response);
        }
    }

    private boolean redirigirSiAutenticado(HttpSession sesion, HttpServletRequest request, HttpServletResponse response)
            throws IOException {
        if (sesion != null && sesion.getAttribute("usuario") instanceof Usuario usuario) {
            String destino = usuario.isResetearClave() ? "/cambiarClave" : "/inicio";
            response.sendRedirect(request.getContextPath() + destino);
            return true;
        }
        return false;
    }

    private String obtenerIdentificador(HttpSession sesion, HttpServletRequest request) {
        String identificador = sesion != null ? (String) sesion.getAttribute(ATTR_IDENTIFICADOR) : null;
        if (identificador == null || identificador.isBlank()) {
            identificador = request.getParameter("identificador");
        }
        return identificador == null ? null : identificador.trim();
    }

    private void limpiarSesionRecuperacion(HttpSession sesion) {
        sesion.removeAttribute(ATTR_IDENTIFICADOR);
        sesion.removeAttribute(ATTR_CORREO_MASK);
        sesion.removeAttribute(ATTR_ULTIMO_ENVIO);
        sesion.removeAttribute(ATTR_CODIGO_DEMO);
        sesion.removeAttribute(ATTR_FLASH_EXITO);
        sesion.removeAttribute(ATTR_FLASH_ERROR);
    }

    private void prepararVista(HttpServletRequest request, HttpSession sesion) {
        String identificador = sesion != null ? (String) sesion.getAttribute(ATTR_IDENTIFICADOR) : null;
        if (identificador != null && !identificador.isBlank()) {
            prepararVistaEtapa2(request, sesion, identificador);
        } else {
            prepararVistaSolicitar(request, "");
        }
    }

    private void prepararVistaSolicitar(HttpServletRequest request, String identificadorIngresado) {
        request.setAttribute("pasoRecuperacion", "solicitar");
        request.setAttribute("identificadorRecuperacion", identificadorIngresado == null ? "" : identificadorIngresado);
        request.setAttribute("correoEnmascarado", "");
    }

    private void prepararVistaEtapa2(HttpServletRequest request, HttpSession sesion, String identificador) {
        String mask = sesion != null ? (String) sesion.getAttribute(ATTR_CORREO_MASK) : "";
        request.setAttribute("pasoRecuperacion", "restablecer");
        request.setAttribute("identificadorRecuperacion", identificador == null ? "" : identificador);
        request.setAttribute("correoEnmascarado", mask == null ? "" : mask);
    }

    private String enmascararCorreo(String correo) {
        if (correo == null || correo.isBlank()) {
            return "";
        }
        String limpio = correo.trim();
        int arroba = limpio.indexOf('@');
        if (arroba <= 0) {
            return "***";
        }
        String local = limpio.substring(0, arroba);
        String dominio = limpio.substring(arroba + 1);
        int visibles = local.length() <= 2 ? 1 : 2;
        return local.substring(0, visibles) + "***@" + dominio;
    }

    private String construirUrlLogin(HttpServletRequest request) {
        String scheme = request.getHeader("X-Forwarded-Proto");
        if (scheme == null || scheme.isBlank()) {
            scheme = request.getScheme();
        }
        String host = request.getHeader("Host");
        if (host == null || host.isBlank()) {
            int port = request.getServerPort();
            boolean defaultPort = ("http".equals(scheme) && port == 80) || ("https".equals(scheme) && port == 443);
            host = request.getServerName() + (defaultPort ? "" : ":" + port);
        }
        return scheme + "://" + host + request.getContextPath() + "/login";
    }
}
