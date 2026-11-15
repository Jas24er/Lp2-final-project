-- ============================================================================
-- Proyecto: stoNcksWeb (Sistema de Gestión de Inventario)
-- Script: 02_procedimientos_almacenados.sql
-- Motor: Microsoft SQL Server
-- Descripción: Procedimientos almacenados transaccionales para Login,
--              Registro/Verificación, Dashboard HOME, CRUDs obligatorios,
--              Personal y Movimientos de Inventario.
-- ============================================================================

USE StoncksDB;
GO

-- ============================================================================
-- 1. MÓDULO LOGIN, REGISTRO Y SEGURIDAD
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_loginUsuario
    @User VARCHAR(100)
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        u.IdUsuario,
        u.IdEmpresa,
        e.NombreEmpresa,
        u.IdRol,
        r.Nombre AS NombreRol,
        u.Nombre AS NombreCompleto,
        u.Alias  AS NombreUsuario,
        u.Correo,
        u.Clave  AS HashClave,
        u.Actividad,
        u.ResetearClave,
        u.Activo
    FROM dbo.Usuario u
    INNER JOIN dbo.Empresa e ON u.IdEmpresa = e.IdEmpresa
    INNER JOIN dbo.Rol r     ON u.IdRol = r.IdRol
    WHERE (u.Alias = @User OR u.Correo = @User)
      AND e.Activo = 1;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_registrarEmpresaYUsuario
    @Nombre             VARCHAR(100),
    @Alias              VARCHAR(50),
    @NombreEmpresa      VARCHAR(150),
    @Correo             VARCHAR(100),
    @ClaveHash          VARCHAR(255),
    @CodigoVerificacion VARCHAR(10)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRAN;

        IF EXISTS (SELECT 1 FROM dbo.Usuario WHERE Alias = @Alias)
            THROW 50001, 'El alias ya se encuentra registrado.', 1;

        IF EXISTS (SELECT 1 FROM dbo.Usuario WHERE Correo = @Correo)
            THROW 50001, 'El correo electrónico ya se encuentra registrado.', 1;

        INSERT INTO dbo.Empresa (NombreEmpresa, Activo)
        VALUES (@NombreEmpresa, 1);

        DECLARE @IdEmpresa INT = SCOPE_IDENTITY();
        DECLARE @IdRolAdmin INT;

        SELECT @IdRolAdmin = IdRol FROM dbo.Rol WHERE Nombre = 'Administrador';
        IF @IdRolAdmin IS NULL
        BEGIN
            INSERT INTO dbo.Rol (Nombre, Descripcion, Activo)
            VALUES ('Administrador', 'Acceso total al sistema', 1);
            SET @IdRolAdmin = SCOPE_IDENTITY();
        END

        -- Activo = 0 hasta confirmar el código de verificación de 6 dígitos
        INSERT INTO dbo.Usuario (
            IdEmpresa, IdRol, Nombre, Alias, Correo, Clave,
            Actividad, CodigoVerificacion, FechaUltimoCodigo, ResetearClave, Activo
        )
        VALUES (
            @IdEmpresa, @IdRolAdmin, @Nombre, @Alias, @Correo, @ClaveHash,
            'Pendiente de verificación', @CodigoVerificacion, GETDATE(), 0, 0
        );

        COMMIT TRAN;
        SELECT SCOPE_IDENTITY() AS IdUsuario, @IdEmpresa AS IdEmpresa;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_reenviarCodigo5Min
    @Alias       VARCHAR(50),
    @NuevoCodigo VARCHAR(10)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @FechaUltimo DATETIME;
    SELECT @FechaUltimo = FechaUltimoCodigo
    FROM dbo.Usuario
    WHERE Alias = @Alias OR Correo = @Alias;

    IF @FechaUltimo IS NULL
        THROW 50002, 'Usuario no encontrado para reenvío de código.', 1;

    IF DATEDIFF(SECOND, @FechaUltimo, GETDATE()) < 300
        THROW 50002, 'Debe esperar 5 minutos antes de reenviar el código de verificación.', 1;

    UPDATE dbo.Usuario
    SET CodigoVerificacion = @NuevoCodigo,
        FechaUltimoCodigo  = GETDATE()
    WHERE Alias = @Alias OR Correo = @Alias;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_confirmarCodigo
    @Alias  VARCHAR(50),
    @Codigo VARCHAR(10)
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (
        SELECT 1 FROM dbo.Usuario
        WHERE (Alias = @Alias OR Correo = @Alias)
          AND CodigoVerificacion = @Codigo
    )
        THROW 50003, 'El código de verificación es incorrecto.', 1;

    UPDATE dbo.Usuario
    SET Activo             = 1,
        CodigoVerificacion = NULL,
        Actividad          = 'Cuenta verificada'
    WHERE Alias = @Alias OR Correo = @Alias;
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_cambiarClaveTemporal
    @IdUsuario      INT,
    @NuevaClaveHash VARCHAR(255)
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE dbo.Usuario
    SET Clave         = @NuevaClaveHash,
        ResetearClave = 0,
        Actividad     = 'Contraseña actualizada'
    WHERE IdUsuario = @IdUsuario;
