from pathlib import Path

from comercio_agentico.agente.defensa import CLASIFICADORES, REVISIONES_CLASIFICADOR
from comercio_agentico.emparejamiento import MODELO_EMBEDDINGS

DOCKERFILE = (Path(__file__).resolve().parents[1] / "Dockerfile").read_text(encoding="utf-8")


def test_la_imagen_descarga_los_modelos_que_usa_el_agente():
    """La imagen corre sin acceso al Hub (HF_HUB_OFFLINE): cada modelo debe venir horneado."""
    for modelo in [MODELO_EMBEDDINGS, *CLASIFICADORES]:
        assert f"'{modelo}'" in DOCKERFILE, modelo
    assert "HF_HUB_OFFLINE=1" in DOCKERFILE


def test_la_imagen_descarga_la_revision_fijada_del_clasificador():
    """La imagen debe traer los mismos pesos con los que se midió C2 (D157)."""
    for modelo, revision in REVISIONES_CLASIFICADOR.items():
        assert f"('{modelo}', '{revision}')" in DOCKERFILE
