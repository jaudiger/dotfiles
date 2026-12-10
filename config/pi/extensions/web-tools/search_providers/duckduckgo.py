from typing import Any

from .common import parse_result_cards

ROOT = "body"
CARD = 'article[data-testid="result"]'
TITLE = 'a[data-testid="result-title-a"]'
SNIPPET = '[data-testid="result-snippet"]'
EMPTY = "h2"
EMPTY_TEXT = "No results found for"


class ParseError(ValueError):
    pass


async def parse(page: Any) -> list[dict[str, str]]:
    empty = await page.locator(EMPTY).filter(has_text=EMPTY_TEXT).count() > 0
    try:
        return await parse_result_cards(page.locator(ROOT), CARD, TITLE, SNIPPET)
    except ValueError as error:
        if empty:
            return []
        raise ParseError(str(error)) from error
