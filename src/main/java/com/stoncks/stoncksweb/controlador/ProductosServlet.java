package com.stoncks.stoncksweb.controlador;

import com.stoncks.stoncksweb.dao.CategoriaDAO;
import com.stoncks.stoncksweb.dao.CrudDAO;
import com.stoncks.stoncksweb.dao.ProductoDAO;
import com.stoncks.stoncksweb.dao.UnidadMedidaDAO;
import com.stoncks.stoncksweb.model.Categoria;
import com.stoncks.stoncksweb.model.Producto;
import com.stoncks.stoncksweb.model.UnidadMedida;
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
import java.math.BigDecimal;
import java.nio.file.Paths;
import java.util.UUID;

@WebServlet("/productos")
@MultipartConfig(
        fileSizeThreshold = 1024 * 1024,
        maxFileSize = 5 * 1024 * 1024,
        maxRequestSize = 10 * 1024 * 1024
)
public class ProductosServlet extends HttpServlet {

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        HttpSession sesion = request.getSession(false);
        Usuario usuario = (Usuario) sesion.getAttribute("usuario");

        String buscar = request.getParameter("buscar");
        String vista = request.getParameter("vista");
        if (!"tabla".equals(vista)) {
            vista = "catalogo";
        }

        CrudDAO<Producto> productoDAO = new ProductoDAO(usuario.getIdEmpresa());
        CrudDAO<Categoria> categoriaDAO = new CategoriaDAO();
        CrudDAO<UnidadMedida> unidadDAO = new UnidadMedidaDAO();

        request.setAttribute("productos", productoDAO.listar(buscar));
        request.setAttribute("categorias", categoriaDAO.listar(null));
        request.setAttribute("unidades", unidadDAO.listar(null));
        request.setAttribute("buscar", buscar == null ? "" : buscar);
        request.setAttribute("vista", vista);

        request.getRequestDispatcher("/WEB-INF/vistas/productos.jsp").forward(request, response);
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

        CrudDAO<Producto> productoDAO = new ProductoDAO(usuario.getIdEmpresa());

        try {
            if ("eliminar".equals(accion)) {
                int idProducto = Integer.parseInt(request.getParameter("idProducto"));
                productoDAO.eliminar(idProducto);
                sesion.setAttribute("flashSuccess", "Producto eliminado correctamente.");
            } else {
                String codigoSKU = request.getParameter("codigoSKU");
                String nombre = request.getParameter("nombre");
                String descripcion = request.getParameter("descripcion");
                int idCategoria = Integer.parseInt(request.getParameter("idCategoria"));
                BigDecimal precio = new BigDecimal(request.getParameter("precio"));
                int stockMinimo = Integer.parseInt(request.getParameter("stockMinimo"));
                int stockInicial = "crear".equals(accion)
                        ? Integer.parseInt(request.getParameter("stockInicial"))
                        : 0;

                String rutaImagen = guardarImagenSiExiste(request.getPart("imagen"));

                if ("crear".equals(accion)) {
                    Producto p = new Producto(0, usuario.getIdEmpresa(), codigoSKU, nombre, descripcion,
                            idCategoria, precio, stockInicial, stockInicial, stockMinimo, rutaImagen, true);
                    if (!p.validar()) {
                        sesion.setAttribute("flashError", "Datos de producto inválidos.");
                    } else {
                        productoDAO.guardar(p);
                        sesion.setAttribute("flashSuccess", "Producto registrado correctamente.");
                    }
                } else if ("actualizar".equals(accion)) {
                    int idProducto = Integer.parseInt(request.getParameter("idProducto"));
                    Producto p = new Producto(idProducto, usuario.getIdEmpresa(), codigoSKU, nombre, descripcion,
                            idCategoria, precio, 0, 0, stockMinimo, rutaImagen, true);
                    if (!p.validar()) {
                        sesion.setAttribute("flashError", "Datos de actualización inválidos.");
                    } else {
                        productoDAO.actualizar(p);
                        sesion.setAttribute("flashSuccess", "Producto actualizado correctamente.");
                    }
                }
            }
        } catch (Exception e) {
            sesion.setAttribute("flashError", "Error al procesar producto: " + e.getMessage());
        }

        response.sendRedirect(request.getContextPath() + "/productos" + sufijoVista);
    }

    private String guardarImagenSiExiste(Part part) throws IOException {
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
        String nombreUnico = "prod_" + UUID.randomUUID() + ext;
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
