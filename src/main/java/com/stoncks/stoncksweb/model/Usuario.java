package com.stoncks.stoncksweb.model;

public class Usuario extends EntidadBase {

    private int idEmpresa;
    private String nombreEmpresa;
    private int idRol;
    private String nombreRol;
    private String nombreCompleto;
    private String alias;
    private String correo;
    private String actividad;
    private boolean resetearClave;

    public Usuario() {
        super();
    }

    public Usuario(int idUsuario, int idEmpresa, String nombreEmpresa, int idRol, String nombreRol,
                   String nombreCompleto, String alias, String correo, String actividad,
                   boolean resetearClave, boolean activo) {
        super(idUsuario, activo);
        this.idEmpresa = idEmpresa;
        this.nombreEmpresa = normalizarTexto(nombreEmpresa);
        this.idRol = idRol;
        this.nombreRol = normalizarTexto(nombreRol);
        this.nombreCompleto = normalizarTexto(nombreCompleto);
        this.alias = normalizarTexto(alias);
        this.correo = normalizarTexto(correo);
        this.actividad = normalizarTexto(actividad);
        this.resetearClave = resetearClave;
    }

    @Override
    public boolean validar() {
        return nombreCompleto != null && !nombreCompleto.isBlank()
                && alias != null && !alias.isBlank()
                && correo != null && correo.contains("@");
    }

    public int getIdEmpresa() {
        return idEmpresa;
    }

    public void setIdEmpresa(int idEmpresa) {
        this.idEmpresa = idEmpresa;
    }

    public String getNombreEmpresa() {
        return nombreEmpresa;
    }

    public void setNombreEmpresa(String nombreEmpresa) {
        this.nombreEmpresa = normalizarTexto(nombreEmpresa);
    }

    public int getIdRol() {
        return idRol;
    }

    public void setIdRol(int idRol) {
        this.idRol = idRol;
    }

    public String getNombreRol() {
        return nombreRol;
    }

    public void setNombreRol(String nombreRol) {
        this.nombreRol = normalizarTexto(nombreRol);
    }

    public String getNombreCompleto() {
        return nombreCompleto;
    }

    public void setNombreCompleto(String nombreCompleto) {
        this.nombreCompleto = normalizarTexto(nombreCompleto);
    }

    public String getAlias() {
        return alias;
    }

    public void setAlias(String alias) {
        this.alias = normalizarTexto(alias);
    }

    public String getCorreo() {
        return correo;
    }

    public void setCorreo(String correo) {
        this.correo = normalizarTexto(correo);
    }

    public String getActividad() {
        return actividad;
    }

    public void setActividad(String actividad) {
        this.actividad = normalizarTexto(actividad);
    }

    public boolean isResetearClave() {
        return resetearClave;
    }

    public void setResetearClave(boolean resetearClave) {
        this.resetearClave = resetearClave;
    }

    @Override
    public String toString() {
        return "Usuario{id=" + getId() + ", alias='" + alias + "', rol='" + nombreRol + "'}";
    }
}
