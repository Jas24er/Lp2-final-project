package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.config.AliasUtil;
import com.stoncks.stoncksweb.config.ServicioCorreo;
import com.stoncks.stoncksweb.dao.PersonalDAO;
import com.stoncks.stoncksweb.model.Rol;
import com.stoncks.stoncksweb.model.Usuario;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;

@WebServlet("/personal")
public class PersonalServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        HttpSession sesion = request.getSession(false);
        Usuario usuario = (Usuario) sesion.getAttribute("usuario");

        if (!"Administrador".equalsIgnoreCase(usuario.getNombreRol())) {
            sesion.setAttribute("flashError", "Solo el Administrador puede acceder al módulo de Personal.");
            response.sendRedirect(request.getContextPath() + "/inicio");
            return;
        }

        String buscar = request.getParameter("buscar");
        String vista = request.getParameter("vista");
        if (!"tabla".equals(vista)) {
            vista = "catalogo";
        }

        PersonalDAO dao = new PersonalDAO(usuario.getIdEmpresa());
        request.setAttribute("personal", dao.listar(buscar));
        request.setAttribute("roles", dao.listarRoles());
        request.setAttribute("buscar", buscar == null ? "" : buscar);
        request.setAttribute("vista", vista);

        request.getRequestDispatcher("/WEB-INF/vistas/personal.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");

        HttpSession sesion = request.getSession(false);
        Usuario usuarioActual = (Usuario) sesion.getAttribute("usuario");
        String vista = request.getParameter("vista");
        String sufijoVista = "tabla".equals(vista) ? "?vista=tabla" : "";

        if (!"Administrador".equalsIgnoreCase(usuarioActual.getNombreRol())) {
            sesion.setAttribute("flashError", "Solo el Administrador puede gestionar el personal.");
            response.sendRedirect(request.getContextPath() + "/inicio");
            return;
        }

        String accion = request.getParameter("accion");
        PersonalDAO dao = new PersonalDAO(usuarioActual.getIdEmpresa());

        try {
            if ("eliminar".equals(accion)) {
                int id = Integer.parseInt(request.getParameter("idUsuario"));
                if (id == usuarioActual.getId()) {
                    sesion.setAttribute("flashError", "No puedes eliminar tu propia cuenta activa.");
                } else {
                    Usuario afectado = dao.obtenerPorId(id);
                    if (afectado == null || afectado.getIdEmpresa() != usuarioActual.getIdEmpresa()) {
                        sesion.setAttribute("flashError", "No se encontró el colaborador en tu empresa.");
                    } else {
                        dao.eliminar(id);
                        if (afectado.getCorreo() != null && !afectado.getCorreo().isBlank()) {
                            ServicioCorreo.enviarNotificacionCuentaAsync(
                                    getServletContext(),
                                    afectado.getCorreo(),
                                    afectado.getNombreCompleto(),
                                    usuarioActual.getNombreEmpresa(),
                                    "Cuenta desactivada",
                                    "Acceso desactivado en " + usuarioActual.getNombreEmpresa(),
                                    "Tu cuenta ha sido desactivada por un administrador y ya no tiene acceso a esta empresa.",
                                    null
                            );
                        }
                        sesion.setAttribute("flashSuccess", "Empleado desactivado correctamente.");
                    }
                }
            } else {
                String nombre = request.getParameter("nombre");
                String alias = request.getParameter("alias");
                String correo = request.getParameter("correo");
                int idRol = Integer.parseInt(request.getParameter("idRol"));
                String actividad = request.getParameter("actividad");
                String sufijoEmpresa = AliasUtil.resolverSufijoEmpresa(
                        usuarioActual.getAlias(),
                        usuarioActual.getNombreEmpresa()
                );

                if ("crear".equals(accion)) {
                    String aliasFinal = AliasUtil.componerAlias(alias, sufijoEmpresa);
                    if (!AliasUtil.esAliasCompletoValido(aliasFinal)) {
                        sesion.setAttribute("flashError",
                                "El alias debe tener al menos 2 letras o números (quedará como alias." + sufijoEmpresa + ").");
                        response.sendRedirect(request.getContextPath() + "/personal" + sufijoVista);
                        return;
                    }

                    String claveTemporal = request.getParameter("claveTemporal");
                    if (claveTemporal == null || claveTemporal.length() < 6) {
                        claveTemporal = "Temporal123*";
                    }
                    Usuario nuevo = new Usuario(0, usuarioActual.getIdEmpresa(), "", idRol, "",
                            nombre, aliasFinal, correo,
                            (actividad == null || actividad.isBlank()) ? "Alta de personal" : actividad,
                            true, true);
                    boolean guardado = dao.guardarConClaveTemporal(nuevo, claveTemporal);
                    if (!guardado) {
                        sesion.setAttribute("flashError", "Verifica que el nombre, alias y correo electrónico sean válidos.");
                    } else {
                        String mensajeExito = "Empleado agregado. Clave temporal asignada (deberá cambiarla al ingresar).";
                        if (ServicioCorreo.estaConfigurado() && correo != null && !correo.isBlank()) {
                            String nombreRol = obtenerNombreRol(dao, idRol);
                            ServicioCorreo.enviarBienvenidaPersonalAsync(
                                    getServletContext(),
                                    correo, nombre, usuarioActual.getNombreEmpresa(),
                                    nombreRol, aliasFinal, claveTemporal, construirUrlLogin(request)
                            );
                            mensajeExito = "Empleado agregado y notificado por correo.";
                        }
                        sesion.setAttribute("flashSuccess", mensajeExito);
                    }
                } else if ("actualizar".equals(accion)) {
                    int id = Integer.parseInt(request.getParameter("idUsuario"));
                    Usuario anterior = dao.obtenerPorId(id);
                    if (anterior == null || anterior.getIdEmpresa() != usuarioActual.getIdEmpresa()) {
                        sesion.setAttribute("flashError", "No se encontró el colaborador en tu empresa.");
                        response.sendRedirect(request.getContextPath() + "/personal" + sufijoVista);
                        return;
                    }

                    String aliasFinal;
                    if (!anterior.getAlias().contains(".")
                            && alias != null && anterior.getAlias().equalsIgnoreCase(alias.trim())) {
                        aliasFinal = anterior.getAlias();
                    } else {
                        aliasFinal = AliasUtil.componerAlias(alias, sufijoEmpresa);
                        if (!AliasUtil.esAliasCompletoValido(aliasFinal)) {
                            sesion.setAttribute("flashError",
                                    "El alias debe tener al menos 2 letras o números (quedará como alias." + sufijoEmpresa + ").");
                            response.sendRedirect(request.getContextPath() + "/personal" + sufijoVista);
                            return;
                        }
                    }

                    Usuario edit = new Usuario(id, usuarioActual.getIdEmpresa(), "", idRol, "",
                            nombre, aliasFinal, correo, actividad, false, true);
                    boolean actualizado = dao.actualizar(edit);
                    if (!actualizado) {
                        sesion.setAttribute("flashError", "Verifica que los datos del empleado sean válidos.");
                    } else {
                        if (anterior.getIdRol() != idRol
                                && correo != null && !correo.isBlank()) {
                            String nuevoRol = obtenerNombreRol(dao, idRol);
                            ServicioCorreo.enviarNotificacionCuentaAsync(
                                    getServletContext(),
                                    correo,
                                    nombre,
                                    usuarioActual.getNombreEmpresa(),
                                    "Actualización de rol",
                                    "Tu rol fue actualizado",
                                    "Tu rol en " + usuarioActual.getNombreEmpresa() + " cambió a " + nuevoRol + ".",
                                    construirUrlLogin(request)
                            );
                        }
                        sesion.setAttribute("flashSuccess", "Datos del empleado actualizados.");
                    }
                }
            }
        } catch (Exception e) {
            sesion.setAttribute("flashError", "Error en personal: " + e.getMessage());
        }

        response.sendRedirect(request.getContextPath() + "/personal" + sufijoVista);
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

    private String obtenerNombreRol(PersonalDAO dao, int idRol) {
        return dao.listarRoles().stream()
                .filter(r -> r.getId() == idRol)
                .map(Rol::getNombre)
                .findFirst()
                .orElse("Empleado");
    }
}
