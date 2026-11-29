"""Extract native PDF text first, then OCR scanned pages with Tesseract."""
from io import BytesIO
from pathlib import Path

from loguru import logger

from ..core.config import settings


class OCRUnavailableError(RuntimeError):
    """Raised when the OCR runtime is missing or cannot read a document."""


class OCRService:
    MAX_PDF_PAGES = 20

    def extract_text(self, file_path: str) -> str:
        path = Path(file_path)
        if not path.is_file():
            raise FileNotFoundError("Uploaded document is unavailable")
        ext = path.suffix.lower()
        if ext == ".txt":
            return path.read_text(encoding="utf-8", errors="replace").strip()
        if ext == ".pdf":
            return self._extract_pdf(path)
        if ext in {".png", ".jpg", ".jpeg", ".bmp", ".tif", ".tiff"}:
            return self._ocr_image(path)
        raise ValueError("Unsupported document type")

    def _extract_pdf(self, path: Path) -> str:
        try:
            import fitz

            pages_text = []
            with fitz.open(path) as pdf:
                for page in pdf[: self.MAX_PDF_PAGES]:
                    text = page.get_text("text").strip()
                    # Keep embedded text where available and OCR only scanned pages.
                    if len(text) >= 20:
                        pages_text.append(text)
                    else:
                        pixmap = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                        pages_text.append(self._ocr_bytes(pixmap.tobytes("png")))
            return "\n\n--- Page break ---\n\n".join(text for text in pages_text if text).strip()
        except OCRUnavailableError:
            raise
        except Exception as exc:
            logger.exception("PDF text extraction/OCR failed")
            raise OCRUnavailableError(
                "Could not read this PDF. Check that it is not encrypted or damaged, and that the OCR runtime is installed."
            ) from exc

    def _ocr_image(self, path: Path) -> str:
        try:
            import pytesseract
            from PIL import Image

            with Image.open(path) as image:
                return pytesseract.image_to_string(image, lang=self._tesseract_lang()).strip()
        except Exception as exc:
            logger.exception("Image OCR failed")
            raise OCRUnavailableError(
                "Image OCR is unavailable. Check that Tesseract and the selected language data are installed."
            ) from exc

    def _ocr_bytes(self, image_bytes: bytes) -> str:
        try:
            import pytesseract
            from PIL import Image

            with Image.open(BytesIO(image_bytes)) as image:
                return pytesseract.image_to_string(image, lang=self._tesseract_lang()).strip()
        except Exception as exc:
            logger.exception("Scanned PDF page OCR failed")
            raise OCRUnavailableError(
                "Scanned PDF OCR is unavailable. Check that Tesseract and the selected language data are installed."
            ) from exc

    @staticmethod
    def _tesseract_lang() -> str:
        # Keep the existing OCR_LANG=en default compatible with Tesseract's code.
        return {"en": "eng", "english": "eng"}.get(settings.ocr_lang.lower(), settings.ocr_lang)


ocr_service = OCRService()