END
GO

-- ============================================================================
-- 2. MÓDULO HOME (DASHBOARD - 4 RESULTSETS)
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_dashboardHome
    @IdEmpresa         INT,
    @IdCategoriaFiltro INT         = NULL,
    @PeriodoFiltro     VARCHAR(20) = 'mes' -- 'dia', 'semana', 'mes'
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @TotalStockEmpresa INT;
    SELECT @TotalStockEmpresa = ISNULL(SUM(StockDisponible), 0)
    FROM dbo.Producto
    WHERE IdEmpresa = @IdEmpresa AND Activo = 1;

    -- ResultSet 1: Gráfica pastel (Categorías y porcentaje de stock)
    SELECT
        c.IdCategoria,
        c.Nombre AS Categoria,
        ISNULL(SUM(p.StockDisponible), 0) AS StockCategoria,
        CASE
            WHEN @TotalStockEmpresa = 0 THEN 0
            ELSE CAST(ISNULL(SUM(p.StockDisponible), 0) * 100.0 / @TotalStockEmpresa AS DECIMAL(5,2))
        END AS PorcentajeStock
    FROM dbo.Categoria c
    LEFT JOIN dbo.Producto p
        ON p.IdCategoria = c.IdCategoria
        AND p.IdEmpresa  = @IdEmpresa
        AND p.Activo     = 1
    WHERE c.Activo = 1
      AND (@IdCategoriaFiltro IS NULL OR c.IdCategoria = @IdCategoriaFiltro)
    GROUP BY c.IdCategoria, c.Nombre
    ORDER BY StockCategoria DESC;

    -- ResultSet 2: Tendencia (Entradas y salidas del periodo)
    DECLARE @FechaInicio DATETIME = CASE LOWER(@PeriodoFiltro)
        WHEN 'dia'    THEN DATEADD(DAY, -1, GETDATE())
        WHEN 'semana' THEN DATEADD(DAY, -7, GETDATE())
        ELSE               DATEADD(MONTH, -1, GETDATE())
    END;

    SELECT
        CONVERT(VARCHAR(10), FechaHora, 120) AS Fecha,
        SUM(CASE WHEN TipoMovimiento = 'Entrada' THEN Cantidad ELSE 0 END) AS TotalEntradas,
        SUM(CASE WHEN TipoMovimiento = 'Salida'  THEN Cantidad ELSE 0 END) AS TotalSalidas
    FROM dbo.MovimientosInventario
    WHERE IdEmpresa = @IdEmpresa
      AND Estado    = 'APLICADO'
      AND FechaHora >= @FechaInicio
    GROUP BY CONVERT(VARCHAR(10), FechaHora, 120)
    ORDER BY Fecha ASC;

    -- ResultSet 3: Lista de Empleados (empresa)
    SELECT
        u.IdUsuario,
        u.Nombre,
        r.Nombre AS Rol,
        u.Actividad
    FROM dbo.Usuario u
    INNER JOIN dbo.Rol r ON u.IdRol = r.IdRol
    WHERE u.IdEmpresa = @IdEmpresa
      AND u.Activo    = 1
    ORDER BY u.Nombre ASC;

    -- ResultSet 4: Stock total, alertas de stock bajo y productos agotados
    SELECT
        ISNULL(SUM(StockDisponible), 0) AS StockTotalDisponible,
        SUM(CASE WHEN StockDisponible > 0 AND StockDisponible <= StockMinimo THEN 1 ELSE 0 END) AS AlertasStockBajo,
        SUM(CASE WHEN StockDisponible = 0 THEN 1 ELSE 0 END) AS ProductosAgotados
    FROM dbo.Producto
    WHERE IdEmpresa = @IdEmpresa
      AND Activo    = 1;
