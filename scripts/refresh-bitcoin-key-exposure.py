"""Refresh the dashboard's bundled aggregate data from Glassnode."""

import json
import subprocess
from datetime import date, timedelta
from pathlib import Path
from tempfile import NamedTemporaryFile

SOURCE_URL = "https://quantum.glassnode.com/"
DATA_URL = SOURCE_URL + "data/quantum.json"
METHODOLOGY_URL = "https://research.glassnode.com/measuring-bitcoins-quantum-exposed-supply/"
STRUCTURAL_KEYS = ("p2pk_other", "p2pk_satoshi", "taproot")
OPERATIONAL_KEYS = ("reuse_exchanges", "reuse_other")
WALLET_BANDS = {
    "less_0001": "< 0.001",
    "0001_001": "0.001–0.01",
    "001_01": "0.01–0.1",
    "01_1": "0.1–1",
    "1_10": "1–10",
    "10_100": "10–100",
    "100_1k": "100–1,000",
    "1k_10k": "1,000–10,000",
    "10k_100k": "10,000–100,000",
    "above_100k": "> 100,000",
}


def percent(part, total):
    return round(100 * part / total, 6) if total else None


def snapshot(source):
    as_of = date.fromisoformat(source["meta"]["as_of"])
    daily = source["daily"]
    monthly = source["monthly"]
    last_daily_date = date.fromisoformat(daily["start"]) + timedelta(days=daily["days"] - 1)
    if last_daily_date != as_of or date.fromisoformat(monthly["dates"][-1]) != as_of:
        raise ValueError("Glassnode daily and monthly series must end on the snapshot date")

    annual_values = sorted(
        (int(year), values[-1]) for year, values in monthly["vintage"]["all"].items()
    )
    annual_total = sum(btc for _, btc in annual_values)
    remaining = annual_total
    annual = []
    for year, btc in annual_values:
        annual.append({"year": year, "btc": btc, "sharePct": percent(remaining, annual_total)})
        remaining -= btc

    latest = {category: values[-1] for category, values in daily["categories"].items()}
    total_supply = sum(latest.values())
    exposed_btc = total_supply - latest["not_exposed"]
    band_categories = source["snapshot"]["band_by_category"]
    wallet_sizes = []
    for key, label in WALLET_BANDS.items():
        band = monthly["bands"][key]
        btc = band["exposed"][-1]
        total_btc = band["total"][-1]
        categories = band_categories.get(key, {})
        wallet_sizes.append(
            {
                "label": label,
                "btc": btc,
                "totalBtc": total_btc,
                "structuralBtc": sum(categories.get(category, 0) for category in STRUCTURAL_KEYS),
                "operationalBtc": sum(categories.get(category, 0) for category in OPERATIONAL_KEYS),
                "sharePct": percent(btc, total_btc),
            }
        )

    return {
        "asOf": as_of.isoformat(),
        "sourceUrl": SOURCE_URL,
        "sourceDataUrl": DATA_URL,
        "methodologyUrl": METHODOLOGY_URL,
        "sourceLabel": "Glassnode",
        "provenance": "Dated snapshot from Glassnode’s public dashboard. Source values are rounded to whole BTC.",
        "approximate": False,
        "annual": annual,
        "metrics": {
            "exposedBtc": exposed_btc,
            "totalBtc": total_supply,
            "sharePct": percent(exposed_btc, total_supply),
            "pre2015Btc": sum(btc for year, btc in annual_values if year < 2015),
            "recentBtc": sum(btc for year, btc in annual_values if year >= as_of.year - 1),
        },
        "walletSizes": wallet_sizes,
    }


def archive(data, directory):
    directory.mkdir(exist_ok=True)
    path = directory / f"{data['asOf']}.json"
    payload = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    try:
        with path.open("x", encoding="utf-8") as record:
            record.write(payload)
    except FileExistsError:
        if path.read_text(encoding="utf-8") != payload:
            raise ValueError(f"{path.name} already holds a different snapshot")


def main():
    response = subprocess.check_output(["curl", "-fsSL", "--max-time", "20", DATA_URL])
    data = snapshot(json.loads(response))
    output = Path(__file__).resolve().parents[1] / "public/bitcoin-key-exposure/data.js"
    archive(data, output.parent / "snapshots")
    payload = json.dumps(data, ensure_ascii=False, indent=2)
    with NamedTemporaryFile(dir=output.parent, mode="w", encoding="utf-8", delete=False) as pending:
        pending_path = Path(pending.name)
        pending.write(f"window.BITCOIN_EXPOSURE_DATA = {payload};\n")
    try:
        pending_path.chmod(0o644)
        pending_path.replace(output)
    finally:
        pending_path.unlink(missing_ok=True)
    print(f"Wrote {output.name} for {data['asOf']}.")


if __name__ == "__main__":
    main()
