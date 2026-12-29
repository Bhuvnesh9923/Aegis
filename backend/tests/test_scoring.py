import pytest
from pydantic import ValidationError

from app.agents.triage import risk_score, severity_for
from app.schemas import Factors, Finding


def test_formula():
    top = Factors(impact=5, likelihood=5, exploitability=5, asset=5)
    assert risk_score(top, 1.0) == 100
    assert risk_score(top, 0.0) == 50


@pytest.mark.parametrize("score,name", [(80, "Critical"), (79, "High"), (60, "High"), (40, "Medium"), (20, "Low"), (19, "Informational")])
def test_severity_bands(score, name):
    assert severity_for(score)[0] == name


def test_schema_rejects_bad_values():
    with pytest.raises(ValidationError):
        Finding(project_id="p", rule="xss", title="t", description="d", classification="certain", confidence=2,
                factors=Factors(impact=1, likelihood=1, exploitability=1, asset=1), reasoning="r",
                evidence_ids=[], file="f", agent="a")
