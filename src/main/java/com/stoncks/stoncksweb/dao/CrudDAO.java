package com.stoncks.stoncksweb.dao;

import java.util.List;

/**
 * Interfaz genérica CRUD que estandariza el acceso a datos de todas las entidades.
 * Permite el uso de polimorfismo en tiempo de ejecución desde los Servlets.
 *
 * @param <T> Tipo de entidad del modelo.
 */
public interface CrudDAO<T> {

    List<T> listar(String buscar);

    T obtenerPorId(int id);

    boolean guardar(T obj);

    boolean actualizar(T obj);

    boolean eliminar(int id);
}
