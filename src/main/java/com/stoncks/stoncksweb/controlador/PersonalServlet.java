package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.dao.PersonalDAO;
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
                    dao.eliminar(id);
                    sesion.setAttribute("flashSuccess", "Empleado desactivado correctamente.");
                }
            } else {
                String nombre = request.getParameter("nombre");
                String alias = request.getParameter("alias");
                String correo = request.getParameter("correo");
                int idRol = Integer.parseInt(request.getParameter("idRol"));
                String actividad = request.getParameter("actividad");

                if ("crear".equals(accion)) {
                    String claveTemporal = request.getParameter("claveTemporal");
                    if (claveTemporal == null || claveTemporal.length() < 6) {
                        claveTemporal = "Temporal123*";
                    }
                    Usuario nuevo = new Usuario(0, usuarioActual.getIdEmpresa(), "", idRol, "",
                            nombre, alias, correo,
                            (actividad == null || actividad.isBlank()) ? "Alta de personal" : actividad,
                            true, true);
                    dao.guardarConClaveTemporal(nuevo, claveTemporal);
                    sesion.setAttribute("flashSuccess",
                            "Empleado agregado. Clave temporal asignada (deberá cambiarla al ingresar).");
                } else if ("actualizar".equals(accion)) {
                    int id = Integer.parseInt(request.getParameter("idUsuario"));
                    Usuario edit = new Usuario(id, usuarioActual.getIdEmpresa(), "", idRol, "",
                            nombre, alias, correo, actividad, false, true);
                    dao.actualizar(edit);
                    sesion.setAttribute("flashSuccess", "Datos del empleado actualizados.");
                }
            }
        } catch (Exception e) {
            sesion.setAttribute("flashError", "Error en personal: " + e.getMessage());
        }

        response.sendRedirect(request.getContextPath() + "/personal" + sufijoVista);
    }
}
