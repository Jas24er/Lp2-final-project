-- ============================================================================
-- Proyecto: stoNcksWeb (Sistema de Gestión de Inventario)
-- Script: 01_esquema_tablas.sql
-- Motor: Microsoft SQL Server
-- Descripción: Creación de la base de datos StoncksDB, sus 7 tablas
--              relacionales (5 base obligatorias + 2 adicionales),
--              restricciones de integridad e índices de consulta.
-- ============================================================================

IF DB_ID('StoncksDB') IS NULL
BEGIN
    CREATE DATABASE StoncksDB;
END
GO

USE StoncksDB;
GO

-- ----------------------------------------------------------------------------
-- 1. Tabla adicional: Empresa (soporte multiempresa)
-- ----------------------------------------------------------------------------
IF OBJECT_ID('dbo.Empresa', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Empresa (
        IdEmpresa     INT IDENTITY(1,1) NOT NULL,
        NombreEmpresa VARCHAR(150)      NOT NULL,
        Activo        BIT               NOT NULL CONSTRAINT DF_Empresa_Activo DEFAULT (1),
        FechaCreacion DATETIME          NOT NULL CONSTRAINT DF_Empresa_FechaCreacion DEFAULT (GETDATE()),
        CONSTRAINT PK_Empresa PRIMARY KEY CLUSTERED (IdEmpresa)
    );
END
GO

-- ----------------------------------------------------------------------------
-- 2. Tabla base obligatoria: Rol
-- ----------------------------------------------------------------------------
IF OBJECT_ID('dbo.Rol', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Rol (
        IdRol       INT IDENTITY(1,1) NOT NULL,
        Nombre      VARCHAR(50)       NOT NULL,
        Descripcion VARCHAR(200)      NULL,
        Activo      BIT               NOT NULL CONSTRAINT DF_Rol_Activo DEFAULT (1),
        CONSTRAINT PK_Rol PRIMARY KEY CLUSTERED (IdRol),
        CONSTRAINT UQ_Rol_Nombre UNIQUE (Nombre)
    );
END
GO

-- ----------------------------------------------------------------------------
-- 3. Tabla base obligatoria: Usuario
-- ----------------------------------------------------------------------------
IF OBJECT_ID('dbo.Usuario', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Usuario (
        IdUsuario          INT IDENTITY(1,1) NOT NULL,
        IdEmpresa          INT               NOT NULL,
        IdRol              INT               NOT NULL,
        Nombre             VARCHAR(100)      NOT NULL,
        Alias              VARCHAR(50)       NOT NULL,
        Correo             VARCHAR(100)      NOT NULL,
        Clave              VARCHAR(255)      NOT NULL, -- Hash BCrypt (nunca texto plano)
        Actividad          VARCHAR(100)      NOT NULL CONSTRAINT DF_Usuario_Actividad DEFAULT ('Registro inicial'),
        CodigoVerificacion VARCHAR(10)       NULL,
        FechaUltimoCodigo  DATETIME          NULL,
        ResetearClave      BIT               NOT NULL CONSTRAINT DF_Usuario_ResetearClave DEFAULT (0),
        Activo             BIT               NOT NULL CONSTRAINT DF_Usuario_Activo DEFAULT (1),
        FechaCreacion      DATETIME          NOT NULL CONSTRAINT DF_Usuario_FechaCreacion DEFAULT (GETDATE()),
        CONSTRAINT PK_Usuario PRIMARY KEY CLUSTERED (IdUsuario),
        CONSTRAINT UQ_Usuario_Alias UNIQUE (Alias),
        CONSTRAINT UQ_Usuario_Correo UNIQUE (Correo),
        CONSTRAINT FK_Usuario_Empresa FOREIGN KEY (IdEmpresa) REFERENCES dbo.Empresa(IdEmpresa),
        CONSTRAINT FK_Usuario_Rol FOREIGN KEY (IdRol) REFERENCES dbo.Rol(IdRol)
    );
END
GO

-- ----------------------------------------------------------------------------
-- 4. Tabla base obligatoria: UnidadMedida
-- ----------------------------------------------------------------------------
IF OBJECT_ID('dbo.UnidadMedida', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.UnidadMedida (
        IdUnidadMedida   INT IDENTITY(1,1) NOT NULL,
        Nombre           VARCHAR(50)       NOT NULL,
        Simbolo          VARCHAR(10)       NOT NULL,
        UnidadBase       VARCHAR(50)       NOT NULL,
        ValorEquivalente DECIMAL(18,4)     NOT NULL,
        Activo           BIT               NOT NULL CONSTRAINT DF_UnidadMedida_Activo DEFAULT (1),
        CONSTRAINT PK_UnidadMedida PRIMARY KEY CLUSTERED (IdUnidadMedida),
        CONSTRAINT UQ_UnidadMedida_Nombre UNIQUE (Nombre),
        CONSTRAINT CK_UnidadMedida_Valor CHECK (ValorEquivalente > 0)
    );
END
GO

-- ----------------------------------------------------------------------------
-- 5. Tabla base obligatoria: Categoria
-- ----------------------------------------------------------------------------
IF OBJECT_ID('dbo.Categoria', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Categoria (
        IdCategoria    INT IDENTITY(1,1) NOT NULL,
        Nombre         VARCHAR(100)      NOT NULL,
        Descripcion    VARCHAR(255)      NULL,
        IdUnidadMedida INT               NOT NULL,
        Activo         BIT               NOT NULL CONSTRAINT DF_Categoria_Activo DEFAULT (1),
        CONSTRAINT PK_Categoria PRIMARY KEY CLUSTERED (IdCategoria),
        CONSTRAINT UQ_Categoria_Nombre UNIQUE (Nombre),
        CONSTRAINT FK_Categoria_UnidadMedida FOREIGN KEY (IdUnidadMedida) REFERENCES dbo.UnidadMedida(IdUnidadMedida)
    );
END
GO

-- ----------------------------------------------------------------------------
-- 6. Tabla base obligatoria: Producto
-- ----------------------------------------------------------------------------
IF OBJECT_ID('dbo.Producto', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Producto (
        IdProducto      INT IDENTITY(1,1) NOT NULL,
        IdEmpresa       INT               NOT NULL,
        CodigoSKU       VARCHAR(50)       NOT NULL,
        Nombre          VARCHAR(100)      NOT NULL,
        Descripcion     VARCHAR(MAX)      NULL,
        IdCategoria     INT               NOT NULL,
        Precio          DECIMAL(18,2)     NOT NULL,
        StockInicial    INT               NOT NULL,
        StockDisponible INT               NOT NULL,
        StockMinimo     INT               NOT NULL,
        RutaImagen      VARCHAR(255)      NULL,
        Activo          BIT               NOT NULL CONSTRAINT DF_Producto_Activo DEFAULT (1),
        FechaCreacion   DATETIME          NOT NULL CONSTRAINT DF_Producto_FechaCreacion DEFAULT (GETDATE()),
        CONSTRAINT PK_Producto PRIMARY KEY CLUSTERED (IdProducto),
        CONSTRAINT UQ_Producto_Empresa_SKU UNIQUE (IdEmpresa, CodigoSKU),
        CONSTRAINT FK_Producto_Empresa FOREIGN KEY (IdEmpresa) REFERENCES dbo.Empresa(IdEmpresa),
        CONSTRAINT FK_Producto_Categoria FOREIGN KEY (IdCategoria) REFERENCES dbo.Categoria(IdCategoria),
        CONSTRAINT CK_Producto_Precio CHECK (Precio >= 0),
        CONSTRAINT CK_Producto_StockInicial CHECK (StockInicial >= 0),
        CONSTRAINT CK_Producto_StockDisponible CHECK (StockDisponible >= 0),
        CONSTRAINT CK_Producto_StockMinimo CHECK (StockMinimo >= 0)
    );
END
GO

-- ----------------------------------------------------------------------------
-- 7. Tabla adicional: MovimientosInventario
-- ----------------------------------------------------------------------------
IF OBJECT_ID('dbo.MovimientosInventario', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.MovimientosInventario (
        IdMovimiento    INT IDENTITY(1,1) NOT NULL,
        IdEmpresa       INT               NOT NULL,
        Referencia      VARCHAR(50)       NOT NULL,
        FechaHora       DATETIME          NOT NULL CONSTRAINT DF_Mov_FechaHora DEFAULT (GETDATE()),
        TipoMovimiento  VARCHAR(20)       NOT NULL,
        IdProducto      INT               NOT NULL,
        BodegaOrigen    VARCHAR(100)      NULL,
        BodegaDestino   VARCHAR(100)      NULL,
        Cantidad        INT               NOT NULL,
        SaldoAnterior   INT               NOT NULL,
        SaldoResultante INT               NOT NULL,
        LoteVencimiento VARCHAR(100)      NULL,
        Motivo          VARCHAR(255)      NULL,
        RutaEvidencia   VARCHAR(255)      NULL,
        IdUsuarioAutor  INT               NOT NULL,
        Estado          VARCHAR(20)       NOT NULL CONSTRAINT DF_Mov_Estado DEFAULT ('APLICADO'),
        CONSTRAINT PK_MovimientosInventario PRIMARY KEY CLUSTERED (IdMovimiento),
        CONSTRAINT UQ_Mov_Empresa_Referencia UNIQUE (IdEmpresa, Referencia),
        CONSTRAINT FK_Mov_Empresa FOREIGN KEY (IdEmpresa) REFERENCES dbo.Empresa(IdEmpresa),
        CONSTRAINT FK_Mov_Producto FOREIGN KEY (IdProducto) REFERENCES dbo.Producto(IdProducto),
        CONSTRAINT FK_Mov_Usuario FOREIGN KEY (IdUsuarioAutor) REFERENCES dbo.Usuario(IdUsuario),
        CONSTRAINT CK_Mov_Tipo CHECK (TipoMovimiento IN ('Entrada', 'Salida', 'Transferencia', 'Ajuste')),
        CONSTRAINT CK_Mov_Cantidad CHECK (Cantidad > 0),
        CONSTRAINT CK_Mov_Estado CHECK (Estado IN ('APLICADO', 'ANULADO'))
    );
END
GO

-- ----------------------------------------------------------------------------
-- Índices recomendados para optimizar búsquedas y filtros del Dashboard
-- ----------------------------------------------------------------------------
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Usuario_Empresa_Activo' AND object_id = OBJECT_ID('dbo.Usuario'))
    CREATE NONCLUSTERED INDEX IX_Usuario_Empresa_Activo ON dbo.Usuario (IdEmpresa, Activo);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Producto_Empresa_Categoria' AND object_id = OBJECT_ID('dbo.Producto'))
    CREATE NONCLUSTERED INDEX IX_Producto_Empresa_Categoria ON dbo.Producto (IdEmpresa, IdCategoria, Activo);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Movimientos_Empresa_Fecha' AND object_id = OBJECT_ID('dbo.MovimientosInventario'))
    CREATE NONCLUSTERED INDEX IX_Movimientos_Empresa_Fecha ON dbo.MovimientosInventario (IdEmpresa, FechaHora DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'IX_Movimientos_Producto' AND object_id = OBJECT_ID('dbo.MovimientosInventario'))
    CREATE NONCLUSTERED INDEX IX_Movimientos_Producto ON dbo.MovimientosInventario (IdProducto);
GO
