import json
import zipfile
import shutil
from pathlib import Path

MODEL = Path(__file__).resolve().parents[2] / "model" / "mango_disease_model.keras"
BACKUP = MODEL.with_name("mango_disease_model_backup.keras")
TEMP = MODEL.with_name("mango_disease_model_fixed.keras")


def fix_config(obj):
    if isinstance(obj, dict):
        if obj.get("class_name") == "Dense":
            config = obj.get("config")
            if isinstance(config, dict) and config.get("quantization_config") is None:
                del config["quantization_config"]
                print("Removed quantization_config from Dense layer")

        for value in obj.values():
            fix_config(value)

    elif isinstance(obj, list):
        for item in obj:
            fix_config(item)


print("Model:", MODEL)

shutil.copy2(MODEL, BACKUP)
print("Backup created:", BACKUP)

with zipfile.ZipFile(MODEL, "r") as zin:
    with zipfile.ZipFile(TEMP, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)

            if item.filename == "config.json":
                config = json.loads(data.decode("utf-8"))
                fix_config(config)
                data = json.dumps(config).encode("utf-8")

            zout.writestr(item, data)

shutil.move(TEMP, MODEL)

print("Model fixed successfully.")
print("Original backup:", BACKUP)