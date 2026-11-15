package com.stoncks.stoncksweb.model;

public class Categoria extends EntidadBase {

    private String nombre;
    private String descripcion;
    private int idUnidadMedida;
    private String nombreUnidad;
    private String simboloUnidad;

    public Categoria() {
        super();
    }

    public Categoria(int id, String nombre, String descripcion, int idUnidadMedida, boolean activo) {
        super(id, activo);
        this.nombre = normalizarTexto(nombre);
        this.descripcion = normalizarTexto(descripcion);
        this.idUnidadMedida = idUnidadMedida;
    }

    @Override
    public boolean validar() {
        return nombre != null && !nombre.isBlank() && idUnidadMedida > 0;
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

    public int getIdUnidadMedida() {
        return idUnidadMedida;
    }

    public void setIdUnidadMedida(int idUnidadMedida) {
        this.idUnidadMedida = idUnidadMedida;
    }

    public String getNombreUnidad() {
        return nombreUnidad;
    }

    public void setNombreUnidad(String nombreUnidad) {
        this.nombreUnidad = normalizarTexto(nombreUnidad);
    }

    public String getSimboloUnidad() {
        return simboloUnidad;
    }

    public void setSimboloUnidad(String simboloUnidad) {
        this.simboloUnidad = normalizarTexto(simboloUnidad);
    }

    @Override
    public String toString() {
        return "Categoria{id=" + getId() + ", nombre='" + nombre + "'}";
    }
}