END
GO

-- ============================================================================
-- 3. CRUD UNIDAD DE MEDIDA, CATEGORÍA Y PRODUCTO
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_crudUnidadMedida
    @Operacion        VARCHAR(15),
    @IdUnidadMedida   INT           = NULL,
    @Nombre           VARCHAR(50)   = NULL,
    @Simbolo          VARCHAR(10)   = NULL,
    @UnidadBase       VARCHAR(50)   = NULL,
    @ValorEquivalente DECIMAL(18,4) = NULL,
    @Buscar           VARCHAR(100)  = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @Operacion = 'LISTAR'
    BEGIN
        SELECT IdUnidadMedida, Nombre, Simbolo, UnidadBase, ValorEquivalente, Activo
        FROM dbo.UnidadMedida
        WHERE Activo = 1
          AND (@Buscar IS NULL OR Nombre LIKE '%' + @Buscar + '%' OR Simbolo LIKE '%' + @Buscar + '%')
        ORDER BY Nombre ASC;
    END
    ELSE IF @Operacion = 'OBTENER'
    BEGIN
        SELECT IdUnidadMedida, Nombre, Simbolo, UnidadBase, ValorEquivalente, Activo
        FROM dbo.UnidadMedida
        WHERE IdUnidadMedida = @IdUnidadMedida;
    END
    ELSE IF @Operacion = 'INSERTAR'
    BEGIN
        INSERT INTO dbo.UnidadMedida (Nombre, Simbolo, UnidadBase, ValorEquivalente, Activo)
        VALUES (@Nombre, @Simbolo, @UnidadBase, @ValorEquivalente, 1);
        SELECT SCOPE_IDENTITY() AS IdUnidadMedida;
    END
    ELSE IF @Operacion = 'ACTUALIZAR'
    BEGIN
        UPDATE dbo.UnidadMedida
        SET Nombre           = @Nombre,
            Simbolo          = @Simbolo,
            UnidadBase       = @UnidadBase,
            ValorEquivalente = @ValorEquivalente
        WHERE IdUnidadMedida = @IdUnidadMedida;
    END
    ELSE IF @Operacion = 'ELIMINAR'
    BEGIN
        UPDATE dbo.UnidadMedida
        SET Activo = 0
        WHERE IdUnidadMedida = @IdUnidadMedida;
    END
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_crudCategoria
    @Operacion      VARCHAR(15),
    @IdCategoria    INT          = NULL,
    @Nombre         VARCHAR(100) = NULL,
    @Descripcion    VARCHAR(255) = NULL,
    @IdUnidadMedida INT          = NULL,
    @Buscar         VARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @Operacion = 'LISTAR'
    BEGIN
        SELECT
            c.IdCategoria,
            c.Nombre,
            c.Descripcion,
            c.IdUnidadMedida,
            u.Nombre  AS NombreUnidad,
            u.Simbolo AS SimboloUnidad,
            c.Activo
        FROM dbo.Categoria c
        INNER JOIN dbo.UnidadMedida u ON c.IdUnidadMedida = u.IdUnidadMedida
        WHERE c.Activo = 1
          AND (@Buscar IS NULL OR c.Nombre LIKE '%' + @Buscar + '%')
        ORDER BY c.Nombre ASC;
    END
    ELSE IF @Operacion = 'OBTENER'
    BEGIN
        SELECT IdCategoria, Nombre, Descripcion, IdUnidadMedida, Activo
        FROM dbo.Categoria
        WHERE IdCategoria = @IdCategoria;
    END
    ELSE IF @Operacion = 'INSERTAR'
    BEGIN
        INSERT INTO dbo.Categoria (Nombre, Descripcion, IdUnidadMedida, Activo)
        VALUES (@Nombre, @Descripcion, @IdUnidadMedida, 1);
        SELECT SCOPE_IDENTITY() AS IdCategoria;
    END
    ELSE IF @Operacion = 'ACTUALIZAR'
    BEGIN
        UPDATE dbo.Categoria
        SET Nombre         = @Nombre,
            Descripcion    = @Descripcion,
            IdUnidadMedida = @IdUnidadMedida
        WHERE IdCategoria = @IdCategoria;
    END
    ELSE IF @Operacion = 'ELIMINAR'
    BEGIN
        UPDATE dbo.Categoria
        SET Activo = 0
        WHERE IdCategoria = @IdCategoria;
    END
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_crudProducto
    @Operacion   VARCHAR(15),
    @IdProducto  INT           = NULL,
    @IdEmpresa   INT           = NULL,
    @CodigoSKU   VARCHAR(50)   = NULL,
    @Nombre      VARCHAR(100)  = NULL,
    @Descripcion VARCHAR(MAX)  = NULL,
    @IdCategoria INT           = NULL,
    @Precio      DECIMAL(18,2) = NULL,
    @StockInicial INT          = NULL,
    @StockMinimo INT           = NULL,
    @RutaImagen  VARCHAR(255)  = NULL,
    @Buscar      VARCHAR(100)  = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @Operacion = 'LISTAR'
    BEGIN
        SELECT
            p.IdProducto, p.IdEmpresa, p.CodigoSKU, p.Nombre, p.Descripcion,
            p.IdCategoria, c.Nombre AS NombreCategoria,
            p.Precio, p.StockInicial, p.StockDisponible, p.StockMinimo,
            p.RutaImagen, p.Activo
        FROM dbo.Producto p
        INNER JOIN dbo.Categoria c ON p.IdCategoria = c.IdCategoria
        WHERE p.IdEmpresa = @IdEmpresa
          AND p.Activo    = 1
          AND (@Buscar IS NULL OR p.Nombre LIKE '%' + @Buscar + '%' OR p.CodigoSKU LIKE '%' + @Buscar + '%')
        ORDER BY p.Nombre ASC;
    END
    ELSE IF @Operacion = 'OBTENER'
    BEGIN
        SELECT
            p.IdProducto, p.IdEmpresa, p.CodigoSKU, p.Nombre, p.Descripcion,
            p.IdCategoria, c.Nombre AS NombreCategoria,
            p.Precio, p.StockInicial, p.StockDisponible, p.StockMinimo,
            p.RutaImagen, p.Activo
        FROM dbo.Producto p
        INNER JOIN dbo.Categoria c ON p.IdCategoria = c.IdCategoria
        WHERE p.IdProducto = @IdProducto;
    END
    ELSE IF @Operacion = 'INSERTAR'
    BEGIN
        INSERT INTO dbo.Producto (
            IdEmpresa, CodigoSKU, Nombre, Descripcion, IdCategoria,
            Precio, StockInicial, StockDisponible, StockMinimo, RutaImagen, Activo
        )
        VALUES (
            @IdEmpresa, @CodigoSKU, @Nombre, @Descripcion, @IdCategoria,
            @Precio, @StockInicial, @StockInicial, @StockMinimo, @RutaImagen, 1
        );
        SELECT SCOPE_IDENTITY() AS IdProducto;
    END
    ELSE IF @Operacion = 'ACTUALIZAR'
    BEGIN
        UPDATE dbo.Producto
        SET CodigoSKU   = @CodigoSKU,
            Nombre      = @Nombre,
            Descripcion = @Descripcion,
            IdCategoria = @IdCategoria,
            Precio      = @Precio,
            StockMinimo = @StockMinimo,
            RutaImagen  = COALESCE(@RutaImagen, RutaImagen)
        WHERE IdProducto = @IdProducto AND IdEmpresa = @IdEmpresa;
    END
    ELSE IF @Operacion = 'ELIMINAR'
    BEGIN
        UPDATE dbo.Producto
        SET Activo = 0
        WHERE IdProducto = @IdProducto;
    END
