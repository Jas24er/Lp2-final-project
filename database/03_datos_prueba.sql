-- ============================================================================
-- Proyecto: stoNcksWeb (Sistema de Gestión de Inventario)
-- Script: 03_datos_prueba.sql
-- Motor: Microsoft SQL Server
-- Descripción: Datos iniciales de prueba para Empresa, Roles, Usuarios,
--              Unidades de Medida, Categorías, Productos y Movimientos.
-- IMPORTANTE: Después de ejecutar GenerarHash.java en IntelliJ, reemplazar
--             los placeholders de Clave con los hashes BCrypt reales.
-- ============================================================================

USE StoncksDB;
GO

-- 1. Empresa inicial
IF NOT EXISTS (SELECT 1 FROM dbo.Empresa WHERE NombreEmpresa = 'stoNcks Demo S.A.')
BEGIN
    INSERT INTO dbo.Empresa (NombreEmpresa, Activo)
    VALUES ('stoNcks Demo S.A.', 1);
END
GO

DECLARE @IdEmpresa INT = (SELECT TOP 1 IdEmpresa FROM dbo.Empresa WHERE NombreEmpresa = 'stoNcks Demo S.A.');

-- 2. Roles obligatorios
IF NOT EXISTS (SELECT 1 FROM dbo.Rol WHERE Nombre = 'Administrador')
    INSERT INTO dbo.Rol (Nombre, Descripcion, Activo)
    VALUES ('Administrador', 'Control total del sistema, personal, productos y movimientos', 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Rol WHERE Nombre = 'Empleado')
    INSERT INTO dbo.Rol (Nombre, Descripcion, Activo)
    VALUES ('Empleado', 'Operación diaria de inventario y movimientos', 1);

DECLARE @IdRolAdmin    INT = (SELECT IdRol FROM dbo.Rol WHERE Nombre = 'Administrador');
DECLARE @IdRolEmpleado INT = (SELECT IdRol FROM dbo.Rol WHERE Nombre = 'Empleado');

-- 3. Usuarios de prueba (admin y empleado)
-- Nota: Ejecutar GenerarHash.java y actualizar estas claves con UPDATE antes de probar Login.
IF NOT EXISTS (SELECT 1 FROM dbo.Usuario WHERE Alias = 'admin')
BEGIN
    INSERT INTO dbo.Usuario (IdEmpresa, IdRol, Nombre, Alias, Correo, Clave, Actividad, ResetearClave, Activo)
    VALUES (@IdEmpresa, @IdRolAdmin, 'Administrador Principal', 'admin', 'admin@stoncks.com',
            '$2a$12$XXpyxi.0J6AVAO3XjNsLtuTmJakyg7aYxArMK3IwasgibLytlWtlC', 'Cuenta inicial', 0, 1);
END

IF NOT EXISTS (SELECT 1 FROM dbo.Usuario WHERE Alias = 'empleado')
BEGIN
    INSERT INTO dbo.Usuario (IdEmpresa, IdRol, Nombre, Alias, Correo, Clave, Actividad, ResetearClave, Activo)
    VALUES (@IdEmpresa, @IdRolEmpleado, 'Carlos Pérez', 'empleado', 'empleado@stoncks.com',
            'REEMPLAZAR_CON_HASH_DE_GenerarHash', 'Operador de bodega', 1, 1);
END

-- 4. Unidades de Medida base
IF NOT EXISTS (SELECT 1 FROM dbo.UnidadMedida WHERE Nombre = 'Unidad')
    INSERT INTO dbo.UnidadMedida (Nombre, Simbolo, UnidadBase, ValorEquivalente, Activo)
    VALUES ('Unidad', 'und', 'und', 1.0000, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.UnidadMedida WHERE Nombre = 'Caja')
    INSERT INTO dbo.UnidadMedida (Nombre, Simbolo, UnidadBase, ValorEquivalente, Activo)
    VALUES ('Caja', 'cja', 'und', 12.0000, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.UnidadMedida WHERE Nombre = 'Kilogramo')
    INSERT INTO dbo.UnidadMedida (Nombre, Simbolo, UnidadBase, ValorEquivalente, Activo)
    VALUES ('Kilogramo', 'kg', 'g', 1000.0000, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.UnidadMedida WHERE Nombre = 'Litro')
    INSERT INTO dbo.UnidadMedida (Nombre, Simbolo, UnidadBase, ValorEquivalente, Activo)
    VALUES ('Litro', 'lt', 'ml', 1000.0000, 1);

