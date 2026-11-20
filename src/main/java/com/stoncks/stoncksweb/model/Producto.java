package com.stoncks.stoncksweb.model;

import java.math.BigDecimal;

public class Producto extends EntidadBase {

    private int idEmpresa;
    private String codigoSKU;
    private String nombre;
    private String descripcion;
    private int idCategoria;
    private String nombreCategoria;
    private BigDecimal precio;
    private int stockInicial;
    private int stockDisponible;
    private int stockMinimo;
    private String rutaImagen;

    public Producto() {
        super();
    }

    public Producto(int id, int idEmpresa, String codigoSKU, String nombre, String descripcion,
                    int idCategoria, BigDecimal precio, int stockInicial, int stockDisponible,
                    int stockMinimo, String rutaImagen, boolean activo) {
        super(id, activo);
        this.idEmpresa = idEmpresa;
        this.codigoSKU = normalizarTexto(codigoSKU);
        this.nombre = normalizarTexto(nombre);
        this.descripcion = normalizarTexto(descripcion);
        this.idCategoria = idCategoria;
        this.precio = precio;
        this.stockInicial = stockInicial;
        this.stockDisponible = stockDisponible;
        this.stockMinimo = stockMinimo;
        this.rutaImagen = normalizarTexto(rutaImagen);
    }

    @Override
    public boolean validar() {
        return codigoSKU != null && !codigoSKU.isBlank()
                && nombre != null && !nombre.isBlank()
                && idCategoria > 0
                && precio != null && precio.compareTo(BigDecimal.ZERO) >= 0
                && stockInicial >= 0
                && stockMinimo >= 0;
    }

    public int getIdEmpresa() {
        return idEmpresa;
    }

    public void setIdEmpresa(int idEmpresa) {
        this.idEmpresa = idEmpresa;
    }

    public String getCodigoSKU() {
        return codigoSKU;
    }

    public void setCodigoSKU(String codigoSKU) {
        this.codigoSKU = normalizarTexto(codigoSKU);
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = normalizarTexto(nombre);
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = normalizarTexto(descripcion);
    }

    public int getIdCategoria() {
        return idCategoria;
    }

    public void setIdCategoria(int idCategoria) {
        this.idCategoria = idCategoria;
    }

    public String getNombreCategoria() {
        return nombreCategoria;
    }

    public void setNombreCategoria(String nombreCategoria) {
        this.nombreCategoria = normalizarTexto(nombreCategoria);
    }

    public BigDecimal getPrecio() {
        return precio;
    }

    public void setPrecio(BigDecimal precio) {
        this.precio = precio;
    }

    public int getStockInicial() {
        return stockInicial;
    }

    public void setStockInicial(int stockInicial) {
        this.stockInicial = stockInicial;
    }

    public int getStockDisponible() {
        return stockDisponible;
    }

    public void setStockDisponible(int stockDisponible) {
        this.stockDisponible = stockDisponible;
    }

    public int getStockMinimo() {
        return stockMinimo;
    }

    public void setStockMinimo(int stockMinimo) {
        this.stockMinimo = stockMinimo;
    }

    public String getRutaImagen() {
        return rutaImagen;
    }

    public void setRutaImagen(String rutaImagen) {
        this.rutaImagen = normalizarTexto(rutaImagen);
    }

    @Override
    public String toString() {
        return "Producto{id=" + getId() + ", sku='" + codigoSKU + "', nombre='" + nombre + "'}";
    }
}