END
GO

-- ============================================================================
-- 4. CRUD PERSONAL (USUARIOS DE LA EMPRESA)
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_crudPersonal
    @Operacion     VARCHAR(15),
    @IdUsuario     INT          = NULL,
    @IdEmpresa     INT          = NULL,
    @IdRol         INT          = NULL,
    @Nombre        VARCHAR(100) = NULL,
    @Alias         VARCHAR(50)  = NULL,
    @Correo        VARCHAR(100) = NULL,
    @ClaveHash     VARCHAR(255) = NULL,
    @Actividad     VARCHAR(100) = NULL,
    @ResetearClave BIT          = 1,
    @Buscar        VARCHAR(100) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF @Operacion = 'LISTAR'
    BEGIN
        SELECT
            u.IdUsuario, u.IdEmpresa, u.IdRol, r.Nombre AS NombreRol,
            u.Nombre, u.Alias, u.Correo, u.Actividad, u.ResetearClave, u.Activo
        FROM dbo.Usuario u
        INNER JOIN dbo.Rol r ON u.IdRol = r.IdRol
        WHERE u.IdEmpresa = @IdEmpresa
          AND u.Activo    = 1
          AND (@Buscar IS NULL OR u.Nombre LIKE '%' + @Buscar + '%' OR u.Alias LIKE '%' + @Buscar + '%')
        ORDER BY u.Nombre ASC;
    END
    ELSE IF @Operacion = 'OBTENER'
    BEGIN
        SELECT
            u.IdUsuario, u.IdEmpresa, u.IdRol, r.Nombre AS NombreRol,
            u.Nombre, u.Alias, u.Correo, u.Actividad, u.ResetearClave, u.Activo
        FROM dbo.Usuario u
        INNER JOIN dbo.Rol r ON u.IdRol = r.IdRol
        WHERE u.IdUsuario = @IdUsuario;
    END
    ELSE IF @Operacion = 'INSERTAR'
    BEGIN
        INSERT INTO dbo.Usuario (
            IdEmpresa, IdRol, Nombre, Alias, Correo, Clave,
            Actividad, ResetearClave, Activo
        )
        VALUES (
            @IdEmpresa, @IdRol, @Nombre, @Alias, @Correo, @ClaveHash,
            ISNULL(@Actividad, 'Alta de personal'), 1, 1
        );
        SELECT SCOPE_IDENTITY() AS IdUsuario;
    END
    ELSE IF @Operacion = 'ACTUALIZAR'
    BEGIN
        UPDATE dbo.Usuario
        SET IdRol     = @IdRol,
            Nombre    = @Nombre,
            Alias     = @Alias,
            Correo    = @Correo,
            Actividad = ISNULL(@Actividad, Actividad)
        WHERE IdUsuario = @IdUsuario AND IdEmpresa = @IdEmpresa;
    END
    ELSE IF @Operacion = 'ELIMINAR'
    BEGIN
        UPDATE dbo.Usuario
        SET Activo = 0
        WHERE IdUsuario = @IdUsuario;
    END
