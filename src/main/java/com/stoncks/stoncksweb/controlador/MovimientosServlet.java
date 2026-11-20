package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.dao.CrudDAO;
import com.stoncks.stoncksweb.dao.MovimientoInventarioDAO;
import com.stoncks.stoncksweb.dao.ProductoDAO;
import com.stoncks.stoncksweb.model.MovimientoInventario;
import com.stoncks.stoncksweb.model.Producto;
import com.stoncks.stoncksweb.model.Usuario;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.Part;

import java.io.File;
import java.io.IOException;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.LinkedList;
import java.util.UUID;

@WebServlet("/movimientos")
@MultipartConfig(
        fileSizeThreshold = 1024 * 1024,
        maxFileSize = 10 * 1024 * 1024,
        maxRequestSize = 20 * 1024 * 1024
)
public class MovimientosServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        HttpSession sesion = request.getSession(false);
        Usuario usuario = (Usuario) sesion.getAttribute("usuario");

        String buscar = request.getParameter("buscar");
        String tipo = request.getParameter("tipo");
        String bodega = request.getParameter("bodega");
        String fechaStr = request.getParameter("fecha");
        String vista = request.getParameter("vista");
        if (!"tabla".equals(vista)) {
            vista = "catalogo";
        }

        LocalDate fechaFiltro = null;
        if (fechaStr != null && !fechaStr.isBlank()) {
            try {
                fechaFiltro = LocalDate.parse(fechaStr);
            } catch (Exception ignored) {}
        }

        MovimientoInventarioDAO movDAO = new MovimientoInventarioDAO(usuario.getIdEmpresa());
        LinkedList<MovimientoInventario> movimientos = movDAO.listar(
                usuario.getIdEmpresa(), buscar, tipo, bodega, fechaFiltro, fechaFiltro
        );

        // Recorrido con foreach sobre LinkedList para calcular el Resumen Rápido
        int cntEntradas = 0, cntSalidas = 0, cntTransf = 0, cntAjustes = 0;
        for (MovimientoInventario m : movimientos) {
            if (!"APLICADO".equalsIgnoreCase(m.getEstado())) continue;
            switch (m.getTipoMovimiento()) {
                case "Entrada" -> cntEntradas++;
                case "Salida" -> cntSalidas++;
                case "Transferencia" -> cntTransf++;
                case "Ajuste" -> cntAjustes++;
            }
        }

        CrudDAO<Producto> productoDAO = new ProductoDAO(usuario.getIdEmpresa());

        request.setAttribute("movimientos", movimientos);
        request.setAttribute("productos", productoDAO.listar(null));
        request.setAttribute("cntEntradas", cntEntradas);
        request.setAttribute("cntSalidas", cntSalidas);
        request.setAttribute("cntTransf", cntTransf);
        request.setAttribute("cntAjustes", cntAjustes);
        request.setAttribute("buscar", buscar == null ? "" : buscar);
        request.setAttribute("tipo", tipo == null ? "" : tipo);
        request.setAttribute("bodega", bodega == null ? "" : bodega);
        request.setAttribute("fecha", fechaStr == null ? "" : fechaStr);
        request.setAttribute("vista", vista);

        request.getRequestDispatcher("/WEB-INF/vistas/movimientos.jsp").forward(request, response);
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {
        request.setCharacterEncoding("UTF-8");

        HttpSession sesion = request.getSession(false);
        Usuario usuario = (Usuario) sesion.getAttribute("usuario");
        String accion = request.getParameter("accion");
        String vista = request.getParameter("vista");
        String sufijoVista = "tabla".equals(vista) ? "?vista=tabla" : "";

        MovimientoInventarioDAO movDAO = new MovimientoInventarioDAO(usuario.getIdEmpresa());

        try {
            if ("anular".equals(accion)) {
                int idMovimiento = Integer.parseInt(request.getParameter("idMovimiento"));
                movDAO.anularContraAsiento(idMovimiento, usuario.getId());
                sesion.setAttribute("flashSuccess", "Movimiento anulado mediante contra-asiento.");
            } else if ("masiva".equals(accion)) {
                // Carga masiva con LinkedList (add, remove, get, for)
                String[] idsProd = request.getParameterValues("masivaProducto");
                String[] tipos = request.getParameterValues("masivaTipo");
                String[] cantidades = request.getParameterValues("masivaCantidad");
                String bodega = request.getParameter("masivaBodega");
                String motivo = request.getParameter("masivaMotivo");

                LinkedList<MovimientoInventario> cola = new LinkedList<>();
                if (idsProd != null) {
                    for (int i = 0; i < idsProd.length; i++) {
                        if (idsProd[i] == null || idsProd[i].isBlank()) continue;
                        int idProd = Integer.parseInt(idsProd[i]);
                        int cant = Integer.parseInt(cantidades[i]);
                        String t = tipos[i];
                        String ref = "MOV-" + System.currentTimeMillis() + "-" + i;
                        MovimientoInventario mov = new MovimientoInventario(
                                0, usuario.getIdEmpresa(), ref, t, idProd,
                                "Salida".equals(t) ? bodega : null,
                                "Entrada".equals(t) ? bodega : null,
                                cant, null, motivo, null, usuario.getId()
                        );
                        cola.add(mov);
                    }
                }
                int ok = movDAO.procesarCargaMasiva(cola);
                sesion.setAttribute("flashSuccess", "Carga masiva completada: " + ok + " movimiento(s) aplicado(s).");
            } else {
                String tipo = request.getParameter("tipoMovimiento");
                int idProducto = Integer.parseInt(request.getParameter("idProducto"));
                String bodegaOrigen = request.getParameter("bodegaOrigen");
                String bodegaDestino = request.getParameter("bodegaDestino");
                int cantidad = Integer.parseInt(request.getParameter("cantidad"));
                String lote = request.getParameter("loteVencimiento");
                String motivo = request.getParameter("motivo");
                String referencia = "MOV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
                String rutaEvidencia = guardarEvidenciaSiExiste(request.getPart("evidencia"));

                MovimientoInventario mov = new MovimientoInventario(
                        0, usuario.getIdEmpresa(), referencia, tipo, idProducto,
                        bodegaOrigen, bodegaDestino, cantidad, lote, motivo,
                        rutaEvidencia, usuario.getId()
                );

                if (!mov.validar()) {
                    sesion.setAttribute("flashError", "Datos del movimiento inválidos.");
                } else {
                    movDAO.guardar(mov);
                    sesion.setAttribute("flashSuccess", "Movimiento " + referencia + " registrado correctamente.");
                }
            }
        } catch (Exception e) {
            sesion.setAttribute("flashError", "Error en movimiento: " + e.getMessage());
        }

        response.sendRedirect(request.getContextPath() + "/movimientos" + sufijoVista);
    }

    private String guardarEvidenciaSiExiste(Part part) throws IOException {
        if (part == null || part.getSize() == 0) {
            return null;
        }
        String nombreOriginal = Paths.get(part.getSubmittedFileName()).getFileName().toString();
        if (nombreOriginal.isBlank()) {
            return null;
        }
        String ext = "";
        int idx = nombreOriginal.lastIndexOf('.');
        if (idx >= 0) {
            ext = nombreOriginal.substring(idx).toLowerCase();
        }
        String nombreUnico = "evid_" + UUID.randomUUID() + ext;
        String rutaUploads = getServletContext().getRealPath("/uploads");
        if (rutaUploads == null) {
            return null;
        }
        File dir = new File(rutaUploads);
        if (!dir.exists()) {
            dir.mkdirs();
        }
        part.write(rutaUploads + File.separator + nombreUnico);
        return "uploads/" + nombreUnico;
    }
}
