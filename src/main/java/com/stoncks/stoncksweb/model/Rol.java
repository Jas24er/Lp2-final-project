package com.stoncks.stoncksweb.model;

public class Rol extends EntidadBase {

    private String nombre;
    private String descripcion;

    public Rol() {
        super();
    }

    public Rol(int id, String nombre, String descripcion, boolean activo) {
        super(id, activo);
        this.nombre = normalizarTexto(nombre);
        this.descripcion = normalizarTexto(descripcion);
    }

    @Override
    public boolean validar() {
        return nombre != null && !nombre.isBlank();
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

    @Override
    public String toString() {
        return "Rol{id=" + getId() + ", nombre='" + nombre + "'}";
    }
}
