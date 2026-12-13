import re
from datetime import date, datetime

from pydantic import BaseModel, Field, field_validator

DATE_PATTERN = re.compile(r"^\d{2}-\d{2}-\d{4}$")


def parse_ddmmyyyy(value: str) -> date:
    if not isinstance(value, str) or not DATE_PATTERN.match(value):
        raise ValueError("Date must be in DD-MM-YYYY format.")
    try:
        return datetime.strptime(value, "%d-%m-%Y").date()
    except ValueError as exc:
        raise ValueError("Invalid calendar date.") from exc


def validate_minutes_step(value: int) -> int:
    if value < 30 or value > 1440:
        raise ValueError("Minutes must be between 30 and 1440 (24 hours).")
    if value % 30 != 0:
        raise ValueError("Minutes must be a positive multiple of 30.")
    return value


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=50)
    password: str = Field(..., min_length=1, max_length=255)


class UserResponse(BaseModel):
    username: str


class CreateWorkLogRequest(BaseModel):
    date: str
    minutes: int
    overwrite: bool = False

    @field_validator("date")
    @classmethod
    def validate_date(cls, value: str) -> str:
        parse_ddmmyyyy(value)
        return value

    @field_validator("minutes")
    @classmethod
    def validate_minutes(cls, value: int) -> int:
        return validate_minutes_step(value)


class UpdateWorkLogRequest(BaseModel):
    minutes: int

    @field_validator("minutes")
    @classmethod
    def validate_minutes(cls, value: int) -> int:
        return validate_minutes_step(value)


class WorkLogDayResponse(BaseModel):
    id: int
    date: str
    minutes: int


class SavedWorkLogResponse(BaseModel):
    id: int
    date: str
    minutes: int
    month_label: str


class MonthlySummaryResponse(BaseModel):
    month_key: str
    label: str
    total_minutes: int
    days: list[WorkLogDayResponse]


class WorkLogHistoryResponse(BaseModel):
    months: list[MonthlySummaryResponse]
