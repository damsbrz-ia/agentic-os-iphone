import ts from "typescript";
import { readFileSync, readdirSync } from "node:fs";
let total = 0;
console.log(
  "# Inventaire des commandes\n\nContrôle statique des modèles JSX. Une boucle peut créer plusieurs instances. Le lien vers un gestionnaire ou un formulaire ne prouve pas l’exécution sur iPhone.\n\n| Emplacement | Commande ou expression | Liaison |\n|---|---|---|",
);
for (const file of readdirSync(".")
  .filter((f) => f.endsWith(".tsx"))
  .sort()) {
  const ast = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  function walk(node, form = false) {
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = ts.isJsxElement(node) ? node.openingElement : node;
      const name = tag.tagName.getText(ast);
      const attrs = new Map(
        tag.attributes.properties
          .filter(ts.isJsxAttribute)
          .map((a) => [a.name.getText(ast), a.initializer?.getText(ast)]),
      );
      if (name === "form") form = !!attrs.get("onSubmit");
      if (
        ["input", "button", "textarea", "select", "summary", "a"].includes(name)
      ) {
        const label =
          attrs.get("aria-label") ||
          attrs.get("placeholder") ||
          (ts.isJsxElement(node) &&
            node.children.map((c) => c.getText(ast)).join(" ")) ||
          name;
        const handler =
          ["onChange", "onClick", "onInput", "href", "readOnly"].find((k) =>
            attrs.has(k),
          ) ||
          (name === "summary"
            ? "details"
            : name === "button" && form && attrs.get("type") !== '"button"'
              ? "onSubmit"
              : "à vérifier");
        total++;
        console.log(
          "| " +
            file +
            " L" +
            (ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1) +
            " | " +
            label.replace(/\s+/g, " ").replace(/[|<>]/g, " ").slice(0, 68) +
            " | " +
            handler +
            " |",
        );
        if (handler === "à vérifier") process.exitCode = 1;
      }
    }
    ts.forEachChild(node, (c) => walk(c, form));
  }
  walk(ast);
}
console.log("\n" + total + " modèles de commandes.");
