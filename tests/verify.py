import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

REQUIRED_FILES = [
    "index.html",
    "vercel.json",
    "css/memo.css",
    "js/sm2.js",
    "js/storage.js",
    "js/csv-io.js",
    "js/app.js",
    "README.md",
    "LICENSE",
    ".gitignore",
]

FORBIDDEN_PATTERNS = [
    r"\.innerHTML\b",
    r"\.outerHTML\b",
    r"\.insertAdjacentHTML\b",
    r"\beval\s*\(",
    r"new\s+Function\s*\(",
    r"document\.write\s*\(",
    r"javascript:",
    r"http://",
]


def check_files_exist():
    for rel in REQUIRED_FILES:
        assert (ROOT / rel).is_file(), f"Arquivo ausente: {rel}"


def check_vercel_headers():
    data = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    headers = data["headers"][0]["headers"]
    keys = {h["key"] for h in headers}
    for expected in [
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
        "Cross-Origin-Resource-Policy",
    ]:
        assert expected in keys, f"Header ausente em vercel.json: {expected}"


def check_html_csp_and_refs():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    assert not re.search(r"<script(?![^>]*\bsrc=)[^>]*>", html, re.I), "Script inline encontrado"
    assert not re.search(r"\bon[a-z]+\s*=", html, re.I), "Handler inline on*= encontrado"
    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    assert refs, "Nenhuma referencia local encontrada"
    for ref in refs:
        assert (ROOT / ref).is_file(), f"Referencia local quebrada: {ref}"


def check_security_patterns():
    for path in ROOT.rglob("*"):
        if path.suffix in {".html", ".js", ".css"}:
            text = path.read_text(encoding="utf-8").replace("http://www.w3.org/2000/svg", "")
            for pat in FORBIDDEN_PATTERNS:
                assert not re.search(pat, text), f"Padrao proibido {pat} em {path.relative_to(ROOT)}"


def check_sm2_formula():
    sm2 = (ROOT / "js/sm2.js").read_text(encoding="utf-8")
    assert "MIN_EF = 1.3" in sm2, "Piso de EF 1.3 ausente"
    assert "Math.max(MIN_EF" in sm2, "Limite inferior de EF ausente"
    assert "0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)" in sm2, "Formula SM-2 ausente"


def check_csv_neutralization():
    io_js = (ROOT / "js/csv-io.js").read_text(encoding="utf-8")
    assert "/^[=+\\-@]/" in io_js, "Neutralizacao CSV ausente"
    assert "MAX_IMPORT_BYTES" in io_js, "Limite de tamanho de importacao ausente"


def check_seed_decks():
    storage = (ROOT / "js/storage.js").read_text(encoding="utf-8")
    assert "deck_ingles" in storage and "deck_financas" in storage, "Baralhos iniciais ausentes"


def check_readme_no_emoji():
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    assert "vercel.json" in readme, "README deve mencionar vercel.json"
    assert not re.search(r"[\U0001F300-\U0001FAFF]", readme), "Emoji encontrado no README"


def check_no_todo_markers():
    for path in ROOT.rglob("*"):
        if path.suffix in {".html", ".js", ".css", ".md"}:
            text = path.read_text(encoding="utf-8")
            assert not re.search(r"\b(TODO|FIXME|XXX)\b", text), f"Marcador pendente em {path.name}"


def check_svg_chart():
    app = (ROOT / "js/app.js").read_text(encoding="utf-8")
    assert "createElementNS" in app and "SVG_NS" in app, "Grafico SVG seguro ausente"


def check_keyboard_shortcuts():
    app = (ROOT / "js/app.js").read_text(encoding="utf-8")
    assert '"Space"' in app and '["1", "2", "3", "4"]' in app, "Atalhos de revisao ausentes"


def check_license_and_gitignore():
    lic = (ROOT / "LICENSE").read_text(encoding="utf-8")
    assert "MIT License" in lic and "2026 Carlos" in lic, "LICENSE invalida"
    gi = (ROOT / ".gitignore").read_text(encoding="utf-8")
    assert "__pycache__/" in gi, ".gitignore incompleto"


CHECKS = [
    check_files_exist,
    check_vercel_headers,
    check_html_csp_and_refs,
    check_security_patterns,
    check_sm2_formula,
    check_csv_neutralization,
    check_seed_decks,
    check_readme_no_emoji,
    check_no_todo_markers,
    check_svg_chart,
    check_keyboard_shortcuts,
    check_license_and_gitignore,
]


def main():
    for fn in CHECKS:
        fn()
        print(f"OK: {fn.__name__}")
    print(f"\n{len(CHECKS)} verificacoes aprovadas.")


if __name__ == "__main__":
    main()
