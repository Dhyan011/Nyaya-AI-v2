"""OCR service tests that do not require native Tesseract binaries."""
import sys
from types import SimpleNamespace

from app.services.ocr_service import OCRService


def test_pdf_uses_embedded_text_without_starting_ocr(tmp_path, monkeypatch):
    path = tmp_path / "text.pdf"
    path.write_bytes(b"%PDF-test")

    class Pdf:
        def __enter__(self):
            return [SimpleNamespace(get_text=lambda _: "A sufficiently long embedded legal document text.")]

        def __exit__(self, *_):
            return False

    monkeypatch.setitem(sys.modules, "fitz", SimpleNamespace(open=lambda _: Pdf()))
    monkeypatch.delitem(sys.modules, "pytesseract", raising=False)
    assert OCRService().extract_text(str(path)) == "A sufficiently long embedded legal document text."


def test_scanned_pdf_page_is_sent_to_tesseract(tmp_path, monkeypatch):
    path = tmp_path / "scan.pdf"
    path.write_bytes(b"%PDF-test")

    class Page:
        def get_text(self, _):
            return ""

        def get_pixmap(self, **_):
            return SimpleNamespace(tobytes=lambda _: b"png-bytes")

    class Pdf:
        def __enter__(self):
            return [Page()]

        def __exit__(self, *_):
            return False

    class Image:
        def __enter__(self):
            return self

        def __exit__(self, *_):
            return False

    monkeypatch.setitem(sys.modules, "fitz", SimpleNamespace(open=lambda _: Pdf(), Matrix=lambda *_: object()))
    monkeypatch.setitem(sys.modules, "pytesseract", SimpleNamespace(image_to_string=lambda image, lang: "Scanned document text.",))
    monkeypatch.setitem(sys.modules, "PIL", SimpleNamespace(Image=SimpleNamespace(open=lambda _: Image())))

    assert OCRService().extract_text(str(path)) == "Scanned document text."