DECLARE @IdUndUnidad INT = (SELECT IdUnidadMedida FROM dbo.UnidadMedida WHERE Nombre = 'Unidad');
DECLARE @IdUndLitro  INT = (SELECT IdUnidadMedida FROM dbo.UnidadMedida WHERE Nombre = 'Litro');
DECLARE @IdUndKg     INT = (SELECT IdUnidadMedida FROM dbo.UnidadMedida WHERE Nombre = 'Kilogramo');

-- 5. Categorías iniciales
IF NOT EXISTS (SELECT 1 FROM dbo.Categoria WHERE Nombre = 'Tecnología')
    INSERT INTO dbo.Categoria (Nombre, Descripcion, IdUnidadMedida, Activo)
    VALUES ('Tecnología', 'Equipos de cómputo y periféricos', @IdUndUnidad, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Categoria WHERE Nombre = 'Bebidas')
    INSERT INTO dbo.Categoria (Nombre, Descripcion, IdUnidadMedida, Activo)
    VALUES ('Bebidas', 'Líquidos y refrescos embotellados', @IdUndLitro, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Categoria WHERE Nombre = 'Insumos')
    INSERT INTO dbo.Categoria (Nombre, Descripcion, IdUnidadMedida, Activo)
    VALUES ('Insumos', 'Materiales a granel y suministros', @IdUndKg, 1);

DECLARE @IdCatTec INT = (SELECT IdCategoria FROM dbo.Categoria WHERE Nombre = 'Tecnología');
DECLARE @IdCatBeb INT = (SELECT IdCategoria FROM dbo.Categoria WHERE Nombre = 'Bebidas');
DECLARE @IdCatIns INT = (SELECT IdCategoria FROM dbo.Categoria WHERE Nombre = 'Insumos');

-- 6. Productos de prueba (incluye uno con stock bajo y otro agotado para probar alertas de HOME)
IF NOT EXISTS (SELECT 1 FROM dbo.Producto WHERE CodigoSKU = 'SKU-TEC-001' AND IdEmpresa = @IdEmpresa)
    INSERT INTO dbo.Producto (IdEmpresa, CodigoSKU, Nombre, Descripcion, IdCategoria, Precio, StockInicial, StockDisponible, StockMinimo, Activo)
    VALUES (@IdEmpresa, 'SKU-TEC-001', 'Mouse Inalámbrico Pro', 'Mouse ergonómico 2.4GHz', @IdCatTec, 24.99, 50, 50, 10, 1);

IF NOT EXISTS (SELECT 1 FROM dbo.Producto WHERE CodigoSKU = 'SKU-BEB-002' AND IdEmpresa = @IdEmpresa)
    INSERT INTO dbo.Producto (IdEmpresa, CodigoSKU, Nombre, Descripcion, IdCategoria, Precio, StockInicial, StockDisponible, StockMinimo, Activo)
    VALUES (@IdEmpresa, 'SKU-BEB-002', 'Agua Mineral 1.5L', 'Botella de agua purificada', @IdCatBeb, 1.50, 8, 8, 15, 1); -- Alerta stock bajo

IF NOT EXISTS (SELECT 1 FROM dbo.Producto WHERE CodigoSKU = 'SKU-INS-003' AND IdEmpresa = @IdEmpresa)
    INSERT INTO dbo.Producto (IdEmpresa, CodigoSKU, Nombre, Descripcion, IdCategoria, Precio, StockInicial, StockDisponible, StockMinimo, Activo)
    VALUES (@IdEmpresa, 'SKU-INS-003', 'Café Molido Premium', 'Bolsa de 1kg tostado medio', @IdCatIns, 12.75, 0, 0, 5, 1); -- Agotado

-- 7. Movimientos de prueba
DECLARE @IdProdMouse INT = (SELECT IdProducto FROM dbo.Producto WHERE CodigoSKU = 'SKU-TEC-001' AND IdEmpresa = @IdEmpresa);
DECLARE @IdAdmin     INT = (SELECT IdUsuario FROM dbo.Usuario WHERE Alias = 'admin');

IF NOT EXISTS (SELECT 1 FROM dbo.MovimientosInventario WHERE Referencia = 'MOV-2026-0001' AND IdEmpresa = @IdEmpresa)
BEGIN
    INSERT INTO dbo.MovimientosInventario (
        IdEmpresa, Referencia, TipoMovimiento, IdProducto, BodegaOrigen, BodegaDestino,
        Cantidad, SaldoAnterior, SaldoResultante, Motivo, IdUsuarioAutor, Estado
    )
    VALUES (
        @IdEmpresa, 'MOV-2026-0001', 'Entrada', @IdProdMouse, NULL, 'Bodega Central',
        50, 0, 50, 'Inventario inicial de apertura', @IdAdmin, 'APLICADO'
    );
END
GO
