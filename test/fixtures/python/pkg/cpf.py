from datetime import date, timedelta
from typing import Literal, Optional

from ._internal import Region

Kind = Literal["person", "company"]
Kinds = list[Kind]


def is_valid(cpf: str) -> bool:
    return len(cpf) == 11


def format_cpf(cpf: str, *, pad: bool = False) -> Optional[str]:
    return cpf


def is_valid_kind(cpf: str, kinds: Optional[Kinds] = None, region: Region = 1) -> bool:
    return kinds is None or "person" in kinds


def due(start: date, days: int = 0, *, state_code: Optional[str] = None) -> dict:
    return {"date": start + timedelta(days=days), "state_code": state_code}


def _helper(x):
    return x


def generate(count: int = 1, *more: str) -> list[str]:
    return []
