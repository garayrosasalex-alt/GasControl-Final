
const fs = require("node:fs");
const path = require("node:path");
const { generarHash } = require("./auth.cjs");

const rutaDB = path.join(__dirname, "..", "db.json");

async function protegerPasswords() {
  const datos = JSON.parse(
    fs.readFileSync(rutaDB, "utf8")
  );

  if (!Array.isArray(datos.usuarios)) {
    throw new Error("No se encontró la colección usuarios");
  }

  let modificados = 0;

  for (const usuario of datos.usuarios) {
    if (
      typeof usuario.passwordHash === "string" &&
      !usuario.password
    ) {
      continue;
    }

    if (
      typeof usuario.password !== "string" ||
      !usuario.password
    ) {
      throw new Error("Usuario sin contraseña válida");
    }

    usuario.passwordHash = await generarHash(
      usuario.password
    );

    delete usuario.password;

    modificados++;
  }

  const temporal = rutaDB + ".tmp";

  fs.writeFileSync(
    temporal,
    JSON.stringify(datos, null, 2),
    "utf8"
  );

  fs.renameSync(temporal, rutaDB);

  console.log("Contraseñas protegidas correctamente.");
  console.log("Usuarios actualizados:", modificados);
}

protegerPasswords().catch((error) => {
  console.error("Error:", error.message);
  process.exitCode = 1;
});
