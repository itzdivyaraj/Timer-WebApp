from datetime import date, datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Header, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import User, WorkLog
from app.schemas import (
    CreateWorkLogRequest,
    MonthlySummaryResponse,
    SavedWorkLogResponse,
    UpdateWorkLogRequest,
    WorkLogDayResponse,
    WorkLogHistoryResponse,
    parse_ddmmyyyy,
)

router = APIRouter(prefix="/api/logs", tags=["logs"])


def _resolve_reference_today(x_local_date: str | None) -> date:
    """Resolve 'today' safely across client timezones without allowing far-future spoofing."""
    utc_today = datetime.now(timezone.utc).date()
    if x_local_date:
        try:
            client_today = parse_ddmmyyyy(x_local_date.strip())
            if abs((client_today - utc_today).days) <= 1:
                return client_today
        except ValueError:
            pass
    return date.today()


@router.post("", response_model=SavedWorkLogResponse)
def create_or_add_work_log(
    payload: CreateWorkLogRequest,
    x_local_date: str | None = Header(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SavedWorkLogResponse:
    work_date = parse_ddmmyyyy(payload.date)
    reference_today = _resolve_reference_today(x_local_date)
    if work_date > reference_today:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Future dates are not allowed.",
        )

    existing = (
        db.query(WorkLog)
        .filter(WorkLog.user_id == current_user.id, WorkLog.work_date == work_date)
        .first()
    )

    if existing is not None:
        if not payload.overwrite:
            return JSONResponse(
                status_code=status.HTTP_409_CONFLICT,
                content={
                    "detail": "An entry already exists for this date.",
                    "existing_minutes": existing.minutes,
                },
            )
        existing.minutes = payload.minutes
        log = existing
    else:
        log = WorkLog(
            user_id=current_user.id,
            work_date=work_date,
            minutes=payload.minutes,
        )
        db.add(log)

    db.commit()
    db.refresh(log)

    return SavedWorkLogResponse(
        id=log.id,
        date=log.work_date.strftime("%d-%m-%Y"),
        minutes=log.minutes,
        month_label=log.work_date.strftime("%b %y"),
    )


@router.get("/history", response_model=WorkLogHistoryResponse)
def get_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkLogHistoryResponse:
    logs = (
        db.query(WorkLog)
        .filter(WorkLog.user_id == current_user.id)
        .order_by(WorkLog.work_date.desc())
        .all()
    )

    months_map: dict[str, MonthlySummaryResponse] = {}
    for log in logs:
        month_key = log.work_date.strftime("%Y-%m")
        if month_key not in months_map:
            months_map[month_key] = MonthlySummaryResponse(
                month_key=month_key,
                label=log.work_date.strftime("%b %y"),
                total_minutes=0,
                days=[],
            )
        month_bucket = months_map[month_key]
        month_bucket.total_minutes += log.minutes
        month_bucket.days.append(
            WorkLogDayResponse(
                id=log.id,
                date=log.work_date.strftime("%d-%m-%Y"),
                minutes=log.minutes,
            )
        )

    return WorkLogHistoryResponse(months=list(months_map.values()))


@router.put("/{log_id}", response_model=WorkLogDayResponse)
def update_work_log(
    log_id: int,
    payload: UpdateWorkLogRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> WorkLogDayResponse:
    log = (
        db.query(WorkLog)
        .filter(WorkLog.id == log_id, WorkLog.user_id == current_user.id)
        .first()
    )
    if log is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Work log not found.",
        )

    log.minutes = payload.minutes
    db.commit()
    db.refresh(log)

    return WorkLogDayResponse(
        id=log.id,
        date=log.work_date.strftime("%d-%m-%Y"),
        minutes=log.minutes,
    )


@router.delete("/{log_id}")
def delete_work_log(
    log_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    log = (
        db.query(WorkLog)
        .filter(WorkLog.id == log_id, WorkLog.user_id == current_user.id)
        .first()
    )
    if log is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Work log not found.",
        )

    db.delete(log)
    db.commit()
    return {"message": "Work log deleted."}
