package com.stoncks.stoncksweb.model;

import java.time.LocalDateTime;

public class MovimientoInventario extends EntidadBase {

    private int idEmpresa;
    private String referencia;
    private LocalDateTime fechaHora;
    private String tipoMovimiento; // Entrada, Salida, Transferencia, Ajuste
    private int idProducto;
    private String codigoSKU;
    private String nombreProducto;
    private String bodegaOrigen;
    private String bodegaDestino;
    private int cantidad;
    private int saldoAnterior;
    private int saldoResultante;
    private String loteVencimiento;
    private String motivo;
    private String rutaEvidencia;
    private int idUsuarioAutor;
    private String nombreUsuarioAutor;
    private String estado; // APLICADO, ANULADO

    public MovimientoInventario() {
        super();
        this.estado = "APLICADO";
    }

    public MovimientoInventario(int id, int idEmpresa, String referencia, String tipoMovimiento,
                                int idProducto, String bodegaOrigen, String bodegaDestino,
                                int cantidad, String loteVencimiento, String motivo,
                                String rutaEvidencia, int idUsuarioAutor) {
        super(id, true);
        this.idEmpresa = idEmpresa;
        this.referencia = normalizarTexto(referencia);
        this.tipoMovimiento = normalizarTexto(tipoMovimiento);
        this.idProducto = idProducto;
        this.bodegaOrigen = normalizarTexto(bodegaOrigen);
        this.bodegaDestino = normalizarTexto(bodegaDestino);
        this.cantidad = cantidad;
        this.loteVencimiento = normalizarTexto(loteVencimiento);
        this.motivo = normalizarTexto(motivo);
        this.rutaEvidencia = normalizarTexto(rutaEvidencia);
        this.idUsuarioAutor = idUsuarioAutor;
        this.estado = "APLICADO";
    }

    @Override
    public boolean validar() {
        return idProducto > 0
                && cantidad > 0
                && tipoMovimiento != null && !tipoMovimiento.isBlank();
    }

    public int getIdEmpresa() {
        return idEmpresa;
    }

    public void setIdEmpresa(int idEmpresa) {
        this.idEmpresa = idEmpresa;
    }

    public String getReferencia() {
        return referencia;
    }

    public void setReferencia(String referencia) {
        this.referencia = normalizarTexto(referencia);
    }

    public LocalDateTime getFechaHora() {
        return fechaHora;
    }

    public void setFechaHora(LocalDateTime fechaHora) {
        this.fechaHora = fechaHora;
    }

    public String getTipoMovimiento() {
        return tipoMovimiento;
    }

    public void setTipoMovimiento(String tipoMovimiento) {
        this.tipoMovimiento = normalizarTexto(tipoMovimiento);
    }

    public int getIdProducto() {
        return idProducto;
    }

    public void setIdProducto(int idProducto) {
        this.idProducto = idProducto;
    }

    public String getCodigoSKU() {
        return codigoSKU;
    }

    public void setCodigoSKU(String codigoSKU) {
        this.codigoSKU = normalizarTexto(codigoSKU);
    }

    public String getNombreProducto() {
        return nombreProducto;
    }

    public void setNombreProducto(String nombreProducto) {
        this.nombreProducto = normalizarTexto(nombreProducto);
    }

    public String getBodegaOrigen() {
        return bodegaOrigen;
    }

    public void setBodegaOrigen(String bodegaOrigen) {
        this.bodegaOrigen = normalizarTexto(bodegaOrigen);
    }

    public String getBodegaDestino() {
        return bodegaDestino;
    }

    public void setBodegaDestino(String bodegaDestino) {
        this.bodegaDestino = normalizarTexto(bodegaDestino);
    }

    public int getCantidad() {
        return cantidad;
    }

    public void setCantidad(int cantidad) {
        this.cantidad = cantidad;
    }

    public int getSaldoAnterior() {
        return saldoAnterior;
    }

    public void setSaldoAnterior(int saldoAnterior) {
        this.saldoAnterior = saldoAnterior;
    }

    public int getSaldoResultante() {
        return saldoResultante;
    }

    public void setSaldoResultante(int saldoResultante) {
        this.saldoResultante = saldoResultante;
    }

    public String getLoteVencimiento() {
        return loteVencimiento;
    }

    public void setLoteVencimiento(String loteVencimiento) {
        this.loteVencimiento = normalizarTexto(loteVencimiento);
    }

    public String getMotivo() {
        return motivo;
    }

    public void setMotivo(String motivo) {
        this.motivo = normalizarTexto(motivo);
    }

    public String getRutaEvidencia() {
        return rutaEvidencia;
    }

    public void setRutaEvidencia(String rutaEvidencia) {
        this.rutaEvidencia = normalizarTexto(rutaEvidencia);
    }

    public int getIdUsuarioAutor() {
        return idUsuarioAutor;
    }

    public void setIdUsuarioAutor(int idUsuarioAutor) {
        this.idUsuarioAutor = idUsuarioAutor;
    }

    public String getNombreUsuarioAutor() {
        return nombreUsuarioAutor;
    }

    public void setNombreUsuarioAutor(String nombreUsuarioAutor) {
        this.nombreUsuarioAutor = normalizarTexto(nombreUsuarioAutor);
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = normalizarTexto(estado);
    }

    @Override
    public String toString() {
        return "MovimientoInventario{id=" + getId() + ", ref='" + referencia + "', tipo='" + tipoMovimiento + "'}";
    }
}
