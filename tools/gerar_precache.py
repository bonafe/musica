#!/usr/bin/env python3
"""Gera src/html/precache.json, a lista do que o service worker guarda para o app funcionar offline.

Adaptado de ultima-agora/tools/gerar_precache.py. A lista nunca é escrita à mão.

    tools/gerar_precache.py            reescreve precache.json
    tools/gerar_precache.py --check    falha se estiver desatualizado ou se o app importar algo fora de src/html
"""
import hashlib
import json
import re
import sys
from pathlib import Path

APP = Path(__file__).resolve().parent.parent / "src" / "html"
SAIDA = APP / "precache.json"
EXTENSOES = {".js", ".html", ".css", ".json", ".svg", ".png"}
EXCLUIR = {"precache.json", "sw.js"}
IMPORTACAO = re.compile(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}/[^'"]+)['"]""")


def listar():
    return sorted(p for p in APP.rglob("*") if p.is_file() and p.suffix in EXTENSOES and p.name not in EXCLUIR)


def gerar():
    arquivos = listar()
    resumo = hashlib.sha256()
    for arquivo in arquivos:
        resumo.update(arquivo.relative_to(APP).as_posix().encode())
        resumo.update(hashlib.sha256(arquivo.read_bytes()).digest())
    # "./" é o endereço pedido ao abrir o app; sem ele, recarregar offline não acharia nada
    return {"version": resumo.hexdigest()[:16], "files": ["./"] + [a.relative_to(APP).as_posix() for a in arquivos]}


def importacoes_quebradas():
    problemas = []
    for arquivo in (a for a in listar() if a.suffix == ".js"):
        for destino in IMPORTACAO.findall(arquivo.read_text(encoding="utf-8")):
            alvo = (arquivo.parent / destino).resolve()
            if not alvo.is_file() or not alvo.is_relative_to(APP):
                problemas.append(f"{arquivo.relative_to(APP)} importa {destino}, que não está no app publicado")
    return problemas


def main():
    texto = json.dumps(gerar(), indent=1, ensure_ascii=False) + "\n"
    if "--check" not in sys.argv:
        SAIDA.write_text(texto, encoding="utf-8")
        print(f"precache.json: {len(json.loads(texto)['files'])} arquivos")
        return 0
    problemas = importacoes_quebradas()
    if not SAIDA.exists() or SAIDA.read_text(encoding="utf-8") != texto:
        problemas.append("precache.json desatualizado: rode tools/gerar_precache.py")
    print("\n".join(problemas) if problemas else "precache.json em dia", file=sys.stderr if problemas else sys.stdout)
    return 1 if problemas else 0


if __name__ == "__main__":
    sys.exit(main())