END
GO

-- ============================================================================
-- 5. MÓDULO MOVIMIENTOS DE INVENTARIO (TRANSACCIONAL + CONTRA-ASIENTO)
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.sp_registrarMovimiento
    @IdEmpresa       INT,
    @Referencia      VARCHAR(50),
    @TipoMovimiento  VARCHAR(20), -- Entrada, Salida, Transferencia, Ajuste
    @IdProducto      INT,
    @BodegaOrigen    VARCHAR(100) = NULL,
    @BodegaDestino   VARCHAR(100) = NULL,
    @Cantidad        INT,
    @LoteVencimiento VARCHAR(100) = NULL,
    @Motivo          VARCHAR(255) = NULL,
    @RutaEvidencia   VARCHAR(255) = NULL,
    @IdUsuarioAutor  INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRAN;

        DECLARE @SaldoAnterior INT;
        DECLARE @SaldoResultante INT;

        SELECT @SaldoAnterior = StockDisponible
        FROM dbo.Producto WITH (UPDLOCK, ROWLOCK)
        WHERE IdProducto = @IdProducto AND IdEmpresa = @IdEmpresa AND Activo = 1;

        IF @SaldoAnterior IS NULL
            THROW 50004, 'Producto no encontrado o inactivo para esta empresa.', 1;

        IF @TipoMovimiento = 'Entrada'
            SET @SaldoResultante = @SaldoAnterior + @Cantidad;
        ELSE IF @TipoMovimiento = 'Salida'
        BEGIN
            SET @SaldoResultante = @SaldoAnterior - @Cantidad;
            IF @SaldoResultante < 0
                THROW 50004, 'Stock insuficiente para realizar la salida.', 1;
        END
        ELSE IF @TipoMovimiento = 'Transferencia'
        BEGIN
            IF @SaldoAnterior < @Cantidad
                THROW 50004, 'Stock insuficiente para transferir entre bodegas.', 1;
            SET @SaldoResultante = @SaldoAnterior;
        END
        ELSE IF @TipoMovimiento = 'Ajuste'
            SET @SaldoResultante = @Cantidad;
        ELSE
            THROW 50004, 'Tipo de movimiento no válido.', 1;

        INSERT INTO dbo.MovimientosInventario (
            IdEmpresa, Referencia, TipoMovimiento, IdProducto,
            BodegaOrigen, BodegaDestino, Cantidad, SaldoAnterior, SaldoResultante,
            LoteVencimiento, Motivo, RutaEvidencia, IdUsuarioAutor, Estado
        )
        VALUES (
            @IdEmpresa, @Referencia, @TipoMovimiento, @IdProducto,
            @BodegaOrigen, @BodegaDestino, @Cantidad, @SaldoAnterior, @SaldoResultante,
            @LoteVencimiento, @Motivo, @RutaEvidencia, @IdUsuarioAutor, 'APLICADO'
        );

        UPDATE dbo.Producto
        SET StockDisponible = @SaldoResultante
        WHERE IdProducto = @IdProducto;

        COMMIT TRAN;
        SELECT SCOPE_IDENTITY() AS IdMovimiento, @SaldoAnterior AS SaldoAnterior, @SaldoResultante AS SaldoResultante;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_anularMovimientoContraAsiento
    @IdMovimiento   INT,
    @IdUsuarioAutor INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRAN;

        DECLARE @IdEmpresa INT, @Referencia VARCHAR(50), @Tipo VARCHAR(20),
                @IdProducto INT, @Cantidad INT, @Estado VARCHAR(20),
                @BodegaOrigen VARCHAR(100), @BodegaDestino VARCHAR(100),
                @SaldoAnteriorOrig INT, @SaldoActual INT, @NuevoSaldo INT;

        SELECT
            @IdEmpresa         = IdEmpresa,
            @Referencia        = Referencia,
            @Tipo              = TipoMovimiento,
            @IdProducto        = IdProducto,
            @Cantidad          = Cantidad,
            @Estado            = Estado,
            @BodegaOrigen      = BodegaOrigen,
            @BodegaDestino     = BodegaDestino,
            @SaldoAnteriorOrig = SaldoAnterior
        FROM dbo.MovimientosInventario WITH (UPDLOCK, ROWLOCK)
        WHERE IdMovimiento = @IdMovimiento;

        IF @IdEmpresa IS NULL
            THROW 50005, 'Movimiento no encontrado.', 1;

        IF @Estado = 'ANULADO'
            THROW 50005, 'El movimiento ya se encuentra anulado.', 1;

        SELECT @SaldoActual = StockDisponible
        FROM dbo.Producto WITH (UPDLOCK, ROWLOCK)
        WHERE IdProducto = @IdProducto;

        IF @Tipo = 'Entrada'
        BEGIN
            SET @NuevoSaldo = @SaldoActual - @Cantidad;
            IF @NuevoSaldo < 0
                THROW 50005, 'No se puede anular la entrada porque el stock quedaría negativo.', 1;
        END
        ELSE IF @Tipo = 'Salida'
            SET @NuevoSaldo = @SaldoActual + @Cantidad;
        ELSE IF @Tipo = 'Transferencia'
            SET @NuevoSaldo = @SaldoActual;
        ELSE
            SET @NuevoSaldo = @SaldoAnteriorOrig;

        UPDATE dbo.MovimientosInventario
        SET Estado = 'ANULADO'
        WHERE IdMovimiento = @IdMovimiento;

        INSERT INTO dbo.MovimientosInventario (
            IdEmpresa, Referencia, TipoMovimiento, IdProducto,
            BodegaOrigen, BodegaDestino, Cantidad, SaldoAnterior, SaldoResultante,
            Motivo, IdUsuarioAutor, Estado
        )
        VALUES (
            @IdEmpresa,
            'ANUL-' + @Referencia,
            CASE WHEN @Tipo = 'Entrada' THEN 'Salida'
                 WHEN @Tipo = 'Salida'  THEN 'Entrada'
                 ELSE @Tipo END,
            @IdProducto,
            @BodegaDestino,
            @BodegaOrigen,
            @Cantidad,
            @SaldoActual,
            @NuevoSaldo,
            'Contra-asiento por anulación de ' + @Referencia,
            @IdUsuarioAutor,
            'APLICADO'
        );

        UPDATE dbo.Producto
        SET StockDisponible = @NuevoSaldo
        WHERE IdProducto = @IdProducto;

        COMMIT TRAN;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRAN;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.sp_listarMovimientos
    @IdEmpresa      INT,
    @Buscar         VARCHAR(100) = NULL,
    @TipoMovimiento VARCHAR(20)  = NULL,
    @Bodega         VARCHAR(100) = NULL,
    @FechaInicio    DATE         = NULL,
    @FechaFin       DATE         = NULL
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        m.IdMovimiento, m.IdEmpresa, m.Referencia, m.FechaHora,
        m.TipoMovimiento, m.IdProducto, p.CodigoSKU, p.Nombre AS NombreProducto,
        m.BodegaOrigen, m.BodegaDestino, m.Cantidad,
        m.SaldoAnterior, m.SaldoResultante,
        m.LoteVencimiento, m.Motivo, m.RutaEvidencia,
        m.IdUsuarioAutor, u.Nombre AS NombreUsuarioAutor, m.Estado
    FROM dbo.MovimientosInventario m
    INNER JOIN dbo.Producto p ON m.IdProducto     = p.IdProducto
    INNER JOIN dbo.Usuario u  ON m.IdUsuarioAutor = u.IdUsuario
    WHERE m.IdEmpresa = @IdEmpresa
      AND (@TipoMovimiento IS NULL OR m.TipoMovimiento = @TipoMovimiento)
      AND (@Bodega IS NULL OR m.BodegaOrigen = @Bodega OR m.BodegaDestino = @Bodega)
      AND (@FechaInicio IS NULL OR CAST(m.FechaHora AS DATE) >= @FechaInicio)
      AND (@FechaFin    IS NULL OR CAST(m.FechaHora AS DATE) <= @FechaFin)
      AND (@Buscar IS NULL
           OR m.Referencia LIKE '%' + @Buscar + '%'
           OR p.Nombre     LIKE '%' + @Buscar + '%'
           OR p.CodigoSKU  LIKE '%' + @Buscar + '%')
    ORDER BY m.FechaHora DESC;
END
GO
