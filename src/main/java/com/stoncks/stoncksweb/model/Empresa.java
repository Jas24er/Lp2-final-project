package com.stoncks.stoncksweb.model;

public class Empresa extends EntidadBase {

    private String nombreEmpresa;

    public Empresa() {
        super();
    }

    public Empresa(int id, String nombreEmpresa, boolean activo) {
        super(id, activo);
        this.nombreEmpresa = normalizarTexto(nombreEmpresa);
    }

    @Override
    public boolean validar() {
        return nombreEmpresa != null && !nombreEmpresa.isBlank();
    }

    public String getNombreEmpresa() {
        return nombreEmpresa;
    }

    public void setNombreEmpresa(String nombreEmpresa) {
        this.nombreEmpresa = normalizarTexto(nombreEmpresa);
    }

    @Override
    public String toString() {
        return "Empresa{id=" + getId() + ", nombreEmpresa='" + nombreEmpresa + "'}";
    }
}
