package com.stoncks.stoncksweb.model;

/**
 * Clase base abstracta para todas las entidades del sistema stoNcks.
 * Aplica encapsulamiento, herencia, modificadores protected/final/static
 * y contrato de validación mediante método abstracto.
 */
public abstract class EntidadBase {

    private int id;
    private boolean activo;
    public static final String APP_NAME = "stoNcks";

    public EntidadBase() {
        this.activo = true;
    }

    public EntidadBase(int id, boolean activo) {
        this.id = id;
        this.activo = activo;
    }

    /**
     * Método auxiliar protegido accesible únicamente para subclases y paquete model.
     */
    protected final String normalizarTexto(String texto) {
        return texto == null ? "" : texto.trim();
    }

    /**
     * Método final que no puede ser sobrescrito por las subclases.
     */
    public final String obtenerAuditoriaBase() {
        return "Sistema: " + APP_NAME + " | ID: " + id + " | Estado: " + (activo ? "Activo" : "Inactivo");
    }

    /**
     * Cada entidad concreta define sus propias reglas de validación.
     */
    public abstract boolean validar();

    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public boolean isActivo() {
        return activo;
    }

    public void setActivo(boolean activo) {
        this.activo = activo;
    }
}
