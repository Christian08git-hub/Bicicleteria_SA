const crypto = require('crypto');
const nodemailer = require('nodemailer');
const argon2 = require('argon2');
const pool = require('../config/db');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

async function solicitarRecuperacion(req, res) {
  try {
    const correo = String(req.body?.correo || '')
      .trim()
      .toLowerCase();

    if (!correo) {
      return res.status(400).json({
        mensaje: 'El correo es obligatorio',
      });
    }

    const mensaje =
      'Si el correo está registrado, recibirás instrucciones de recuperación';

    // Comprobar configuración antes de generar el token.
    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASS ||
      !process.env.SMTP_FROM ||
      !process.env.FRONTEND_URL
    ) {
      throw new Error('Falta configurar SMTP o FRONTEND_URL');
    }

    // Buscar usuario activo con perfil de cliente.
    const [usuarios] = await pool.execute(
      `SELECT u.id_usuario, u.correo
       FROM usuario u
       INNER JOIN cliente c
         ON c.id_usuario = u.id_usuario
       WHERE LOWER(u.correo) = ?
         AND u.activo = 1
       LIMIT 1`,
      [correo],
    );

    // No revelar si el correo existe.
    if (usuarios.length === 0) {
      return res.status(200).json({ mensaje });
    }

    const usuario = usuarios[0];

    const token = crypto.randomBytes(32).toString('hex');

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const expiracion = new Date(Date.now() + 15 * 60 * 1000);

    const enlace =
      `${process.env.FRONTEND_URL.replace(/\/$/, '')}` +
      `/restablecer-password?token=${token}`;

    // Enviar el correo antes de guardar el token.
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: usuario.correo,
      subject: 'Recuperación de contraseña - Bicicletería S.A.',
      text: `Recibimos una solicitud para restablecer tu contraseña.

Abre este enlace:

${enlace}

El enlace vence en 15 minutos.

Si no solicitaste este cambio, ignora este mensaje.

Bicicletería S.A.`,
    });

    // Invalidar solicitudes anteriores.
    await pool.execute(
      `UPDATE recuperacion_password
       SET utilizado = 1
       WHERE usuario_id = ?
         AND utilizado = 0`,
      [usuario.id_usuario],
    );

    // Guardar únicamente el hash del token.
    await pool.execute(
      `INSERT INTO recuperacion_password
       (usuario_id, token_hash, fecha_expiracion)
       VALUES (?, ?, ?)`,
      [usuario.id_usuario, tokenHash, expiracion],
    );

    return res.status(200).json({ mensaje });
  } catch (error) {
    console.error('Error al solicitar recuperación:', error);

    return res.status(500).json({
      mensaje: 'Error al procesar la recuperación',
    });
  }
}

async function restablecerPassword(req, res) {
  const { token, nuevaPassword } = req.body || {};

  if (
    typeof token !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(token) ||
    typeof nuevaPassword !== 'string' ||
    nuevaPassword.length < 8 ||
    nuevaPassword.length > 128
  ) {
    return res.status(400).json({
      mensaje: 'Token o contraseña inválidos',
    });
  }

  let conexion;

  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    conexion = await pool.getConnection();

    await conexion.beginTransaction();

    const [registros] = await conexion.execute(
      `SELECT r.id, r.usuario_id
       FROM recuperacion_password r
       INNER JOIN usuario u
         ON u.id_usuario = r.usuario_id
       INNER JOIN cliente c
         ON c.id_usuario = u.id_usuario
       WHERE r.token_hash = ?
         AND r.utilizado = 0
         AND r.fecha_expiracion > NOW()
         AND u.activo = 1
       FOR UPDATE`,
      [tokenHash],
    );

    if (registros.length === 0) {
      await conexion.rollback();

      return res.status(400).json({
        mensaje: 'El enlace es inválido o ha expirado',
      });
    }

    const usuarioId = registros[0].usuario_id;

    const passwordHash = await argon2.hash(nuevaPassword, {
      type: argon2.argon2id,
    });

    const [resultado] = await conexion.execute(
      `UPDATE usuario
       SET password_hash = ?
       WHERE id_usuario = ?
         AND activo = 1`,
      [passwordHash, usuarioId],
    );

    if (resultado.affectedRows !== 1) {
      throw new Error('No se pudo actualizar la contraseña');
    }

    // Invalidar todos los tokens pendientes.
    await conexion.execute(
      `UPDATE recuperacion_password
       SET utilizado = 1
       WHERE usuario_id = ?
         AND utilizado = 0`,
      [usuarioId],
    );

    await conexion.commit();

    return res.status(200).json({
      mensaje: 'Contraseña actualizada correctamente',
    });
  } catch (error) {
    if (conexion) {
      await conexion.rollback();
    }

    console.error('Error al restablecer contraseña:', error);

    return res.status(500).json({
      mensaje: 'Error al restablecer la contraseña',
    });
  } finally {
    if (conexion) {
      conexion.release();
    }
  }
}

module.exports = {
  solicitarRecuperacion,
  restablecerPassword,
};
