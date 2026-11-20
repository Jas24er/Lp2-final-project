package com.stoncks.stoncksweb.model;

import java.math.BigDecimal;

public class UnidadMedida extends EntidadBase {

    private String nombre;
    private String simbolo;
    private String unidadBase;
    private BigDecimal valorEquivalente;

    public UnidadMedida() {
        super();
    }

    public UnidadMedida(int id, String nombre, String simbolo, String unidadBase,
                        BigDecimal valorEquivalente, boolean activo) {
        super(id, activo);
        this.nombre = normalizarTexto(nombre);
        this.simbolo = normalizarTexto(simbolo);
        this.unidadBase = normalizarTexto(unidadBase);
        this.valorEquivalente = valorEquivalente;
    }

    @Override
    public boolean validar() {
        return nombre != null && !nombre.isBlank()
                && simbolo != null && !simbolo.isBlank()
                && unidadBase != null && !unidadBase.isBlank()
                && valorEquivalente != null && valorEquivalente.compareTo(BigDecimal.ZERO) > 0;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = normalizarTexto(nombre);
    }

    public String getSimbolo() {
        return simbolo;
    }

    public void setSimbolo(String simbolo) {
        this.simbolo = normalizarTexto(simbolo);
    }

    public String getUnidadBase() {
        return unidadBase;
    }

    public void setUnidadBase(String unidadBase) {
        this.unidadBase = normalizarTexto(unidadBase);
    }

    public BigDecimal getValorEquivalente() {
        return valorEquivalente;
    }

    public void setValorEquivalente(BigDecimal valorEquivalente) {
        this.valorEquivalente = valorEquivalente;
    }

    @Override
    public String toString() {
        return "UnidadMedida{id=" + getId() + ", nombre='" + nombre + "', simbolo='" + simbolo + "'}";
    }
}
