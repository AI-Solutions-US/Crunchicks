from fastapi import Request

from app.db.dependencies import get_d1_database
from app.features.rewards.points import D1PointsRepository, PointsService
from app.features.rewards.repository import D1RewardsRepository


def get_points_service(request: Request) -> PointsService:
    database = get_d1_database(request)
    return PointsService(D1PointsRepository(database), D1RewardsRepository(database))
