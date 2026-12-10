-- AlterTable
ALTER TABLE "FileAsset" ALTER COLUMN "folder" SET DEFAULT 'EGYEB';

-- DataMigration: a régi kép/videó-alapú mappakategóriák nem felelnek meg az új
-- szolgáltatás-alapú kategorizálásnak, ezért a meglévő fájlokat az "Egyéb"
-- gyűjtőkategóriába soroljuk át (staff utólag átmozgathatja, ha szükséges).
UPDATE "FileAsset" SET "folder" = 'EGYEB' WHERE "folder" IN ('IMAGES', 'VIDEOS', 'OTHER');
