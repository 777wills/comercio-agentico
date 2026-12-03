"""Exporta la presentación a PDF con el modo de impresión de Reveal.js (D154).

Uso: python presentacion/exportar_pdf.py <url_base> <salida.pdf>
La URL base sirve la raíz del repositorio (los diagramas están en docs/arquitectura/).
"""

import asyncio
import sys

from playwright.async_api import async_playwright


async def exportar(url_base: str, salida: str) -> None:
    async with async_playwright() as p:
        navegador = await p.chromium.launch()
        pagina = await navegador.new_page(viewport={"width": 1280, "height": 720})
        await pagina.goto(f"{url_base}/presentacion/index.html?print-pdf")
        await pagina.wait_for_function("window.Reveal && window.Reveal.isReady()")
        await pagina.wait_for_timeout(1500)  # fuentes y SVG
        await pagina.pdf(path=salida, prefer_css_page_size=True, print_background=True)
        await navegador.close()


if __name__ == "__main__":
    asyncio.run(exportar(sys.argv[1], sys.argv[2]))
