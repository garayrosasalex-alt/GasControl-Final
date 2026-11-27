
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const DURACION_TOKEN = "8h";

function obtenerClaveSecreta() {
  const clave = process.env.JWT_SECRET;

  if (!clave || clave.length < 32) {
    throw new Error("JWT_SECRET no está configurada correctamente");
  }

  return clave;
}

// Generar hash de contraseña
async function generarHash(password) {
  return await bcrypt.hash(password, 12);
}

// Verificar contraseña
async function verificarPassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

// Generar token de autenticación
function generarToken(usuario) {
  return jwt.sign(
    {
      sub: String(usuario.id),
      usuario: usuario.usuario,
      rol: usuario.rol,
    },
    obtenerClaveSecreta(),
    {
      algorithm: "HS256",
      expiresIn: DURACION_TOKEN,
      issuer: "gascontrol",
      audience: "gascontrol-api",
    }
  );
}

// Middleware de autenticación
function verificarToken(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      mensaje: "Acceso no autorizado",
    });
  }

  const token = authorization.slice(7);

  try {
    const datos = jwt.verify(token, obtenerClaveSecreta(), {
      algorithms: ["HS256"],
      issuer: "gascontrol",
      audience: "gascontrol-api",
    });

    req.usuario = datos;

    next();
  } catch (error) {
    return res.status(401).json({
      mensaje: "Sesión inválida o expirada",
    });
  }
}

// Middleware de autorización por roles
function verificarRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({
        mensaje: "Usuario no autenticado",
      });
    }

    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        mensaje: "No tienes permisos para realizar esta operación",
      });
    }

    next();
  };
}

module.exports = {
  generarHash,
  verificarPassword,
  generarToken,
  verificarToken,
  verificarRol,
};
