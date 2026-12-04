-- ============================================================
-- BICICLETERIA S.A.
-- Base de datos inicial - MariaDB 10.4+
-- ADVERTENCIA: este script elimina la base bicicleteria existente.
-- ============================================================

DROP DATABASE IF EXISTS bicicleteria;

CREATE DATABASE bicicleteria
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bicicleteria;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- 1. USUARIOS, ROLES Y PERFILES
-- ============================================================

CREATE TABLE rol (
    id_rol INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(30) NOT NULL,
    descripcion VARCHAR(150) NULL,
    CONSTRAINT uq_rol_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE usuario (
    id_usuario INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    correo VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    telefono VARCHAR(25) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    id_rol INT UNSIGNED NOT NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_usuario_correo UNIQUE (correo),
    CONSTRAINT chk_usuario_activo CHECK (activo IN (0, 1)),
    CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol)
        REFERENCES rol(id_rol)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE cliente (
    id_cliente INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT UNSIGNED NOT NULL,
    direccion VARCHAR(180) NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_cliente_usuario UNIQUE (id_usuario),
    CONSTRAINT fk_cliente_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE cargo (
    id_cargo INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL,
    descripcion VARCHAR(150) NULL,
    valor_hora DECIMAL(12,2) NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_cargo_nombre UNIQUE (nombre),
    CONSTRAINT chk_cargo_valor_hora CHECK (valor_hora >= 0),
    CONSTRAINT chk_cargo_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE empleado (
    id_empleado INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_usuario INT UNSIGNED NOT NULL,
    id_cargo INT UNSIGNED NOT NULL,
    fecha_ingreso DATE NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_empleado_usuario UNIQUE (id_usuario),
    CONSTRAINT fk_empleado_usuario FOREIGN KEY (id_usuario)
        REFERENCES usuario(id_usuario)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_empleado_cargo FOREIGN KEY (id_cargo)
        REFERENCES cargo(id_cargo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_empleado_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE registro_horas (
    id_registro INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_empleado INT UNSIGNED NOT NULL,
    fecha DATE NOT NULL,
    horas_trabajadas DECIMAL(5,2) NOT NULL,
    valor_hora_aplicado DECIMAL(12,2) NOT NULL,
    observaciones VARCHAR(250) NULL,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_registro_horas CHECK (horas_trabajadas > 0),
    CONSTRAINT chk_registro_valor CHECK (valor_hora_aplicado >= 0),
    CONSTRAINT fk_registro_empleado FOREIGN KEY (id_empleado)
        REFERENCES empleado(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_registro_empleado_fecha (id_empleado, fecha)
) ENGINE=InnoDB;

-- ============================================================
-- 2. CATEGORIAS, PROVEEDORES E INVENTARIO
-- ============================================================

CREATE TABLE categoria (
    id_categoria INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL,
    descripcion VARCHAR(180) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_categoria_nombre UNIQUE (nombre),
    CONSTRAINT chk_categoria_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE proveedor (
    id_proveedor INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(25) NULL,
    correo VARCHAR(150) NULL,
    direccion VARCHAR(180) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_proveedor_activo CHECK (activo IN (0, 1)),
    INDEX idx_proveedor_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE producto (
    id_producto INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT NULL,
    precio DECIMAL(12,2) NOT NULL,
    imagen VARCHAR(255) NULL,
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    stock_minimo INT UNSIGNED NOT NULL DEFAULT 0,
    id_categoria INT UNSIGNED NOT NULL,
    id_proveedor INT UNSIGNED NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_producto_precio CHECK (precio > 0),
    CONSTRAINT chk_producto_activo CHECK (activo IN (0, 1)),
    CONSTRAINT fk_producto_categoria FOREIGN KEY (id_categoria)
        REFERENCES categoria(id_categoria)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_producto_proveedor FOREIGN KEY (id_proveedor)
        REFERENCES proveedor(id_proveedor)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_producto_categoria (id_categoria),
    INDEX idx_producto_nombre (nombre),
    INDEX idx_producto_stock (stock, stock_minimo)
) ENGINE=InnoDB;

-- Entradas de inventario provenientes de proveedores.
CREATE TABLE suministro (
    id_suministro INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_proveedor INT UNSIGNED NOT NULL,
    id_empleado INT UNSIGNED NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observaciones VARCHAR(250) NULL,
    CONSTRAINT fk_suministro_proveedor FOREIGN KEY (id_proveedor)
        REFERENCES proveedor(id_proveedor)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_suministro_empleado FOREIGN KEY (id_empleado)
        REFERENCES empleado(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_suministro_fecha (fecha)
) ENGINE=InnoDB;

CREATE TABLE detalle_suministro (
    id_det_sumin INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_suministro INT UNSIGNED NOT NULL,
    id_producto INT UNSIGNED NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    costo_unitario DECIMAL(12,2) NOT NULL,
    CONSTRAINT chk_suministro_cantidad CHECK (cantidad > 0),
    CONSTRAINT chk_suministro_costo CHECK (costo_unitario >= 0),
    CONSTRAINT fk_det_suministro_cabecera FOREIGN KEY (id_suministro)
        REFERENCES suministro(id_suministro)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_det_suministro_producto FOREIGN KEY (id_producto)
        REFERENCES producto(id_producto)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_det_suministro_producto (id_producto)
) ENGINE=InnoDB;

-- ============================================================
-- 3. VENTAS
-- ============================================================

CREATE TABLE venta (
    id_venta INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    metodo_pago ENUM('Efectivo', 'Tarjeta', 'Transferencia') NOT NULL,
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    id_cliente INT UNSIGNED NULL,
    id_empleado INT UNSIGNED NOT NULL,
    observaciones VARCHAR(250) NULL,
    CONSTRAINT chk_venta_total CHECK (total >= 0),
    CONSTRAINT fk_venta_cliente FOREIGN KEY (id_cliente)
        REFERENCES cliente(id_cliente)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_venta_empleado FOREIGN KEY (id_empleado)
        REFERENCES empleado(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_venta_fecha (fecha),
    INDEX idx_venta_cliente (id_cliente)
) ENGINE=InnoDB;

CREATE TABLE detalle_venta (
    id_det_venta INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_venta INT UNSIGNED NOT NULL,
    id_producto INT UNSIGNED NOT NULL,
    cantidad INT UNSIGNED NOT NULL,
    precio_unitario DECIMAL(12,2) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL,
    CONSTRAINT chk_det_venta_cantidad CHECK (cantidad > 0),
    CONSTRAINT chk_det_venta_precio CHECK (precio_unitario > 0),
    CONSTRAINT chk_det_venta_subtotal CHECK (subtotal >= 0),
    CONSTRAINT fk_det_venta_venta FOREIGN KEY (id_venta)
        REFERENCES venta(id_venta)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_det_venta_producto FOREIGN KEY (id_producto)
        REFERENCES producto(id_producto)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_det_venta_producto (id_producto)
) ENGINE=InnoDB;

-- ============================================================
-- 4. CATALOGO DE SERVICIOS Y ORDENES DE REPARACION
-- ============================================================

CREATE TABLE servicio (
    id_servicio INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion VARCHAR(250) NULL,
    precio_base DECIMAL(12,2) NOT NULL DEFAULT 0,
    tiempo_estimado VARCHAR(80) NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT uq_servicio_nombre UNIQUE (nombre),
    CONSTRAINT chk_servicio_precio CHECK (precio_base >= 0),
    CONSTRAINT chk_servicio_activo CHECK (activo IN (0, 1))
) ENGINE=InnoDB;

CREATE TABLE orden_servicio (
    id_orden_servicio INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_cliente INT UNSIGNED NOT NULL,
    id_empleado INT UNSIGNED NULL,
    descripcion_bicicleta VARCHAR(180) NULL,
    descripcion_problema TEXT NOT NULL,
    fecha_solicitud DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_aceptacion DATETIME NULL,
    fecha_inicio DATETIME NULL,
    fecha_finalizacion DATETIME NULL,
    fecha_entrega DATETIME NULL,
    costo_estimado DECIMAL(12,2) NULL,
    presupuesto_aceptado TINYINT(1) NOT NULL DEFAULT 0,
    estado ENUM(
        'Solicitada',
        'Pendiente de aprobacion',
        'Aprobada',
        'En proceso',
        'Finalizada',
        'Entregada',
        'Cancelada'
    ) NOT NULL DEFAULT 'Solicitada',
    observaciones VARCHAR(500) NULL,
    CONSTRAINT chk_orden_costo CHECK (
        costo_estimado IS NULL OR costo_estimado >= 0
    ),
    CONSTRAINT chk_orden_aceptacion CHECK (
        (presupuesto_aceptado = 0 AND fecha_aceptacion IS NULL)
        OR
        (presupuesto_aceptado = 1 AND fecha_aceptacion IS NOT NULL
         AND costo_estimado IS NOT NULL)
    ),
    CONSTRAINT chk_orden_fechas CHECK (
        (fecha_finalizacion IS NULL OR fecha_inicio IS NOT NULL)
        AND (fecha_entrega IS NULL OR fecha_finalizacion IS NOT NULL)
    ),
    CONSTRAINT fk_orden_cliente FOREIGN KEY (id_cliente)
        REFERENCES cliente(id_cliente)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_orden_empleado FOREIGN KEY (id_empleado)
        REFERENCES empleado(id_empleado)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_orden_cliente (id_cliente),
    INDEX idx_orden_estado (estado),
    INDEX idx_orden_fecha (fecha_solicitud)
) ENGINE=InnoDB;

CREATE TABLE detalle_orden_servicio (
    id_det_orden INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    id_orden_servicio INT UNSIGNED NOT NULL,
    id_servicio INT UNSIGNED NOT NULL,
    cantidad INT UNSIGNED NOT NULL DEFAULT 1,
    precio_unitario DECIMAL(12,2) NOT NULL,
    observaciones VARCHAR(250) NULL,
    CONSTRAINT chk_det_orden_cantidad CHECK (cantidad > 0),
    CONSTRAINT chk_det_orden_precio CHECK (precio_unitario >= 0),
    CONSTRAINT fk_det_orden_orden FOREIGN KEY (id_orden_servicio)
        REFERENCES orden_servicio(id_orden_servicio)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_det_orden_servicio FOREIGN KEY (id_servicio)
        REFERENCES servicio(id_servicio)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_det_orden_servicio (id_servicio)
) ENGINE=InnoDB;

-- ============================================================
-- 5. VISTAS DE INVENTARIO
-- ============================================================

CREATE VIEW vw_inventario AS
SELECT
    p.id_producto,
    p.nombre,
    p.descripcion,
    p.precio,
    p.stock,
    p.stock_minimo,
    c.id_categoria,
    c.nombre AS categoria,
    p.activo,
    CASE
        WHEN p.stock = 0 THEN 'No disponible'
        ELSE 'Disponible'
    END AS disponibilidad,
    CASE
        WHEN p.stock < p.stock_minimo THEN 'Stock bajo'
        ELSE 'Stock normal'
    END AS alerta_stock
FROM producto p
INNER JOIN categoria c ON c.id_categoria = p.id_categoria;

CREATE VIEW vw_alertas_stock AS
SELECT
    id_producto,
    nombre,
    stock,
    stock_minimo,
    alerta_stock
FROM vw_inventario
WHERE activo = 1
  AND stock < stock_minimo;

-- ============================================================
-- 6. TRIGGERS DE PROTECCION
-- ============================================================

DELIMITER //

-- No permite registrar un producto en una categoria inactiva.
CREATE TRIGGER trg_producto_categoria_insert
BEFORE INSERT ON producto
FOR EACH ROW
BEGIN
    DECLARE categoria_activa TINYINT DEFAULT 0;

    SELECT activo INTO categoria_activa
    FROM categoria
    WHERE id_categoria = NEW.id_categoria;

    IF categoria_activa <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'No se puede registrar el producto: la categoria esta inhabilitada';
    END IF;
END//

-- Solo valida la categoria si se cambia a otra.
-- Esto permite actualizar stock de productos cuya categoria fue inhabilitada.
CREATE TRIGGER trg_producto_categoria_update
BEFORE UPDATE ON producto
FOR EACH ROW
BEGIN
    DECLARE categoria_activa TINYINT DEFAULT 0;

    IF NEW.id_categoria <> OLD.id_categoria THEN
        SELECT activo INTO categoria_activa
        FROM categoria
        WHERE id_categoria = NEW.id_categoria;

        IF categoria_activa <> 1 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'No se puede asignar una categoria inhabilitada';
        END IF;
    END IF;
END//

-- Impide la eliminacion fisica de productos.
CREATE TRIGGER trg_producto_no_delete
BEFORE DELETE ON producto
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Los productos no se eliminan; deben inhabilitarse';
END//

-- Impide la eliminacion fisica de categorias.
CREATE TRIGGER trg_categoria_no_delete
BEFORE DELETE ON categoria
FOR EACH ROW
BEGIN
    SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Las categorias no se eliminan; deben inhabilitarse';
END//

-- No permite iniciar una reparacion sin presupuesto aceptado.
CREATE TRIGGER trg_orden_validar_inicio
BEFORE UPDATE ON orden_servicio
FOR EACH ROW
BEGIN
    IF NEW.estado = 'En proceso'
       AND OLD.estado <> 'En proceso'
       AND NEW.presupuesto_aceptado <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'El cliente debe aceptar el presupuesto antes de iniciar la reparacion';
    END IF;

    IF NEW.estado = 'Entregada'
       AND OLD.estado <> 'Entregada'
       AND OLD.estado <> 'Finalizada' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'La reparacion debe estar finalizada antes de marcarse como entregada';
    END IF;

    IF NEW.estado = 'Entregada'
       AND NEW.fecha_finalizacion IS NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'No se puede entregar una reparacion que no ha sido finalizada';
    END IF;
END//

DELIMITER ;

-- ============================================================
-- 7. DATOS INICIALES DE REFERENCIA
-- No se crean usuarios con contrasenas en texto plano.
-- El administrador inicial se creara desde el script Node.js
-- usando Argon2id y el hash se almacenara en usuario.password_hash.
-- ============================================================

INSERT INTO rol (nombre, descripcion) VALUES
('administrador', 'Acceso administrativo al sistema'),
('empleado', 'Acceso operativo para empleados'),
('cliente', 'Acceso de clientes al sistema');

INSERT INTO categoria (nombre, descripcion) VALUES
('Bicicletas', 'Bicicletas completas'),
('Repuestos', 'Repuestos y componentes para bicicletas'),
('Accesorios', 'Accesorios y complementos');

INSERT INTO cargo (nombre, descripcion, valor_hora) VALUES
('Mecanico', 'Mantenimiento y reparacion de bicicletas', 0.00),
('Auxiliar', 'Apoyo en labores de la bicicleteria', 0.00);

INSERT INTO servicio (nombre, descripcion, precio_base, tiempo_estimado) VALUES
('Mantenimiento general', 'Revision y mantenimiento general de bicicleta', 0.00, 'Por definir'),
('Ajuste de frenos', 'Revision y ajuste del sistema de frenos', 0.00, 'Por definir'),
('Reparacion de llanta', 'Revision y reparacion de llanta', 0.00, 'Por definir');

-- ============================================================
-- FIN DEL SCRIPT
-- ============================================================
