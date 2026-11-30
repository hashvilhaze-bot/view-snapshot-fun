// Prepare a reviewable transaction on stdout. This script never connects to a database.
const fs = require("node:fs");
const ts = require("typescript");
require.extensions[".ts"] = (mod, file) =>
  mod._compile(
    ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText,
    file,
  );
async function prepare() {
  const records = await require("./content-originals.ts").originals(require("./page-intros.json"));
  if (records.length !== 42 || new Set(records.map((r) => r.doc.path)).size !== records.length)
    throw Error("Unexpected source inventory");
  const literal = (value) => "'" + value.replaceAll("'", "''") + "'";
  return [
    "begin;",
    "set local standard_conforming_strings=on;",
    ...records.map(
      ({ kind, doc }) =>
        "select site_content_private.import_library_original(" +
        literal(kind) +
        "," +
        literal(JSON.stringify(doc)) +
        "::jsonb);",
    ),
    "commit;",
  ].join("\n");
}
module.exports = { prepare };
if (require.main === module)
  prepare()
    .then((sql) => process.stdout.write(sql + "\n"))
    .catch((e) => {
      console.error(e.message);
      process.exitCode = 1;
    });
