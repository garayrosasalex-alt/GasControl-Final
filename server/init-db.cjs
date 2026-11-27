
const fs = require("node:fs");
const path = require("node:path");

require("dotenv").config({
  path: path.join(__dirname, "..", ".env.server")
});

const { generarHash } = require("./auth.cjs");

const rutaDB = path.resolve(
  process.env.DB_PATH ||
  path.join(__dirname, "..", "db.json")
);

const rutaPlantilla = path.join(
  __dirname,
  "..",
  "db.example.json"
);

function validarPassword(password, nombre) {
  if (
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw new Error(
      `${nombre} debe tener al menos 12 caracteres y máximo 72 bytes.`
    );
  }
}

async function inicializarDB() {
  // Evitar sobrescribir una base de datos existente
  if (fs.existsSync(rutaDB)) {
    console.log("La base de datos ya existe.");
    console.log("No se realizaron modificaciones.");
    return;
  }

  if (!fs.existsSync(rutaPlantilla)) {
    throw new Error("No se encontró db.example.json");
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  const operadorPassword = process.env.OPERADOR_PASSWORD;

  validarPassword(adminPassword, "ADMIN_PASSWORD");
  validarPassword(operadorPassword, "OPERADOR_PASSWORD");

  if (adminPassword === operadorPassword) {
    throw new Error(
      "Las contraseñas de los usuarios deben ser diferentes."
    );
  }

  const datos = JSON.parse(
    fs.readFileSync(rutaPlantilla, "utf8")
  );

  datos.usuarios = [
    {
      id: 1,
      usuario: "admin",
      nombre: "Administrador",
      rol: "administrador",
      passwordHash: await generarHash(adminPassword)
    },
    {
      id: 2,
      usuario: "operador",
      nombre: "Operador de ventas",
      rol: "operador",
      passwordHash: await generarHash(operadorPassword)
    }
  ];

  fs.mkdirSync(path.dirname(rutaDB), {
    recursive: true
  });

  fs.writeFileSync(
    rutaDB,
    JSON.stringify(datos, null, 2),
    {
      encoding: "utf8",
      flag: "wx",
      mode: 0o600
    }
  );

  console.log("--------------------------------");
  console.log("GasControl - Base de datos");
  console.log("--------------------------------");
  console.log("Base de datos inicializada.");
  console.log("Usuario administrador creado.");
  console.log("Usuario operador creado.");
  console.log("Contraseñas protegidas con bcrypt.");
  console.log("--------------------------------");
}

inicializarDB().catch((error) => {
  console.error("Error:", error.message);
  process.exitCode = 1;
});
