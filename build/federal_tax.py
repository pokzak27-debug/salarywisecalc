"""Use the browser's federal tax estimator when generating page examples."""

from functools import lru_cache
from pathlib import Path
import subprocess

SCRIPT = Path(__file__).resolve().parents[1] / 'script.js'


@lru_cache(maxsize=None)
def annual_after_federal_tax(gross):
    result = subprocess.run(
        [
            'node', '-e',
            'const {estimateTax} = require(process.argv[1]); '
            'const gross = Number(process.argv[2]); '
            'console.log(Math.round(gross - estimateTax(gross)));',
            str(SCRIPT), str(gross),
        ],
        check=True,
        capture_output=True,
        text=True,
    )
    return int(result.stdout.strip())
